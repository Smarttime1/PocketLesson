// Public classroom API. Use only with synthetic data during the competition.
// No ChatGPT identity headers or Cloudflare account credentials are used.
import { check, ClassroomError, classroom, account, roomKey, credentials, correctedProfile, randomCode } from '../src/core.mjs';
import { clipLimit, clipType } from '../src/media.mjs';

const defaultSite = 'https://pocetlesson.netlify.app';
const siteSpace = 'pocketlesson-public-v1';
const encoder = new TextEncoder();
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2,'0')).join('');
const hash = async (s) => hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
const expiryMS = 12 * 3600 * 1000;
const statusFor = { auth:401, login:401, access:403, registered:403, missing:404,
  roleLocked:409, wrongRole:409, taken:409, duplicate:409, stale:409, submitted:409, rate:429, noUpload:400, limit:413 };
const attempts = new Map();
// A short best-effort burst guard per isolate. No raw client address in D1.
// For more sustained use add the Cloudflare rate-limiting binding AUTH_LIMIT.
async function guard(request,env) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return;
  const key = await hash(ip);
  if (env.AUTH_LIMIT) {
    check((await env.AUTH_LIMIT.limit({key})).success,'rate');
    return;
  }
  const now = Date.now();
  if (attempts.size >= 2048) {
    for (const [k,x] of attempts) if (x.end<=now) attempts.delete(k);
    if (attempts.size>=2048) attempts.delete(attempts.keys().next().value);
  }
  let item=attempts.get(key);
  if (!item || item.end<=now) attempts.set(key,item={n:0,end:now+60_000});
  check(++item.n <= 12,'rate');
}
async function proof(password,salt) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,
    salt:encoder.encode(salt)},key,256);
  return hex(bits);
}
function same(a,b) {
  if(typeof b!=='string'||a.length!==b.length)return false;
  let different=0;
  for (let i=0;i<a.length;i++) different |= a.charCodeAt(i)^b.charCodeAt(i);
  return different===0;
}
const json = (body,status=200) => Response.json(body,{status});
async function checkTables(db) {
  if(!db) return false;
  // Check every required column without returning a single user record.
  await db.prepare('SELECT space,login,profile,salt,verifier FROM pl_account WHERE space=? LIMIT 0').bind(siteSpace).all();
  await db.prepare('SELECT space,ticket,profile,pair,expiry FROM pl_profile_session WHERE space=? LIMIT 0').bind(siteSpace).all();
  await db.prepare('SELECT space,code,teacher,label,body,version FROM pl_class WHERE space=? LIMIT 0').bind(siteSpace).all();
  return true;
}
async function dataRequest(req,env) {
  const type=req.headers.get('content-type')?.split(';')[0].trim();
  const multi=type==='multipart/form-data';
  check(type==='application/json'||multi);
  const max=multi ? clipLimit+24_000 : 28_000;
  check(Number(req.headers.get('content-length')||0)<=max,'limit');
  // A missing Content-Length must not allow unbounded buffering.
  const reader=req.body?.getReader();
  check(reader);
  const chunks=[];
  let total=0;
  for (;;) {
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>max){await reader.cancel();throw new ClassroomError('limit');}
    chunks.push(value);
  }
  const bytes=await new Blob(chunks).arrayBuffer();
  try {
    if (multi) {
      check(env.BUCKET,'noUpload');
      const form=await new Response(bytes,{headers:{'Content-Type':req.headers.get('content-type')}}).formData();
      const p=JSON.parse(form.get('data'));
      const file=form.get('clip');
      check(file?.size && file.size<=clipLimit,'clip');
      const clip=await file.arrayBuffer();
      return {op:'publish',p,clip,mime:clipType(new Uint8Array(clip))};
    }
    const {op,data}=JSON.parse(new TextDecoder().decode(bytes));
    return {op,p:data};
  } catch(e) {
    if(e instanceof ClassroomError)throw e;
    throw new ClassroomError('invalid');
  }
}
async function api(req,env,url) {
  const db=env.DB;
  if(req.method==='GET' && (url.pathname==='/'||url.pathname==='/health')) {
    let ok=false;
    try {ok=await checkTables(db)} catch {}
    return json({service:'PocketLesson',database:ok?'ready':db?'check_tables':'bind_DB',profileEdit:true,uploads:Boolean(env.BUCKET)},ok?200:503);
  }
  const origin = env.SITE_ORIGIN || defaultSite;
  check(req.headers.get('Origin')===origin,'access');
  const media=/^\/media\/([A-Z2-9]{8})\/([0-9a-f-]{36})$/.exec(url.pathname);
  check(url.pathname==='/api'||media,'missing');
  if (req.method==='OPTIONS')return new Response(null,{status:204});
  check(req.headers.get('X-PocketLesson')==='1','access');
  check(db,'server');
  const sql=(q,...params)=>db.prepare(q).bind(siteSpace,...params);
  const now=Date.now();
  const raw=req.headers.get('X-PL-Profile')||'';
  check(!raw||/^[0-9a-f]{64}$/.test(raw),'auth');
  const ticket=await hash(raw);
  const session=raw ? await sql(`SELECT a.profile FROM pl_profile_session s
    JOIN pl_account a ON a.space=s.space AND a.login=json_extract(s.profile,'$.username')
      AND json_extract(a.profile,'$.id')=json_extract(s.profile,'$.id')
    WHERE s.space=? AND s.ticket=? AND s.pair IS NULL AND s.expiry>?`,ticket,now).first():null;
  const actor=session?JSON.parse(session.profile):null;
  if(media && req.method==='GET'){
    check(actor,'auth');
    check(env.BUCKET,'missing');
    const row=await sql('SELECT body FROM pl_class WHERE space=? AND code=?',media[1]).first();
    const room=row&&JSON.parse(row.body);
    check(room&&(room.owner===actor.id||Object.hasOwn(room.members,actor.id))&&room.lessons.some(l=>l.id===media[2]&&l.media==='file'),'missing');
    const obj=await env.BUCKET.get(siteSpace+'/'+media[1]+'/'+media[2]);
    check(obj,'missing');
    return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'video/mp4'}});
  }
  check(req.method==='POST' && url.pathname==='/api','missing');
  if (req.headers.get('content-type')?.startsWith('multipart/form-data')){
    check(actor?.role==='teacher','access');
    check(env.BUCKET,'noUpload');
  }
  const {op,p,clip,mime}=await dataRequest(req,env);
  check(p&&typeof p==='object'&&!Array.isArray(p)&&typeof op==='string');
  check(op!=='demo','auth');
  if(op==='logout') {
    if(raw) await sql('DELETE FROM pl_profile_session WHERE space=? AND ticket=?',ticket).run();
    return json({me:null,profileTicket:''});
  }
  if(op==='state'&&!actor){
    check(await checkTables(db),'server');
    return json({me:null,profileTicket:'',profileEdit:true,uploads:Boolean(env.BUCKET)});
  }
  const uid=()=>crypto.randomUUID();
  const signing=op==='register'||op==='login';
  let me=actor, replacement='';
  if(op==='profile'){
    check(actor && !actor.demo,'auth');
    await guard(req,env);
    const current=await sql('SELECT salt,verifier,profile FROM pl_account WHERE space=? AND login=?',actor.username).first();
    check(current && JSON.parse(current.profile).id===actor.id,'auth');
    const memberPath='$.members."'+actor.id+'"';
    const belongs=await sql('SELECT 1 AS found FROM pl_class WHERE space=? AND (teacher=? OR json_type(body,?) IS NOT NULL) LIMIT 1',actor.id,memberPath).first();
    me=correctedProfile(actor,p,!!belongs);
    check(same(await proof(p.password,current.salt),current.verifier),'login');
    const collision=await sql('SELECT 1 AS used FROM pl_account WHERE space=? AND login=? AND login<>?',me.username,actor.username).first();
    check(!collision,'taken');
    // Correlate all writes with this exact reauthenticated update. A stale request cannot
    // change a different account or write a class after losing a race with an enrollment.
    const marker=crypto.randomUUID();
    const stored=JSON.stringify({...me,revision:marker});
    replacement=hex(randomBytes(32));
    const guardSQL='EXISTS (SELECT 1 FROM pl_account WHERE space=? AND login=? AND profile=?)';
    const guardArgs=[siteSpace,me.username,stored];
    const results=await db.batch([
      db.prepare(`UPDATE OR IGNORE pl_account SET login=?,profile=?
        WHERE space=? AND login=? AND profile=? AND EXISTS (
          SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)
        AND (?=1 OR NOT EXISTS (SELECT 1 FROM pl_class WHERE space=? AND
          (teacher=? OR json_type(body,?) IS NOT NULL)))`).bind(me.username,stored,siteSpace,actor.username,current.profile,
             siteSpace,ticket,now,actor.role===me.role?1:0,siteSpace,actor.id,memberPath),
      db.prepare(`UPDATE pl_class SET body=json_set(body,?,?),version=version+1 WHERE space=?
          AND (teacher=? OR json_type(body,?) IS NOT NULL) AND ?<>? AND ${guardSQL}`)
        .bind(me.role==='teacher'?'$.teacher':memberPath,me.name,siteSpace,actor.id,memberPath,me.name,actor.name,...guardArgs),
      sql("DELETE FROM pl_profile_session WHERE space=? AND json_extract(profile,'$.id')=? AND "+guardSQL,actor.id,...guardArgs),
      db.prepare('INSERT INTO pl_profile_session(space,ticket,profile,pair,expiry) SELECT ?,?,?,NULL,? WHERE '+guardSQL)
        .bind(siteSpace,await hash(replacement),JSON.stringify(me),now+expiryMS,...guardArgs),
    ]);
    check(results[0].meta.changes===1 && results[3].meta.changes===1,'stale');
  }
  if(signing){
    await guard(req,env);
    const login=credentials(p);
    const candidate=op==='register'?account(p,uid()).me:null;
    const old=await sql('SELECT salt,verifier,profile FROM pl_account WHERE space=? AND login=?',login).first();
    const salt=op==='login'&&old?old.salt:hex(randomBytes(16));
    const verifier=await proof(p.password,salt);
    if(op==='register'){
      check(!old,'taken');
      const saved=await sql('INSERT OR IGNORE INTO pl_account(space,login,profile,salt,verifier) VALUES(?,?,?,?,?)',login,JSON.stringify(candidate),salt,verifier).run();
      check(saved.meta.changes===1,'taken');
      me=candidate;
    }else{
      check(old&&same(verifier,old.verifier),'login');
      me=JSON.parse(old.profile);
      check(!p.expectedRole || p.expectedRole===me.role,'wrongRole');
    }
  }
  check(me&&!me.demo,'auth');
  delete me.revision;
  const wanted=op!=='profile' && typeof p.code==='string'?p.code.toUpperCase().replace(/[\s-]/g,''):'';
  const rows=(await sql('SELECT version,body FROM pl_class WHERE space=? AND (teacher=? OR json_type(body,?) IS NOT NULL OR code=?) ORDER BY rowid DESC LIMIT 61',me.id,'$.members."'+me.id+'"',wanted).all()).results;
  const all=rows.map(x=>({version:x.version,room:JSON.parse(x.body)}));
  let dirty=null;
  const repo={
    unique:()=>randomCode(randomBytes(8)),
    list:id=>all.map(x=>x.room).filter(r=>r.owner===id||Object.hasOwn(r.members,id)),
    get:code=>all.find(x=>x.room.code===code)?.room,
    put:r=>{dirty=r}
  };
  const value=classroom(repo,me,signing||replacement?'state':op,signing||replacement?{}:p,uid,now,!!clip);
  if(replacement)value.profileTicket=replacement;
  value.profileEdit=true;
  if(dirty){
    const old=all.find(x=>x.room===dirty);
    const body=JSON.stringify(dirty);
    check(encoder.encode(body).length<1_800_000,'limit');
    const label=roomKey(dirty);
    const object=clip?siteSpace+'/'+dirty.code+'/'+dirty.lessons[0].id:'';
    if(clip)await env.BUCKET.put(object,clip,{httpMetadata:{contentType:mime}});
    try {
      const saved=old?
        await db.prepare('UPDATE OR IGNORE pl_class SET label=?, body=?, version=version+1 WHERE space=? AND code=? AND version=? AND EXISTS (SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)').bind(label,body,siteSpace,dirty.code,old.version,siteSpace,ticket,now).run():
        await sql(`INSERT OR IGNORE INTO pl_class(space,code,teacher,label,body) SELECT ?,?,?,?,?
          WHERE EXISTS (SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)`,dirty.code,dirty.owner,label,body,siteSpace,ticket,now).run();
      check(saved.meta.changes===1,'stale');
    }catch(e){
      if(object)await env.BUCKET.delete(object);
      throw e;
    }
  }
  if(signing){
    const token=hex(randomBytes(32));
    await db.batch([
      sql('DELETE FROM pl_profile_session WHERE space=? AND (ticket=? OR expiry<=?)',ticket,now),
      sql('INSERT INTO pl_profile_session(space,ticket,profile,pair,expiry) VALUES (?,?,?,?,?)',await hash(token),JSON.stringify(me),null,now+expiryMS)
    ]);
    value.profileTicket=token;
  }
  value.uploads=Boolean(env.BUCKET);
  return json(value);
}

export default {
  async fetch(request,env) {
    let result;
    try {result=await api(request,env,new URL(request.url))}
    catch(e) {
      const code=e instanceof ClassroomError?e.code:'server';
      result=json({error:code},code==='server'?503:Object.hasOwn(statusFor,code)?statusFor[code]:400);
    }
    const h=new Headers(result.headers);
    h.set('Cache-Control','no-store');
    h.set('X-Content-Type-Options','nosniff');
    h.set('Referrer-Policy','no-referrer');
    h.set('Vary','Origin');
    const site=env.SITE_ORIGIN||defaultSite;
    if(request.headers.get('Origin')===site){
      h.set('Access-Control-Allow-Origin',site);
      h.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');
      h.set('Access-Control-Allow-Headers','Content-Type,X-PocketLesson,X-PL-Profile');
      h.set('Access-Control-Max-Age','600');
    }
    return new Response(result.body,{status:result.status,headers:h});
  }
};
