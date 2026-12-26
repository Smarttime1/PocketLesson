import {
  check,
  ClassroomError,
  classroom,
  account,
  roomKey,
  credentials,
  randomCode,
  demoClass,
} from '../src/core.mjs';
import { clipLimit, clipType } from '../src/media.mjs';

// The ChatGPT access policy protects the whole site. These are additional sandbox
// profiles inside the signed-in owner's workspace, never ChatGPT credentials.
const encoder = new TextEncoder();
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (text) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
async function verifier(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: encoder.encode(salt), hash: 'SHA-256', iterations: 100000 },
      key,
      256,
    ),
  );
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const reply = (data, status = 200) => Response.json(data, { status, headers });
const errorStatus = {
  auth: 401,
  access: 403,
  registered: 403,
  missing: 404,
  taken: 409,
  duplicate: 409,
  stale: 409,
  submitted: 409,
};
export async function serve(request, env, page) {
  const url = new URL(request.url);
  if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html'))
    return new Response(page, { headers: { ...headers, 'Content-Type': 'text/html;charset=UTF-8' } });
  try {
    const owner = request.headers.get('oai-authenticated-user-id');
    check(!!owner, 'auth');
    check(request.headers.get('x-pocketlesson') === '1', 'access');
    const space = await hash(owner);
    const raw = request.headers.get('x-pl-profile') || '';
    const ticket = await hash(raw);
    const sql = (q, ...args) => env.DB.prepare(q).bind(space, ...args);
    const now = Date.now();
    const session = raw
      ? await sql(
          'SELECT profile,pair FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?',
          ticket,
          now,
        ).first()
      : null;
    const actor = session ? JSON.parse(session.profile) : null;
    const film = /^\/media\/([A-Z2-9]{8})\/([0-9a-f-]{36})$/.exec(url.pathname);
    if (request.method === 'GET' && film) {
      check(actor, 'auth');
      const found = await sql('SELECT body FROM pl_class WHERE space=? AND code=?', film[1]).first();
      const room = found && JSON.parse(found.body);
      check(
        room &&
          (room.owner === actor.id || Object.hasOwn(room.members, actor.id)) &&
          room.lessons.some((l) => l.id === film[2] && l.media === 'file'),
        'missing',
      );
      const obj = await env.BUCKET.get(space + '/' + room.code + '/' + film[2]);
      check(obj, 'missing');
      return new Response(obj.body, {
        headers: { ...headers, 'Content-Type': obj.httpMetadata?.contentType || 'video/mp4' },
      });
    }
    check(request.method === 'POST' && url.pathname === '/api', 'missing');
    check(Number(request.headers.get('content-length') || 0) <= clipLimit + 24000, 'limit');
    let op, p, clip, mime;
    try {
      if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
        check(actor?.role === 'teacher', 'access');
        const form = await request.formData();
        op = 'publish';
        p = JSON.parse(form.get('data'));
        const part = form.get('clip');
        check(part?.size && part.size <= clipLimit, 'clip');
        clip = await part.arrayBuffer();
        mime = clipType(new Uint8Array(clip));
      } else {
        check(request.headers.get('content-type')?.startsWith('application/json'));
        const text = await request.text();
        check(text.length <= 20000, 'limit');
        ({ op, data: p } = JSON.parse(text));
      }
    } catch (e) {
      if (e instanceof ClassroomError) throw e;
      throw new ClassroomError('invalid');
    }
    check(p && typeof p === 'object' && !Array.isArray(p) && typeof op === 'string');
    if (op === 'logout') {
      if (session) await sql('DELETE FROM pl_profile_session WHERE space=? AND ticket=?', ticket).run();
      return reply({ me: null, profileTicket: '' });
    }
    if (!actor && op === 'state') return reply({ me: null, profileTicket: '' });
    let me = actor,
      pair = session?.pair ? JSON.parse(session.pair) : null,
      newSession = false,
      extra = null;
    const uid = () => crypto.randomUUID();
    const unique = () => randomCode(randomBytes(8));
    if (op === 'demo') {
      check(['student', 'teacher'].includes(p.role) && (!me || !!pair), 'access');
      if (!pair) {
        const demo = demoClass(unique(), uid, now);
        pair = demo.pair;
        extra = demo.room;
      }
      me = pair[p.role];
      newSession = true;
    } else if (op === 'login' || op === 'register') {
      const login = credentials(p);
      const old = await sql('SELECT * FROM pl_account WHERE space=? AND login=?', login).first();
      const salt = op === 'login' && old ? old.salt : hex(randomBytes(16));
      const proof = await verifier(p.password, salt);
      if (op === 'login') {
        check(old && equal(old.verifier, proof), 'login');
        me = JSON.parse(old.profile);
      } else {
        check(!old, 'taken');
        me = account(p, uid()).me;
        const made = await sql(
          'INSERT OR IGNORE INTO pl_account (space,login,profile,salt,verifier) VALUES (?,?,?,?,?)',
          login,
          JSON.stringify(me),
          salt,
          proof,
        ).run();
        check(made.meta.changes === 1, 'taken');
      }
      pair = null;
      newSession = true;
    }
    check(me, 'auth');
    const wanted = typeof p.code === 'string' ? p.code.toUpperCase().replace(/[\s-]/g, '') : '';
    const rows = (
      await sql(
        'SELECT version,body FROM pl_class WHERE space=? AND (teacher=? OR json_type(body,?) IS NOT NULL OR code=?) ORDER BY rowid DESC',
        me.id,
        '$.members."' + me.id + '"',
        wanted,
      ).all()
    ).results;
    const all = rows.map((o) => ({ ...o, room: JSON.parse(o.body) }));
    let dirty = extra;
    if (extra) all.unshift({ version: 0, room: extra });
    const repo = {
      unique,
      list: (id) =>
        all.map((o) => o.room).filter((r) => r.owner === id || Object.hasOwn(r.members, id)),
      get: (code) => all.find((o) => o.room.code === code)?.room,
      put: (room) => {
        dirty = room;
      },
    };
    const value = classroom(repo, me, newSession ? 'state' : op, newSession ? {} : p, uid, now, !!clip);
    if (dirty) {
      const old = all.find((o) => o.room.code === dirty.code);
      const data = JSON.stringify(dirty);
      check(encoder.encode(data).length < 1800000, 'limit');
      const object = clip ? space + '/' + dirty.code + '/' + dirty.lessons[0].id : '';
      if (clip) await env.BUCKET.put(object, clip, { httpMetadata: { contentType: mime } });
      try {
        const label = roomKey(dirty);
        // Optimistic version checks stop two browser tabs from overwriting each other.
        const saved = old?.version
          ? await env.DB.prepare(
              'UPDATE OR IGNORE pl_class SET label=?, body=?, version=version+1 WHERE space=? AND code=? AND version=?',
            )
              .bind(label, data, space, dirty.code, old.version)
              .run()
          : await sql(
              'INSERT OR IGNORE INTO pl_class(space,code,teacher,label,body) VALUES(?,?,?,?,?)',
              dirty.code,
              dirty.owner,
              label,
              data,
            ).run();
        check(saved.meta.changes === 1, 'stale');
      } catch (err) {
        if (object) await env.BUCKET.delete(object);
        throw err;
      }
    }
    if (newSession) {
      const token = hex(randomBytes(32));
      await env.DB.batch([
        sql('DELETE FROM pl_profile_session WHERE space=? AND (ticket=? OR expiry<=?)', ticket, now),
        sql(
          'INSERT INTO pl_profile_session(space,ticket,profile,pair,expiry) VALUES (?,?,?,?,?)',
          await hash(token),
          JSON.stringify(me),
          pair ? JSON.stringify(pair) : null,
          now + 86400000,
        ),
      ]);
      value.profileTicket = token;
    }
    return reply(value);
  } catch (e) {
    if (e instanceof ClassroomError) return reply({ error: e.code }, errorStatus[e.code] || 400);
    console.error('PocketLesson storage request failed', e.name);
    return reply({ error: 'server' }, 500);
  }
}
