import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSchool} from '../server/database.mjs';
import {screens} from '../src/ui.mjs';
import {person,group} from './scenarios.mjs';
import {portable} from '../src/local.mjs';
test('SQLite · changing profile keeps class, invalidates previous sessions, blocks inappropriate role',async t=>{
  const school=createSchool(); t.after(()=>school.close());
  const p=person('teach8','teacher');
  const {token}=await school.act('register',p);
  assert.equal((await school.act('state',{},token)).value.profileEdit,true);
  await assert.rejects(school.act('login',{...p,expectedRole:'student'}),{code:'wrongRole'});
  const {token:other}=await school.act('login',p);
  const code=(await school.act('createRoom',group,token)).value.room.code;
  await assert.rejects(school.act('profile',{...p,role:'student'},token),{code:'roleLocked'});
  const update={...p,username:'changed.teacher',name:'مدرس الفيزياء'};
  const next=await school.act('profile',update,token);
  assert.equal(next.value.room.teacher,update.name);
  assert.equal((await school.act('state',{},other)).value.me,null);
  assert.equal((await school.act('login',update)).value.room.code,code);
});
test('Portable demo · switch an empty teacher to student and sign back in with edited login',async()=>{
  const db=new Map(),call=portable({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)});
  const p=person('demo8','teacher'), q={...p,name:'حسين محمد',role:'student',username:'student.demo'};
  const {me}=await call('register',p);
  assert.equal((await call('profile',q)).me.id,me.id);
  await call('logout');
  await assert.rejects(call('login',p),{code:'login'});
  assert.equal((await call('login',q)).me.role,'student');
});
test('Empty home, profiles, role-specific tools and student results in English and Arabic',()=>{
  for(const lang of ['en','ar'])for(const role of ['teacher','student']){
    const me=person('user8',role),teacher=role==='teacher';
    const draw=patch=>screens({me,rooms:[],lang,profileEdit:true,...patch},{logo:'logo',forcePoster:'force',speedPoster:'speed'},()=>'<svg></svg>').screen();
    const entry=draw({});
    assert.equal((entry.match(/class="btn nav8"/g)||[]).length,4);
    assert.match(entry,/data-do="practice8"/);assert.match(entry,/data-do="notes8"/);
    assert.equal(entry.includes('data-do="createRoom"'),teacher);
    assert.equal(entry.includes('data-form="join"'),!teacher);
    const profile=draw({page:'profile'});
    assert.match(profile,/name="role"/);assert.match(profile,/name="username"/);assert.match(profile,/type="password"/);
    assert.doesNotMatch(draw({page:'profile',rooms:[group]}),/name="role"/);
    assert.doesNotMatch(draw({page:'profile',profileEdit:false}),/data-form="profile"/);
    const room={...group,lessons:[{id:'x',title:'Test',task:'Task',questions:[],mine:{state:'done',score:9,feedback:'<ok>'},work:{}}],...(teacher?{members:{}}:{})};
    const saved=draw({room,page:'queue',marks:{x:9},workFilter:'saved'});
    assert.match(saved,/00:09/);assert.equal(saved.includes('9 / 10'),!teacher);
    assert.doesNotMatch(saved,/<ok>|undefined|NaN/);
  }
});
