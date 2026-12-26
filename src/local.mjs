import {credentials,account,demoClass,randomCode,check,classroom} from './core.mjs';

// A local classroom is a sandbox. Its owner can inspect or change all browser data.
export function portable(storage,webCrypto=globalThis.crypto){
 const key='pocketlesson.v1';
 let saved='',volatile=false;
 try{storage.setItem(key+'.test','1');storage.removeItem(key+'.test');saved=storage.getItem(key)||''}catch{volatile=true}
 const random=n=>webCrypto.getRandomValues(new Uint8Array(n));
 const hex=a=>Array.from(a,n=>n.toString(16).padStart(2,'0')).join('');
 const uid=()=>hex(random(16));
 async function digest(pw,salt){
   check(webCrypto?.subtle,'crypto');
   const enc=new TextEncoder();
   const k=await webCrypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
   return hex(new Uint8Array(await webCrypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode(salt)},k,256)));
 }
 async function run(op,p={}){
   if(!volatile) saved=storage.getItem(key)||'';
   const db=saved?JSON.parse(saved):{accounts:[],rooms:[],me:null,pair:null};
   const repo={
     list(id){return db.rooms.filter(r=>r.owner===id||Object.hasOwn(r.members,id))},
     get(code){return db.rooms.find(r=>r.code===code)},
     put(r){if(!this.get(r.code))db.rooms.unshift(r)}
   };
   const unique=()=>{let code;do{code=randomCode(random(8))}while(repo.get(code));return code};
   if(op==='logout')db.me=null;
   if(op==='demo'){
     check(['teacher','student'].includes(p.role)&&(!db.me||db.me.demo),'access');
     if(!db.pair){
       const ex=demoClass('PL8K4M72',uid,Date.now());
       repo.put(ex.room);db.pair=ex.pair;
     }
     db.me=db.pair[p.role];
   }
   if(op==='register'||op==='login'){
     const login=credentials(p);
     const old=db.accounts.find(a=>a.login===login);
     if(op==='register'){
       check(!old,'taken');
       const {me,room}=account(p,uid(),unique());
       const salt=hex(random(16));const proof=await digest(p.password,salt);
       db.accounts.push({login,me,salt,proof});db.me=me;
       if(room)repo.put(room);
     }else{
       check(old&&old.proof===await digest(p.password,old.salt),'login');
       db.me=old.me;
     }
   }
   const action=['login','register','demo','logout'].includes(op)?'state':op;
   if(!db.me)check(action==='state','auth');
   const result=db.me?classroom(repo,db.me,action,action===op?p:{},uid):{me:null};
   if(op!=='state'){
     if(!volatile){
       check((storage.getItem(key)||'')===saved,'stale');
       const next=JSON.stringify(db);
       try{storage.setItem(key,next)}catch{check(false,'space')}
       saved=next;
     }else saved=JSON.stringify(db);
   }
   return {...result,volatile};
 }
 return run;
}
