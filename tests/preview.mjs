// Local integration harness for the exact compiled private Worker. Disposable profiles only.
import { createServer } from 'node:http';
import { testSpace } from './adapter.mjs';
import { bundle } from '../hosted/build.mjs';
const env = testSpace();
const worker = (await import('data:text/javascript;base64,' + Buffer.from(bundle()).toString('base64')))
  .default;
const server = createServer(async (req, res) => {
  try {
    const body = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 12606912) throw new Error('test upload too large');
      body.push(chunk);
    }
    const headers = new Headers(req.headers);
    headers.set('oai-authenticated-user-id', 'local-synthetic-qa');
    const request = new Request('http://127.0.0.1' + req.url, {
      method: req.method,
      headers,
      body: req.method === 'POST' ? Buffer.concat(body) : undefined,
    });
    const result = await worker.fetch(request, env);
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end('Preview error');
  }
});
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () =>
  console.log('Internal worker test harness ready'),
);
