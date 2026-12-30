import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const file = (name) => read(new URL(name, root), 'utf8');
const asset = (file, mime) =>
  'data:' + mime + ';base64,' + read(new URL('public/assets/' + file, root)).toString('base64');
const strip = (text) =>
  text.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '').replace(/^export /gm, '');
export function buildPage(mode = 'local') {
  const css = (file('src/base.css') + '\n' + file('src/campus.css') + '\n' + file('src/studio.css') + '\n' + file('src/landing.css') + '\n' + file('src/workspace.css')).replace(
    /url\(assets\/([a-z]+\.woff2)\)/g,
    (_, name) => 'url(' + asset(name, 'font/woff2') + ')',
  );
  const assets = {
    hero: asset('hero.webp', 'image/webp'),
    reader:
      file('public/vendor/qr.js') +
      '\n/*' +
      file('licenses/qrcode-generator.txt').replaceAll('*/', '* /') +
      '*/',
    logo: asset('logo.svg', 'image/svg+xml'),
    mark: asset('mark.svg', 'image/svg+xml'),
  };
  for(const name of ['study','hero6','data6','pack6'])assets[name]=asset(name+'.webp','image/webp');
  assets.presentation=mode==='presentation';
  for (const unit of ['speed', 'force']) {
    assets[unit] = asset(unit + '.mp4', 'video/mp4');
    assets[unit + 'Poster'] = asset(unit + '.png', 'image/png');
  }
  if (mode === 'cloudflare') {
    assets.classroomApi = 'https://pocketlesson-api.bava600500.workers.dev';
  }
  const js = ['core', 'media', 'local', 'school-ui', 'campus', 'pdf-card', 'handoff', 'landing', 'entry', 'lab', 'workspace', 'ui', 'studio', 'app']
    .map((n) => strip(file('src/' + n + '.mjs')))
    .join('\n');
  const scripts = ['qr', 'read']
    .map((n) => file('public/vendor/' + n + '.js'))
    .concat(
      '(()=>{"use strict";\n' +
        js +
        '\ninit(' +
        JSON.stringify(assets).replaceAll('<', '\\u003c') +
        ',' +
        (mode === 'shared' || mode === 'private' || mode === 'cloudflare') +
        ',' +
        (mode === 'private') +
        ');\n})();',
    )
    .map((script) => '<script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>')
    .join('\n');
  const license = ['manrope', 'noto-sans-arabic', 'jsqr', 'qrcode-generator']
    .map((n) => file('licenses/' + n + '.txt'))
    .join('\n')
    .replaceAll('--', '—');
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#005953"><meta name="description" content="PocketLesson • One class card for lessons, offline study and feedback. بطاقة واحدة لدروس الصف والواجبات وتصحيحها."><title>PocketLesson</title><link rel="icon" href="' +
    assets.mark +
    '"><style>' +
    css +
    '</style></head>' +
    '<body><div id="app"><p style="padding:18px">Open PocketLesson in a browser with JavaScript enabled. <br> افتح الملف بمتصفّح يدعم جافاسكربت.</p></div><dialog id="panel" aria-label="PocketLesson"></dialog><div role="status" id="toast" hidden></div>' +
    scripts +
    '<!-- ' +
    license +
    ' --></body></html>'
  );
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  mkdirSync(new URL('dist/', root), { recursive: true });
  const online = process.argv.includes('--cloudflare') && !process.argv.includes('--demo');
  const page = buildPage(online ? 'cloudflare' : 'local');
  writeFileSync(new URL('dist/index.html', root), page);
  if (process.argv.includes('--demo')) {
    mkdirSync(new URL('demo/', root), { recursive: true });
    writeFileSync(new URL('demo/PocketLesson.html', root), page);
  }
  console.log(online ? 'Built the Cloudflare classroom at dist/index.html' : 'Built the local demo at dist/index.html');
}
