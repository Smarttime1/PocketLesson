import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSchool } from '../server/database.mjs';
import { handler } from '../server/http.mjs';
import { portable } from '../src/local.mjs';
import { demoClass } from './fixture.mjs';
import { classroom, cleanCode, randomCode, videoSource } from '../src/core.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'pocketlesson-test-'));
const profile = (name, role = 'student') => ({
  name,
  username: 'test.' + name,
  role,
  password: 'not-a-real-password',
  subject: 'Physics',
  school: 'Horizon School',
  kind: 'public',
});
const group = {
  school: 'Horizon School',
  kind: 'public',
  grade: 'Grade 11',
  section: 'A',
  subject: 'Physics',
};
const lesson = {
  title: 'Invisible forces',
  media: 'force',
  body: 'Explain the experiment.',
  task: 'Double the mass. What changes?',
  due: '2027-01-03',
};
function memoryStore() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) || null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}
async function walkthrough(call) {
  const t = profile('creator', 'teacher'),
    u = profile('learner');
  await call('register', t);
  await call('createRoom', group);
  await call('publish', lesson);
  const teacher = await call('publish', lesson);
  const switchTo = async (who) => {
    await call('logout');
    return call('login', who);
  };
  assert.equal(teacher.room.lessons.length, 2);
  const code = teacher.room.code;
  const after = await call('publish', lesson);
  assert.equal(after.room.code, code);
  assert.equal(after.room.lessons.length, 3);
  const id = after.room.lessons[0].id;
  await call('logout');
  await call('register', u);
  const learner = await call('join', { code });
  assert.equal(learner.room.lessons[0].id, id);
  assert.equal(learner.room.code, code);
  assert.ok(!learner.room.members);
  const student = learner.me.id;
  const ctx = { code, lesson: id };
  await call('ask', { ...ctx, second: 6, text: 'Why does mass matter?' });
  const first = await call('submit', { ...ctx, answer: 'It goes faster.' });
  assert.equal(first.room.lessons[0].mine.state, 'sent');
  await assert.rejects(call('submit', { ...ctx, answer: 'Second' }), { code: 'submitted' });
  const dashboard = await switchTo(t);
  const published = dashboard.room.lessons[0];
  assert.equal(published.work[student].answer, 'It goes faster.');
  assert.equal(published.questions[0].second, 6);
  await call('reply', {
    ...ctx,
    question: published.questions[0].id,
    text: 'Keep the force constant.',
  });
  await call('review', { ...ctx, student, decision: 'revise', attempt: 1, feedback: 'Use a = F/m.' });
  const back = await switchTo(u);
  assert.equal(back.room.lessons[0].questions[0].reply, 'Keep the force constant.');
  assert.equal(back.room.lessons[0].mine.feedback, 'Use a = F/m.');
  const second = await call('submit', { ...ctx, answer: 'The acceleration halves.' });
  assert.equal(second.room.lessons[0].mine.attempt, 2);
  await switchTo(t);
  await assert.rejects(
    call('review', { ...ctx, student, attempt: 1, decision: 'done', feedback: 'Outdated' }),
    { code: 'stale' },
  );
  await call('review', { ...ctx, student, attempt: 2, decision: 'done', feedback: 'Exactly.' });
  const finished = await switchTo(u);
  assert.equal(finished.room.lessons[0].mine.state, 'done');
  assert.equal(finished.room.lessons[0].mine.feedback, 'Exactly.');
  assert.equal(finished.room.code, teacher.room.code);
}
test('Both roles complete the entire review loop in the portable file', async () => {
  const store = memoryStore();
  await walkthrough(portable(store));
  const reopened = await portable(store)('state');
  assert.equal(reopened.room.lessons[0].mine.state, 'done');
});
test('Registration in temporary memory is labelled and isolated', async () => {
  const guest = portable(undefined);
  assert.ok((await guest('state')).volatile);
  await walkthrough(guest);
});
test('Portable teacher and student can register, sign in, join, and submit', async () => {
  const store = memoryStore(),
    call = portable(store);
  const instructor = await call('register', profile('teach', 'teacher'));
  assert.equal(instructor.room, null);
  const code = (await call('createRoom', group)).room.code;
  const id = (await call('publish', lesson)).room.lessons[0].id;
  await call('logout');
  await call('register', profile('sam'));
  await call('join', { code: code.toLowerCase() });
  await call('submit', { code, lesson: id, answer: 'Demo' });
  await call('logout');
  await assert.rejects(call('login', { ...profile('sam'), password: 'wrong-password' }), {
    code: 'login',
  });
  const returned = await call('login', profile('teach'));
  assert.equal(Object.values(returned.room.lessons[0].work)[0].answer, 'Demo');
  assert.ok(!store.getItem('pocketlesson.v1').includes('not-a-real-password'));
});
test('SQLite classroom survives a clean close and reads the same review history', async () => {
  const dir = tmp(),
    file = join(dir, 'test.sqlite');
  let s = createSchool(file),
    token;
  try {
    await walkthrough(async (op, data) => {
      const result = await s.act(op, data, token);
      token = result.token ?? token;
      return result.value;
    });
    s.close();
    s = createSchool(file);
    const updated = await s.act('state', {}, token);
    assert.equal(updated.value.room.lessons[0].mine.attempt, 2);
    assert.equal(updated.value.room.lessons[0].mine.state, 'done');
  } finally {
    s.close();
    rmSync(dir, { recursive: true });
  }
});
test('Two student sessions and teacher session share a card but never see each other’s private work', async () => {
  const s = createSchool();
  try {
    const owner = await s.act('register', profile('t1', 'teacher'));
    const sam = await s.act('register', profile('Sami'));
    const bob = await s.act('register', profile('Bob'));
    assert.equal(owner.value.room, null);
    const code = (await s.act('createRoom', group, owner.token)).value.room.code;
    const first = (await s.act('publish', lesson, owner.token)).value.room.lessons[0];
    const ctx = { code, lesson: first.id };
    await assert.rejects(s.act('state', ctx, sam.token), { code: 'access' });
    await assert.rejects(s.act('submit', { ...ctx, answer: 'foreign' }, sam.token), { code: 'access' });
    for (const u of [sam, bob]) await s.act('join', { code }, u.token);
    await s.act('join', { code }, bob.token);
    await s.act('submit', { ...ctx, answer: 'sam only' }, sam.token);
    await s.act('ask', { ...ctx, text: 'private question', second: 2 }, sam.token);
    await s.act('submit', { ...ctx, answer: 'bob only' }, bob.token);
    const view = (await s.act('state', ctx, bob.token)).value;
    assert.equal(view.room.lessons[0].mine.answer, 'bob only');
    assert.equal(view.room.lessons[0].questions.length, 0);
    assert.doesNotMatch(JSON.stringify(view), /private question|sam only|Sami|verifier|password/);
    const teacher = (await s.act('state', ctx, owner.token)).value;
    assert.equal(Object.keys(teacher.room.members).length, 2);
    assert.equal(Object.keys(teacher.room.lessons[0].work).length, 2);
    await assert.rejects(
      s.act(
        'review',
        { ...ctx, student: sam.value.me.id, decision: 'done', feedback: 'no', attempt: 1 },
        bob.token,
      ),
      { code: 'access' },
    );
    await assert.rejects(s.act('publish', lesson, sam.token), { code: 'access' });
    await assert.rejects(s.act('submit', { ...ctx, answer: 'not a student' }, owner.token), {
      code: 'access',
    });
    const later = await s.act('publish', { ...lesson, title: 'Next lesson' }, owner.token);
    assert.equal(later.value.room.code, code);
    assert.equal(
      (await s.act('state', { code }, sam.token)).value.room.lessons[0].title,
      'Next lesson',
    );
    await s.act('logout', {}, sam.token);
    assert.equal((await s.act('state', {}, sam.token)).value.me, null);
    await assert.rejects(s.act('submit', ctx, sam.token), { code: 'auth' });
    const returned = await s.act('login', profile('Sami'), sam.token);
    assert.equal(returned.value.room.lessons[1].mine.answer, 'sam only');
    await assert.rejects(s.act('register', profile('Sami')), { code: 'taken' });
  } finally {
    s.close();
  }
});
test('Anonymous use is refused, account membership and input checks are enforced', async () => {
  const s = createSchool();
  try {
    await assert.rejects(s.act('demo', { role: 'teacher' }), { code: 'auth' });
    const t = await s.act('register', profile('test1', 'teacher')),
      a = await s.act('createRoom', group, t.token),
      b = await s.act('register', profile('test2'));
    await assert.rejects(s.act('state', { code: a.value.room.code }, b.token), { code: 'access' });
    await assert.rejects(s.act('publish', { ...lesson, due: '2027-02-30' }, t.token), { code: 'date' });
    await assert.rejects(s.act('publish', { ...lesson, title: ' ' }, t.token), { code: 'invalid' });
    const fresh = await s.act('publish', lesson, t.token);
    await s.act('join', { code: a.value.room.code }, b.token);
    await assert.rejects(
      s.act('ask', { lesson: fresh.value.room.lessons[0].id, text: '?', second: 15 }, b.token),
      { code: 'invalid' },
    );
    assert.equal((await s.act('state', {}, t.token)).value.room.lessons.length, 1);
  } finally {
    s.close();
  }
});
test('Class codes and external media validation', () => {
  for (let i = 0; i < 32; i++) assert.equal(cleanCode(randomCode(new Uint8Array(8).fill(i))).length, 8);
  for (const url of [
    'javascript:1',
    'data:audio/wav,test',
    'https://user:pass@media.invalid/q.mp4',
    'http://example.org/a.mp4',
    'https://example.org/q',
  ])
    assert.throws(() => videoSource(url));
  assert.equal(videoSource('https://example.org/movie.mp4?a=b'), 'https://example.org/movie.mp4?a=b');
});
test('HTTP handler uses a scoped session, does not expose storage and rejects foreign writes', async () => {
  const s = createSchool(),
    f = handler(s, 'test shell', true);
  try {
    const headers = {
      'content-type': 'application/json',
      'x-pocketlesson': '1',
      origin: 'https://demo.invalid',
      host: 'demo.invalid',
    };
    const req = {
      method: 'POST',
      url: '/api',
      headers,
      body: JSON.stringify({ op: 'register', data: profile('httpuser', 'teacher') }),
    };
    assert.equal((await f({ method: 'GET', url: '/?join=ABCDEFGH', headers: {} })).body, 'test shell');
    assert.equal((await f({ method: 'GET', url: '/.data/school.sqlite', headers: {} })).status, 404);
    assert.equal(
      (await f({ ...req, headers: { ...headers, origin: 'https://foreign.invalid' } })).status,
      403,
    );
    const result = await f(req),
      cookie = result.headers['Set-Cookie'];
    assert.match(cookie, /HttpOnly; SameSite=Lax; Max-Age=604800; Secure/);
    const view = await f({
      ...req,
      headers: { ...headers, cookie: cookie.split(';')[0] },
      body: JSON.stringify({ op: 'state', data: {} }),
    });
    assert.equal(JSON.parse(view.body).me.role, 'teacher');
    assert.equal((await f({ ...req, body: '?' })).status, 400);
    assert.equal((await f({ ...req, body: 'x'.repeat(20001) })).status, 413);
  } finally {
    s.close();
  }
});

