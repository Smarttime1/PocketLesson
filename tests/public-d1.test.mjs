import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bundleCloudflare} from '../hosted/build-cloudflare.mjs';
import worker from '../hosted/cloudflare.js';
import {testSpace} from './adapter.mjs';
import {sections,person,group,task} from './scenarios.mjs';
const base='https://pocketlesson-api.bava600500.workers.dev';
const origin='https://pocetlesson.netlify.app';
function client(env) {
 let token='';
 const headers=()=>({origin,'X-PocketLesson':'1','X-PL-Profile':token});
 const call=async (op,data={},clip=null)=>{
  const opts={method:'POST',headers:headers()};
  if(clip){
   opts.body=new FormData();opts.body.set('clip',new Blob([clip]),'test.mp4');opts.body.set('data',JSON.stringify(data));
  }else{
   opts.headers['Content-Type']='application/json';opts.body=JSON.stringify({op,data});
  }
  const resp=await worker.fetch(new Request(base+'/api',opts),env);
  assert.equal(resp.headers.get('access-control-allow-origin'),origin);
  const x=await resp.json();
  if(!resp.ok)throw Object.assign(Error(x.error),{code:x.error});
  token=x.profileTicket??token;
  return x;
 };
 call.token=()=>token;
 call.media=(code,id)=>worker.fetch(new Request(base+'/media/'+code+'/'+id,{headers:headers()}),env);
 return call;
}
test('Cloudflare • dashboard file matches public sources byte for byte',()=>{
 assert.equal(readFileSync(new URL('../hosted/cloudflare.js',import.meta.url),'utf8'),bundleCloudflare());
});
test('Cloudflare • ready only when DB and all three tables exist, no account data',async t=>{
 const env=testSpace();t.after(()=>env.close());delete env.BUCKET;
 const health=env=>worker.fetch(new Request(base+'/'),env).then(r=>r.json());
 assert.equal((await health({})).database,'bind_DB');
 assert.equal((await health({DB:{}})).database,'check_tables');
 assert.deepEqual(await health(env),{service:'PocketLesson',database:'ready',profileEdit:true,uploads:false});
 const ok=await worker.fetch(new Request(base+'/api',{method:'OPTIONS',headers:{origin}}),env);
 assert.equal(ok.status,204);assert.equal(ok.headers.get('access-control-allow-origin'),origin);
 const no=await worker.fetch(new Request(base+'/api',{method:'OPTIONS',headers:{origin:'https://elsewhere.example'}}),env);
 assert.equal(no.status,403);assert.equal(no.headers.get('access-control-allow-origin'),null);
});
test('Cloudflare • Arabic sections, teacher, two students, access, replies, review and re-login',async t=>{
 const env=testSpace();t.after(()=>env.close());delete env.BUCKET;
 await sections(client(env));
});
test('Cloudflare • independent profiles exchange work, with no R2 or identity provider',async t=>{
 const env=testSpace();t.after(()=>env.close());delete env.BUCKET;
 const teacher=client(env), student=client(env),other=client(env);
 await teacher('register',person('teacher','teacher'));const {room:{code}}=await teacher('createRoom',group);
 await student('register',person('student'));await student('join',{code});
 await other('register',person('other'));await assert.rejects(other('state',{code}),{code:'access'});
 await assert.rejects(teacher('publish',{...task,code},new Uint8Array(12)),{code:'noUpload'});
 const lesson=(await teacher('publish',{...task,code})).room.lessons[0].id;
 const f=await student('state',{code});
 assert.equal(f.room.lessons[0].id,lesson);
 await student('ask',{code,lesson,second:9,text:'ليش العربة أبطأ؟'});
 await student('submit',{code,lesson,answer:'تسارع أقل'});
 const check=(await teacher('state',{code})).room.lessons[0];assert.equal(check.questions[0].second,9);
 await teacher('review',{code,lesson,student:f.me.id,decision:'done',feedback:'صحيح',attempt:1});
 const old=student.token();await student('logout');
 const expired=await worker.fetch(new Request(base+'/api',{method:'POST',headers:{origin,'content-type':'application/json','X-PocketLesson':'1','X-PL-Profile':old},body:JSON.stringify({op:'state',data:{}})}),env);
 assert.equal((await expired.json()).me,null);
 const logged=await student('login',person('student'));assert.equal(logged.room.lessons[0].mine.feedback,'صحيح');
 await assert.rejects(other('publish',{...task,code}),{code:'access'});
});
test('Cloudflare • optional R2 binding checks enrollment for every video',async t=>{
 const env=testSpace();t.after(()=>env.close());
 const teacher=client(env),student=client(env);
 await teacher('register',person('teacher','teacher'));
 const {room:{code}}=await teacher('createRoom',group);
 const clip=readFileSync(new URL('../public/assets/speed.mp4',import.meta.url));
 const id=(await teacher('publish',{code,...task},clip)).room.lessons[0].id;
 await student('register',person('sandy'));assert.equal((await student.media(code,id)).status,404);
 await student('join',{code});assert.deepEqual(Buffer.from(await (await student.media(code,id)).arrayBuffer()),clip);
 await student('logout');assert.equal((await student.media(code,id)).status,401);
});
test('Cloudflare • password verification, distinct sessions and server-side signout',async t=>{
 const env=testSpace();t.after(()=>env.close());
 const a=client(env), b=client(env), u=person('test_one');
 const {me}=await a('register',u);
 await assert.rejects(b('login',{...u,password:'other-fake-password'}),{code:'login'});
 await b('login',u);
 assert.notEqual(a.token(),b.token());
 await b('logout');
 assert.equal((await a('state')).me.id,me.id);
 const rows=env.DB.prepare('SELECT length(verifier) AS n FROM pl_account WHERE login=?').bind(u.username).all().results;
 assert.equal(rows[0].n,64);
 const keys=env.DB.prepare('SELECT ticket FROM pl_profile_session WHERE space=?').bind('pocketlesson-public-v1').all().results;
 assert.equal(keys.length,1);
 assert.equal(keys[0].ticket.length,64);
 assert.notEqual(keys[0].ticket,a.token());
});

