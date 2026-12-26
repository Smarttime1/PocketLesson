import { clipLimit } from '../src/media.mjs';
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { createSchool } from './database.mjs';
import { handler } from './http.mjs';
import { buildPage } from '../scripts/build.mjs';
const dataDir = new URL('../.data/', import.meta.url);
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const school = createSchool(new URL('school.sqlite', dataDir));
const dispatch = handler(school, buildPage('shared'), process.env.SECURE_COOKIES === '1');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const server = createServer(async (req, res) => {
  try {
    let size = 0;
    const chunks = [];
    for await (const buf of req) {
      size += buf.length;
      if (size > clipLimit + 24000) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end('{"error":"limit"}');
        return;
      }
      chunks.push(buf);
    }
    const result = await dispatch({
      method: req.method,
      url: req.url,
      headers: req.headers,
      ip: req.socket.remoteAddress,
      body: Buffer.concat(chunks),
    });
    res.writeHead(result.status, result.headers);
    res.end(result.body);
  } catch {
    res.writeHead(500);
    res.end();
  }
});
server.listen(port, host, () =>
  console.log('PocketLesson | http://' + host + ':' + server.address().port),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () =>
    server.close(() => {
      school.close();
      process.exit(0);
    }),
  );