test('Uploaded MP4 stays in the room and supports byte ranges, including suffix seeks', async () => {
  const s = createSchool(),
    f = handler(s, 'test shell');
  try {
    const owner = await s.act('register', profile('uploader', 'teacher'));
    owner.value = (await s.act('createRoom', group, owner.token)).value;
    await s.act('publish', lesson, owner.token);
    await s.act('publish', lesson, owner.token);
    const file = readFileSync(new URL('../public/assets/force.mp4', import.meta.url));
    const form = new FormData();
    form.set('data', JSON.stringify({ ...lesson, media: 'file' }));
    form.set('clip', new Blob([file], { type: 'video/mp4' }), 'cart.mp4');
    const multipart = new Response(form);
    const request = {
      method: 'POST',
      url: '/api',
      headers: {
        'content-type': multipart.headers.get('content-type'),
        'x-pocketlesson': '1',
        cookie: 'plsid=' + owner.token,
      },
      body: Buffer.from(await multipart.arrayBuffer()),
    };
    const posted = await f(request);
    assert.equal(posted.status, 200);
    const fresh = JSON.parse(posted.body).room.lessons[0];
    assert.equal(fresh.media, 'file');
    const other = await s.act('register', profile('vidlearner'));
    const req = { method: 'GET', url: '/media/' + fresh.id, headers: {} };
    const media = (token, range) => f({ ...req, headers: { range, cookie: 'plsid=' + token } });
    assert.equal((await media(other.token)).status, 404);
    assert.equal((await f(req)).status, 404);
    const join = await s.act('join', { code: owner.value.room.code }, other.token);
    assert.equal(join.value.room.lessons[0].id, fresh.id);
    const entire = await media(other.token);
    assert.equal(entire.headers['Content-Type'], 'video/mp4');
    assert.deepEqual(Buffer.from(entire.body), file);
    const slice = await media(other.token, 'bytes=0-63');
    assert.equal(slice.status, 206);
    assert.deepEqual(Buffer.from(slice.body), file.subarray(0, 64));
    assert.deepEqual(Buffer.from((await media(other.token, 'bytes=-12')).body), file.subarray(-12));
    assert.equal((await media(other.token, 'bytes=100-4')).status, 416);
    await assert.rejects(s.act('publish', lesson, owner.token, Buffer.from('undecodable data')), {
      code: 'clip',
    });
    assert.equal((await s.act('state', {}, owner.token)).value.room.lessons.length, 3);
    assert.equal(
      (await f({ ...request, headers: { ...request.headers, cookie: 'plsid=' + other.token } })).status,
      403,
    );
  } finally {
    s.close();
  }
});

