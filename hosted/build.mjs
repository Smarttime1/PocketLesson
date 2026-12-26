import { buildPage } from '../scripts/build.mjs';
import { readFileSync as read, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
export function bundle() {
  const source = ['src/core.mjs', 'src/media.mjs', 'hosted/worker.mjs']
    .map((n) =>
      read(new URL(n, root), 'utf8')
        .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
        .replace(/^export /gm, ''),
    )
    .join('\n');
  return (
    source +
    '\nconst page=' +
    JSON.stringify(buildPage('private')) +
    ';\nexport default {fetch(request,env){return serve(request,env,page)}};\n'
  );
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const manifest = new URL('.openai/hosting.json', root);
  const bindings = JSON.parse(read(manifest, 'utf8'));
  if (bindings.d1 !== 'DB' || bindings.r2 !== 'BUCKET') throw Error('Missing DB or BUCKET');
  for (const dir of ['dist/server/', 'dist/.openai/'])
    mkdirSync(new URL(dir, root), { recursive: true });
  copyFileSync(manifest, new URL('dist/.openai/hosting.json', root));
  writeFileSync(new URL('dist/server/index.js', root), bundle());
  console.log('Private worker bundle prepared');
}
