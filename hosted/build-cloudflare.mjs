import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function bundleCloudflare(){
  const files=['../src/core.mjs','../src/media.mjs','./public.mjs'];
  const result=files.map(name=>{
    let src=readFileSync(new URL(name,import.meta.url),'utf8');
    if(name.includes('media.mjs'))src=src.split('// Only the standalone build')[0];
    return src.replace(/^import [^\n]+;\s*$/gm,'').replace(/^export (?!default )/gm,'');
  }).join('\n');
  if(/^import /m.test(result) || !result.includes('export default {')) throw Error('Unexpected worker format');
  return '// PocketLesson | Cloudflare module Worker | D1 binding: DB | optional R2 binding: BUCKET\n'+result.trim()+'\n';
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)writeFileSync(new URL('cloudflare.js',import.meta.url),bundleCloudflare());
