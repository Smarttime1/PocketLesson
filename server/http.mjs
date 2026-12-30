import { ClassroomError } from '../src/core.mjs';
import { clipLimit } from '../src/media.mjs';

const types = { wrongRole: 409, roleLocked: 409, auth: 401, access: 403, registered: 403, taken: 409, stale: 409, submitted: 409 };
export const policy =
  "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob: https:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

function stream(media, range, h) {
  const n = media.bytes.length;
  const headers = {
    ...h,
    'Content-Type': media.mime,
    'Accept-Ranges': 'bytes',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
  if (!range) return { status: 200, headers: { ...headers, 'Content-Length': n }, body: media.bytes };
  const m = /^bytes=(\d*)-(\d*)$/.exec(range);
  const a = m?.[1] ? Number(m[1]) : Math.max(0, n - Number(m?.[2]));
  const b = m?.[1] && m[2] ? Math.min(n - 1, Number(m[2])) : n - 1;
  if (!m || !Number.isInteger(a) || b < a || a >= n) {
    return { status: 416, headers: { ...headers, 'Content-Range': 'bytes */' + n }, body: '' };
  }
  return {
    status: 206,
    headers: {
      ...headers,
      'Content-Length': b - a + 1,
      'Content-Range': 'bytes ' + a + '-' + b + '/' + n,
    },
    body: media.bytes.subarray(a, b + 1),
  };
}

export function handler(school, page, secure = false) {
  const counters = new Map();
  function rate(key, n) {
    const now = Date.now();
    if (counters.size > 1024) for (const [k, v] of counters) if (v.until < now) counters.delete(k);
    let v = counters.get(key);
    if (!v || v.until < now) {
      v = { count: 0, until: now + 60000 };
      counters.set(key, v);
    }
    return ++v.count <= n;
  }
  return async function api({ method, url, headers, body = '', ip = 'local' }) {
    const h = {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': policy,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
    const json = (status, obj) => ({
      status,
      headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(obj),
    });
    const path = url.split('?')[0];
    const id = (headers.cookie || '').match(/(?:^|;\s*)plsid=([a-f0-9]{64})(?:;|$)/)?.[1] || '';
    if (method === 'GET' && (path === '/' || path === '/index.html'))
      return { status: 200, body: page, headers: { ...h, 'Content-Type': 'text/html; charset=utf-8' } };
    const film = /^\/media\/([a-f0-9-]{36})$/.exec(path);
    if (film && method === 'GET') {
      const media = school.recording(film[1], id);
      return media ? stream(media, headers.range, h) : json(404, { error: 'missing' });
    }
    if (method !== 'POST' || path !== '/api') return json(404, { error: 'missing' });
    if (headers['x-pocketlesson'] !== '1') return json(403, { error: 'access' });
    if (headers.origin) {
      let permitted = false;
      try {
        permitted = new URL(headers.origin).host === headers.host && /^https?:/.test(headers.origin);
      } catch {}
      if (!permitted) return json(403, { error: 'access' });
    }
    const mime = headers['content-type'] || '';
    if (!rate(ip, 240)) return json(429, { error: 'rate' });
    let req,
      clip = null;
    if (/^multipart\/form-data;/i.test(mime)) {
      if (!id) return json(401, { error: 'auth' });
      if (Buffer.byteLength(body) > clipLimit + 24000) return json(413, { error: 'clip' });
      try {
        const form = await new Response(body, { headers: { 'Content-Type': mime } }).formData();
        const meta = form.get('data'),
          part = form.get('clip');
        if (!part?.size || part.size > clipLimit || typeof meta !== 'string' || meta.length > 16000)
          return json(400, { error: 'clip' });
        req = { op: 'publish', data: JSON.parse(meta) };
        clip = Buffer.from(await part.arrayBuffer());
      } catch {
        return json(400, { error: 'clip' });
      }
    } else {
      if (!/^application\/json(?:\s*;|$)/i.test(mime)) return json(403, { error: 'access' });
      if (Buffer.byteLength(body) > 20000) return json(413, { error: 'limit' });
      try {
        req = JSON.parse(body);
      } catch {}
    }
    if (
      !req ||
      typeof req.op !== 'string' ||
      !req.data ||
      Array.isArray(req.data) ||
      typeof req.data !== 'object'
    )
      return json(400, { error: 'invalid' });
    if (['login', 'register', 'profile'].includes(req.op) && !rate(ip + '-auth', 16))
      return json(429, { error: 'rate' });
    try {
      const { token, value } = await school.act(req.op, req.data, id, clip);
      if (token !== undefined)
        h['Set-Cookie'] =
          'plsid=' +
          token +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          (token ? 604800 : 0) +
          (secure ? '; Secure' : '');
      return json(200, value);
    } catch (e) {
      if (e instanceof ClassroomError) return json(types[e.code] || 400, { error: e.code });
      console.error('Request failed', e.name);
      return json(500, { error: 'server' });
    }
  };
}