test('Local video adapter stores a clip separately, rejects unsupported clips and rolls back failures', async () => {
  const blobs = new Map();
  const store = { put: async (k, v) => blobs.set(k, v), remove: async (k) => blobs.delete(k) };
  const call = portable(memoryStore(), globalThis.crypto, store);
  await call('register', profile('testUpload', 'teacher'));
  await call('createRoom', group);
  await call('publish', lesson);
  await call('publish', lesson);
  const file = readFileSync(new URL('../public/assets/speed.mp4', import.meta.url));
  const l = await call('publish', { ...lesson, media: 'file' }, new Blob([file]));
  const id = l.room.lessons[0].id;
  assert.deepEqual(Buffer.from(await blobs.get(id).arrayBuffer()), file);
  await assert.rejects(call('publish', lesson, new Blob(['invalid content'])), { code: 'clip' });
  assert.equal((await call('state')).room.lessons.length, 3);
});

test('Questions after the first 14 seconds work on teacher uploads and direct recordings', () => {
  // The domain layer checks the source category. Playback time comes from the browser.
  const { pair, room } = demoClass('COURSE22', () => crypto.randomUUID(), Date.now());
  const repo = { get: () => room, list: () => [room], put() {} };
  for (const upload of [true, false]) {
    const media = upload ? 'file' : 'https://example.org/class.mp4';
    const result = classroom(
      repo,
      pair.teacher,
      'publish',
      { ...lesson, media },
      undefined,
      Date.now(),
      upload,
    );
    const id = result.room.lessons[0].id;
    const ask = (second) =>
      classroom(repo, pair.student, 'ask', {
        code: room.code,
        lesson: id,
        second,
        text: 'Which time belongs to the second cart?',
      });
    assert.equal(ask(83).room.lessons[0].questions[0].second, 83);
    assert.throws(() => ask(-1), { code: 'invalid' });
    assert.throws(() => ask(43201), { code: 'invalid' });
  }
});
