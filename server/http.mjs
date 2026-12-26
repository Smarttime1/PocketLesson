import {ClassroomError} from '../src/core.mjs';
const types={auth:401,access:403,registered:403,taken:409,stale:409,submitted:409};
export const policy="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob: https:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
export function handler(school,page,secure=false){
 const counters=new Map();
 function rate(key,n){
   const now=Date.now();
   if(counters.size>1024)for(const [k,v] of counters)if(v.until<now)counters.delete(k);
   let v=counters.get(key);
   if(!v||v.until<now){v={count:0,until:now+60000};counters.set(key,v)}
   return ++v.count<=n;
 }
 return async function api({method,url,headers,body='',ip='local'}){
   const h={'Cache-Control':'no-store','Content-Security-Policy':policy,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
   const json=(status,obj)=>({status,headers:{...h,'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify(obj)});
   const path=url.split('?')[0];
   if(method==='GET'&&(path==='/'||path==='/index.html'))return {status:200,body:page,headers:{...h,'Content-Type':'text/html; charset=utf-8'}};
   if(method!=='POST'||path!=='/api')return json(404,{error:'missing'});
   if(headers['x-pocketlesson']!=='1'||!/^application\/json(?:\s*;|$)/i.test(headers['content-type']||''))return json(403,{error:'access'});
   if(headers.origin){
     let permitted=false;
     try{permitted=new URL(headers.origin).host===headers.host&&/^https?:/.test(headers.origin)}catch{}
     if(!permitted)return json(403,{error:'access'});
   }
   if(Buffer.byteLength(body)>20000)return json(413,{error:'limit'});
   let req;
   try{req=JSON.parse(body)}catch{}
   if(!req||typeof req.op!=='string'||!req.data||Array.isArray(req.data)||typeof req.data!=='object')return json(400,{error:'invalid'});
   if(!rate(ip,240)||(['login','register'].includes(req.op)&&!rate(ip+'-auth',16)))return json(429,{error:'rate'});
   const id=(headers.cookie||'').match(/(?:^|;\s*)plsid=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
   try{
     const {token,value}=await school.act(req.op,req.data,id);
     if(token!==undefined)h['Set-Cookie']='plsid='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(token?604800:0)+(secure?'; Secure':'');
     return json(200,value);
   }catch(e){
     if(e instanceof ClassroomError)return json(types[e.code]||400,{error:e.code});
     console.error('Request failed',e.name);
     return json(500,{error:'server'});
   }
 };
}