import { buildPage } from '../scripts/build.mjs';
test('Netlify uses shared sessions and the intended public API. Downloads stay standalone.',()=>{
 const config = readFileSync(new URL('../netlify.toml',import.meta.url),'utf8');
 assert.match(config,/command = "node scripts\/build.mjs --cloudflare"/);
 const html = buildPage('cloudflare');
 assert.ok(html.includes('"classroomApi":"'+base+'"'));
 assert.ok(html.includes('},true,false);'));
 for (const mode of ['local','private','shared','presentation']) {
   assert.ok(!buildPage(mode).includes(base),mode+' should stay independent');
 }
});

test('Profiles • ID, role, username, school and sessions survive a verified correction',async t=>{
 const env=testSpace();t.after(()=>env.close());
 const a=client(env), b=client(env), c=client(env);
 const h={...person('hussein','teacher'),name:'حسين محمد'};
 const {me}=await a('register',h);
 await b('login',h);
 await assert.rejects(c('login',{...h,expectedRole:'student'}),{code:'wrongRole'});
 await assert.rejects(a('profile',{...h,role:'student',password:'incorrect'}),{code:'login'});
 const x={...h,role:'student',username:'learner.25'};
 const fresh=await a('profile',x);
 assert.deepEqual(fresh.me,{id:me.id,name:h.name,username:x.username,role:'student',demo:false});
 assert.equal((await b('state')).me,null);
 assert.equal((await a('state')).me.id,me.id);
 await assert.rejects(c('login',h),{code:'login'});
 assert.equal((await c('login',{...x,expectedRole:'student'})).me.role,'student');
 await assert.rejects(a('createRoom',group),{code:'access'});
});
test('Profiles • maintain roster names, refuse account collisions and preserve member permissions',async t=>{
 const env=testSpace();t.after(()=>env.close());
 const a=client(env),b=client(env);
 const ta=person('classowner','teacher'),sb=person('student44');
 await a('register',ta);
 const code=(await a('createRoom',group)).room.code;
 const {me}=await b('register',sb);
 await b('join',{code});
 const lesson=(await a('publish',{...task,code})).room.lessons[0].id;
 await b('submit',{code,lesson,answer:'my work'});
 await assert.rejects(a('profile',{...ta,username:sb.username}),{code:'taken'});
 await assert.rejects(a('profile',{...ta,role:'student'}),{code:'roleLocked'});
 await assert.rejects(b('profile',{...sb,role:'teacher'}),{code:'roleLocked'});
 await b('profile',{...sb,username:'student45',name:'طالب جديد'});
 const actual=await a('profile',{...ta,username:'newname',school:'مدرسة ثانية',name:'مدرس جديد'});
 assert.equal(actual.room.members[me.id],'طالب جديد');
 assert.equal(actual.me.school,'مدرسة ثانية');
 assert.equal(actual.room.school,group.school);
 const q=await b('state',{code});assert.equal(q.room.teacher,'مدرس جديد');
 assert.equal(q.room.lessons[0].mine.answer,'my work');
 assert.equal(q.room.code,code);
});
