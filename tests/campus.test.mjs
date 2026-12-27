import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portable } from '../src/local.mjs';
import { createSchool } from '../server/database.mjs';
import { serve } from '../hosted/worker.mjs';
import { testSpace } from './adapter.mjs';
import { person, group, task } from './scenarios.mjs';
import { csvTable, followUp } from '../src/campus.mjs';
import { screens } from '../src/ui.mjs';
import { cardPDF } from '../src/pdf-card.mjs';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
};
function api(env) {
  let ticket = '';
  return async (op, data = {}) => {
    const request = new Request('https://class.example.test/api', {
      method: 'POST',
      headers: {
        'oai-authenticated-user-id': 'local-demo',
        'X-PocketLesson': '1',
        'X-PL-Profile': ticket,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ op, data }),
    });
    const response = await serve(request, env, '');
    const obj = await response.json();
    if (!response.ok) throw Object.assign(Error(obj.error), { code: obj.error });
    ticket = obj.profileTicket ?? ticket;
    return obj;
  };
}
function sqlite(server) {
  let token = '';
  return async (op, data = {}) => {
    const res = await server.act(op, data, token);
    token = res.token ?? token;
    return res.value;
  };
}
async function cohort(factory) {
  const t = factory(),
    u = factory(),
    v = factory();
  for (const role of ['student', 'teacher'])
    await assert.rejects(t('demo', { role }), { code: 'auth' });
  await assert.rejects(t('createRoom', group), { code: 'auth' });
  await t('register', person('teacher9', 'teacher'));
  const { room } = await t('createRoom', group);
  const code = room.code;
  const first = (await t('publish', { ...task, code })).room.lessons[0];
  const ctx = { code, lesson: first.id };
  const sid = (await u('register', person('sue'))).me.id;
  const vid = (await v('register', person('kim'))).me.id;
  const join = await u('join', { code });
  assert.match(join.room.pass, /^[A-F0-9]{12}$/);
  await t('enrollment', { code, locked: true });
  await assert.rejects(v('join', { code }), { code: 'locked' });
  assert.equal((await u('join', { code })).room.pass, join.room.pass);
  await assert.rejects(u('enrollment', { code, locked: false }), { code: 'access' });
  await t('enrollment', { code, locked: false });
  const another = await v('join', { code });
  assert.notEqual(another.room.pass, join.room.pass);
  await assert.rejects(u('attendance', { ...ctx, records: { [sid]: 'present' } }), { code: 'access' });
  await assert.rejects(t('attendance', { ...ctx, records: { fake: 'absent' } }), { code: 'missing' });
  const roll = { ...ctx, version: 0, records: { [sid]: 'absent', [vid]: 'present' } };
  const marked = await t('attendance', roll);
  assert.equal(marked.room.passes[sid], join.room.pass);
  await assert.rejects(t('attendance', roll), { code: 'stale' });
  const me = await u('state', { code });
  assert.equal(me.room.lessons[0].attendance, 'absent');
  assert.equal(me.room.passes, undefined);
  assert.ok(!JSON.stringify(me).includes(another.room.pass));
  assert.ok(!JSON.stringify(me).includes(vid));
  assert.equal((await v('state', { code })).room.lessons[0].attendance, 'present');
  const work = await u('submit', { ...ctx, answer: 'First' });
  assert.equal(followUp(work.room).recovered, 0);
  const grade = { ...ctx, student: sid, attempt: 1, decision: 'done', feedback: 'ok' };
  await assert.rejects(t('review', { ...grade, score: '11' }), { code: 'score' });
  await t('review', { ...grade, decision: 'revise', score: '3' });
  const attempt = await u('submit', { ...ctx, answer: 'Second' });
  assert.equal(followUp(attempt.room).recovered, 0);
  const report = await t('review', { ...grade, attempt: 2, score: '9' });
  assert.equal(followUp(report.room, sid).recovered, 1);
  assert.equal(followUp(report.room, vid).recovered, 0);
  assert.equal(followUp(report.room, sid).average, '9.0');
  await u('logout');
  const back = await u('login', person('sue'));
  assert.equal(back.room.lessons[0].mine.score, 9);
  assert.equal(followUp(back.room).recovered, 1);
  assert.equal(back.room.pass, join.room.pass);
  const assets = { logo: 'logo', forcePoster: 'poster' };
  const render = (info, opts = {}) =>
    screens({ ...info, ...opts, lang: 'ar' }, assets, (value) => '<svg>' + value + '</svg>');
  const print = render(report).printBody('printAll');
  assert.equal((print.match(/class="studentPass/g) || []).length, 2);
  assert.ok(print.includes('PLID:' + join.room.pass) && print.includes('PLID:' + another.room.pass));
  const card = render(back, { modal: 'identity', member: sid }).printBody('print');
  assert.ok(
    card.includes('PLID:' + join.room.pass) &&
      !card.includes(another.room.pass) &&
      !card.includes(code),
  );
  const page = render(report, { lesson: first.id });
  assert.ok(page.printBody('sheet').includes(task.task));
  assert.ok(page.screen().includes('تسجيل الحضور'));
  assert.equal(page.reportData().length, 3);
  assert.equal(render(back).reportData().length, 2);
  assert.ok(render(report).printBody('printClass').includes(code));
  assert.doesNotMatch(render(report).printBody('printClass'), /cardButtons|undefined/);
  assert.doesNotMatch(render(report).screen(), /demo-teacher|demo-student|undefined/);
}
test('D1 worker • attendance, ID privacy, join gate, scoring, recovery and print sheets', async () => {
  const env = testSpace();
  try {
    await cohort(() => api(env));
  } finally {
    env.close();
  }
});
test('SQLite • three accounts, attendance, grade, membership and re-login', async () => {
  const db = createSchool();
  try {
    await cohort(() => sqlite(db));
  } finally {
    db.close();
  }
});
test('Local file • three independent tab sessions with one shared classroom', async () => {
  const storage = memory();
  await cohort(() => portable(storage, globalThis.crypto, null, memory()));
});
test('Report CSV neutralizes spreadsheet formulas and preserves commas, quotes and Arabic', () => {
  const csv = csvTable([
    ['أسئلة', 'name'],
    ['=unsafe', 'a,"b"'],
    ['  @name', 3],
  ]);
  assert.ok(
    csv.includes('"\'=unsafe"') &&
      csv.includes('"a,""b"""') &&
      csv.includes('أسئلة') &&
      csv.includes('"\'  @name"'),
  );
});
test('Card PDF has consistent binary offsets and a single A4 page', async () => {
  const pdf = cardPDF(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 1200, 1660);
  const txt = Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.equal(pdf.type, 'application/pdf');
  assert.ok(txt.startsWith('%PDF-1.4'));
  const index = Number(txt.match(/startxref\n(\d+)/)[1]);
  assert.equal(txt.slice(index, index + 4), 'xref');
  const refs = txt.slice(index).split('\n').slice(3, 8);
  refs.forEach((v, i) => assert.ok(txt.slice(Number(v.slice(0, 10))).startsWith(i + 1 + ' 0 obj')));
  assert.match(txt, /\/Count 1/);
});
