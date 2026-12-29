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

import { encodeReturn, readReturn, pilotSummary, makeSheet } from '../src/handoff.mjs';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
async function handoff(factory) {
  const t = factory(),
    u = factory();
  await t('register', person('testpod', 'teacher'));
  const { room } = await t('createRoom', group),
    code = room.code;
  const first = (await t('publish', { ...task, code })).room.lessons[0];
  const student = (await u('register', person('testkid'))).me.id;
  await u('join', { code });
  const fields = { code, lesson: first.id, student },
    issue = { ...fields, measure: true, previous: '' };
  await assert.rejects(u('issue', issue), { code: 'access' });
  await t('attendance', { ...fields, records: { [student]: 'absent' }, version: 0 });
  const sheet = (await t('issue', issue)).room.lessons[0],
    ticket = sheet.tickets[student];
  assert.equal(pilotSummary(sheet).issued, 1);
  assert.ok(!JSON.stringify(await u('state', { code })).includes(ticket.serial));
  const answer = 'عند مضاعفة الكتلة ينخفض التسارع للنصف.';
  const qr = encodeReturn([ticket.serial, answer, 'لماذا؟', 9, 42]);
  const msg = readReturn(qr, sheet);
  assert.equal(msg.answer, answer);
  assert.throws(() => readReturn(qr, { tickets: {} }), { code: 'expired' });
  await assert.rejects(t('issue', issue), { code: 'stale' });
  const other = (await t('publish', { ...task, code })).room.lessons[0];
  const data = { ...fields, ...msg, helped: false };
  await assert.rejects(t('returnWork', { ...data, lesson: other.id }), { code: 'expired' });
  await assert.rejects(u('returnWork', data), { code: 'access' });
  const received = (await t('returnWork', data)).room.lessons.find((x) => x.id === first.id);
  assert.equal(received.work[student].state, 'sent');
  assert.equal(received.questions[0].second, 9);
  assert.equal(pilotSummary(received).recovered, 0);
  assert.equal(pilotSummary(received).median, 42);
  await assert.rejects(t('returnWork', data), { code: 'expired' });
  const graded = (
    await t('review', { ...fields, feedback: 'صحيح', decision: 'done', attempt: 1, score: 10 })
  ).room;
  const m = pilotSummary(graded.lessons.find((x) => x.id === first.id));
  assert.deepEqual(m, {
    issued: 1,
    received: 1,
    unassisted: 1,
    median: 42,
    approved: 1,
    absent: 1,
    recovered: 1,
  });
  assert.ok(!JSON.stringify(m).includes(student));
  const next = { ...issue, lesson: other.id };
  const active = (await t('issue', next)).room.lessons[0].tickets[student];
  await t('revoke', { ...next, serial: active.serial });
  await assert.rejects(t('returnWork', { ...data, lesson: other.id, serial: active.serial }), {
    code: 'expired',
  });
  const again = (await t('issue', next)).room.lessons[0].tickets[student];
  const free = (
    await t('returnWork', { ...data, elapsed: null, lesson: other.id, serial: again.serial })
  ).room.lessons[0];
  assert.equal(pilotSummary(free).issued, 0);
  assert.equal(free.work[student].answer, answer);
}
test('SQLite offline handoff, voluntary timing, wrong lesson, duplicate and cancelled return', async () => {
  const db = createSchool();
  try {
    await handoff(() => sqlite(db));
  } finally {
    db.close();
  }
});
test('Worker D1 simulation accepts one personal offline return with Arabic text and a question', async () => {
  const env = testSpace();
  try {
    await handoff(() => api(env));
  } finally {
    env.close();
  }
});
test('Browser file with independent sessions handles the same full offline cycle', async () => {
  const m = memory();
  await handoff(() => portable(m, globalThis.crypto, null, memory()));
});
test('Exported lesson runs without a network and generates a readable Arabic reply QR', () => {
  const source = (file) => readFileSync(new URL('../public/' + file, import.meta.url));
  const module = { exports: {} };
  runInNewContext(String(source('vendor/read.js')), { module, exports: module.exports });
  const decode = module.exports;
  const serial = '14568607a3384a94ad23c90a9e3701b3';
  const sheet = makeSheet(
    { ...task, title: '<script>error()</script>', body: '<img src=x>' },
    { serial, measure: true },
    'data:video/mp4;base64,' + source('assets/force.mp4').toString('base64'),
    { reader: String(source('vendor/qr.js')), logo: 'logo' },
    true,
  );
  assert.equal((sheet.match(/<script>/g) || []).length, 1);
  assert.ok(!sheet.includes('<img src=x>'));
  assert.match(sheet, /connect-src 'none'/);
  const field = {},
    pixels = [];
  let now = 0;
  const node = (i) => (field[i] ??= { value: '', scrollIntoView() {}, currentTime: 9 });
  const pen = {
    fillRect(x, y, w, h) {
      if (this.fillStyle === '#fff') return;
      for (let i = y; i < y + h; i++)
        for (let j = x; j < x + w; j++) pixels[i * field.code.width + j] = 1;
    },
  };
  node('code').getContext = () => pen;
  const ctx = {
    document: { querySelectorAll: () => [], getElementById: node, documentElement: {} },
    performance: { now: () => now },
    TextEncoder,
    btoa,
  };
  ctx.window = ctx;
  runInNewContext(sheet.match(/<script>([\s\S]+?)<\/script>/)[1], ctx);
  node('begin').onclick();
  now = 31000;
  node('answer').value = 'التسارع يصير النصف';
  node('question').value = 'ليش؟';
  node('make').onclick();
  const n = field.code.width,
    rgba = new Uint8ClampedArray(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) if (pixels[i]) rgba.fill(0, i * 4, i * 4 + 3);
  const qr = decode(rgba, n, n).data;
  const decoded = readReturn(qr, { tickets: { student1: { serial } } });
  assert.equal(decoded.elapsed, 31);
  assert.equal(decoded.second, 9);
  assert.equal(decoded.answer, node('answer').value);
  node('answer').value = 'س'.repeat(1600);
  node('make').onclick();
  assert.equal(node('code').hidden, true);
  assert.throws(() => readReturn('non-lesson text', {}), { code: 'wrongReturn' });
});
