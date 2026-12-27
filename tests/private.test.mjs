import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testSpace } from './adapter.mjs';
import { sections, group, task, person } from './scenarios.mjs';
import { serve } from '../hosted/worker.mjs';
import { bundle } from '../hosted/build.mjs';
function user(env, space = 'test', handler = serve) {
  let ticket = '';
  const headers = () => ({
    'X-PL-Profile': ticket,
    'X-PocketLesson': '1',
    'oai-authenticated-user-id': space,
  });
  const call = async (op, data = {}, clip = null) => {
    const settings = { method: 'POST', headers: headers() };
    if (clip) {
      settings.body = new FormData();
      settings.body.set('data', JSON.stringify(data));
      settings.body.set('clip', new Blob([clip]), 'demo.mp4');
    } else {
      settings.body = JSON.stringify({ op, data });
      settings.headers['Content-Type'] = 'application/json';
    }
    const response = await handler(new Request('https://unit.example/api', settings), env);
    const x = await response.json();
    if (!response.ok) throw Object.assign(new Error(x.error), { code: x.error });
    ticket = x.profileTicket ?? ticket;
    return x;
  };
  call.media = (code, id) =>
    handler(new Request('https://unit.example/media/' + code + '/' + id, { headers: headers() }), env);
  return call;
}
test('Private preview SQL • full registration, class isolation, questions and grades', async () => {
  const env = testSpace();
  try {
    await sections(user(env));
  } finally {
    env.close();
  }
});
test('Private preview • two active users, upload playback, role separation, profile logout and private membership', async () => {
  const env = testSpace();
  try {
    const teacher = user(env),
      student = user(env),
      stranger = user(env, 'unrelated');
    await assert.rejects(user(env, '')('state'), { code: 'auth' });
    await teacher('register', person('myteacher', 'teacher'));
    const { room } = await teacher('createRoom', group);
    const file = readFileSync(new URL('../public/assets/speed.mp4', import.meta.url));
    const posted = await teacher('publish', { ...task, code: room.code }, file);
    const code = room.code,
      id = posted.room.lessons[0].id;
    await student('register', person('stu'));
    assert.equal((await student.media(code, id)).status, 404);
    await student('join', { code });
    assert.deepEqual(Buffer.from(await (await student.media(code, id)).arrayBuffer()), file);
    await stranger('register', person('stu'));
    await assert.rejects(stranger('join', { code }), { code: 'code' });
    await student('logout');
    assert.equal((await student.media(code, id)).status, 401);
    await assert.rejects(student('login', { ...person('stu'), password: 'wrong-pass' }), {
      code: 'login',
    });
    const back = await student('login', person('stu'));
    assert.equal(back.room.code, code);
  } finally {
    env.close();
  }
});
test('Exact compiled worker starts, renders private mode and refuses old guest URLs', async () => {
  const env = testSpace();
  try {
    const entry = (
      await import('data:text/javascript;base64,' + Buffer.from(bundle()).toString('base64'))
    ).default;
    const page = await (await entry.fetch(new Request('https://test.example/'), env)).text();
    assert.ok(page.includes(',true,true);'));
    const call = user(env, 'one', entry.fetch);
    await assert.rejects(call('demo', { role: 'student' }), { code: 'auth' });
    assert.equal((await call('state')).me, null);
    await call('register', person('testuser', 'teacher'));
    const b = await call('createRoom', group);
    const post = await call('publish', { ...task, code: b.room.code });
    assert.equal(post.room.lessons.length, 1);
    const student = user(env, 'one', entry.fetch);
    await student('register', person('learner'));
    const enrolled = await student('join', { code: b.room.code });
    assert.equal(enrolled.room.lessons.length, 1);
  } finally {
    env.close();
  }
});
