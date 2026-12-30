// Optional full card round trip using a software canvas. No requests leave this process.
// Run from the repository root with the optional renderer described in README.md.
import { createCanvas, loadImage, Image, GlobalFonts } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { testSpace } from './adapter.mjs';
import { bundle } from '../hosted/build.mjs';

import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const worker = (await import('data:text/javascript;base64,' + Buffer.from(bundle()).toString('base64')))
  .default;
for (const [n, k] of [
  ['manrope', 'Manrope'],
  ['noto', 'Noto'],
])
  assert.ok(
    GlobalFonts.registerFromPath(
      new URL('../public/assets/' + n + '.woff2', import.meta.url).pathname,
      k,
    ),
  );
const env = testSpace(),
  site = new URL('/', process.env.PL_TEST_ORIGIN || 'https://pocketlesson.demo.example.test/').href,
  fixture = 'dummy-synthetic-space';
const html = await (await worker.fetch(new Request(site), env)).text();
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
assert.equal(scripts.length, 3);
let latestPNG;
function session(url) {
  let busy = false,
    lastResponse;
  const fields = {},
    events = {},
    result = {};
  const elem = (type = '') => ({
    type,
    hidden: false,
    dataset: {},
    classList: { toggle() {}, remove() {}, add() {} },
    addEventListener() {},
    setAttribute(n) {
      if (n === 'aria-busy') busy = true;
    },
    removeAttribute(n) {
      if (n === 'aria-busy') busy = false;
    },
    focus() {},
    click() {},
    remove() {},
    append(...items) {
      for (const el of items) if (el.download) result.link = el;
    },
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
    querySelectorAll() {
      return [];
    },
  });
  for (const id of ['panel', 'app', 'toast', 'join']) fields[id] = elem();
  const doc = {
    body: elem(),
    documentElement: elem(),
    fonts: { ready: Promise.resolve() },
    getElementById: (k) => fields[k] || null,
    addEventListener: (k, fn) => (events[k] = fn),
    createElement(kind) {
      if (kind !== 'canvas') return elem(kind);
      const c = createCanvas(1, 1);
      c.toBlob = (cb, mime) => {
        if (mime === 'image/jpeg') {
          cb(new Blob([c.toBuffer('image/jpeg', 98)], { type: mime }));
          return;
        }
        latestPNG = c.toBuffer('image/png');
        cb(new Blob([latestPNG], { type: 'image/png' }));
      };
      return c;
    },
  };
  class Raster extends Image {
    set src(v) {
      this.source = v;
      if (v.startsWith('data:image/svg')) super.src = Buffer.from(v.split(',')[1], 'base64');
    }
    get src() {
      return this.source;
    }
    async decode() {
      if (this.naturalWidth > 0) return;
      await new Promise((ok, err) => {
        this.onload = ok;
        this.onerror = err;
      });
    }
  }
  const sessionStorage = new Map();
  const local = {
    getItem: (k) => sessionStorage.get(k),
    setItem: (k, v) => sessionStorage.set(k, v),
    removeItem: (k) => sessionStorage.delete(k),
  };
  const ctx = {
    URL,
    URLSearchParams,
    TextEncoder,
    Blob,
    Image: Raster,
    crypto: globalThis.crypto,
    location: new URL(url),
    history: { replaceState() {} },
    document: doc,
    navigator: { language: 'en' },
    localStorage: local,
    sessionStorage: local,
    scrollTo() {},
    setTimeout() {},
    clearTimeout() {},
    FormData: class {
      constructor(el) {
        // Browsers submit one value per checked collection under the same name.
        const data = new FormData();
        for (const [key, value] of Object.entries(el.values)) {
          for (const item of [value].flat()) data.append(key, item);
        }
        return data;
      }
    },
    createImageBitmap: async (file) => {
      let im = await loadImage(Buffer.from(await file.arrayBuffer()));
      im.close = () => {};
      return im;
    },
    fetch: async (path, opts) => {
      let req = new Request(new URL(path, site), opts);
      req.headers.set('oai-authenticated-user-id', fixture);
      let res = await worker.fetch(req, env);
      lastResponse = await res.clone().json();
      return res;
    },
  };
  ctx.window = ctx;
  ctx.self = ctx;
  const settle = async () => {
    const end = Date.now() + 18000;
    while (busy) {
      if (Date.now() > end) throw Error('fixture timeout');
      await new Promise((ok) => setTimeout(ok, 4));
    }
    assert.equal(lastResponse?.error, undefined);
    return lastResponse;
  };
  for (const script of scripts) runInNewContext(script, ctx);
  return Object.assign(result, {
    fields,
    settle,
    ctx,
    screen: () => fields.app.innerHTML,
    click: async (cmd, opts = {}) => {
      events.click({ target: { closest: () => ({ dataset: { do: cmd, ...opts } }) } });
      return settle();
    },
    submit: async (form, values, extra = {}) => {
      events.submit({ preventDefault() {}, target: { dataset: { form, ...extra }, values } });
      return settle();
    },
    scan: async (bytes) => {
      fields.join.value = '';
      events.change({ target: { id: 'readQR', files: [new Blob([bytes], { type: 'image/png' })] } });
      await settle();
      return fields.join.value;
    },
  });
}
try {
  const T = session(site);
  await T.settle();
  assert.ok(T.screen().includes('تسجيل الدخول'));
  await T.click('register');
  const teacher = {
    role: 'teacher',
    name: 'سارة سالم',
    school: 'مدرسة الاختبار',
    kind: 'public',
    username: 'teacher_tmp',
    password: 'qa-only-password-a',
  };
  const student = {
    role: 'student',
    name: 'طالب تجريبي',
    username: 'learner_tmp',
    password: 'qa-only-password-b',
  };
  assert.equal((await T.submit('register', teacher)).rooms.length, 0);
  const klass = {
    school: teacher.school,
    kind: 'public',
    grade: 'الخامس العلمي',
    section: 'أ',
    subject: 'الفيزياء',
  };
  const { room } = await T.submit('createRoom', klass);
  await T.click('pdf');
  assert.match(T.link.download, /\.pdf$/);
  const bytes = Buffer.from(await (await fetch(T.link.href)).arrayBuffer());
  assert.equal(bytes.subarray(0, 8).toString(), '%PDF-1.4');
  if (process.env.PL_TEST_PDF) writeFileSync(process.env.PL_TEST_PDF, bytes);
  await T.click('saveCard');
  assert.ok(latestPNG?.length > 5000, T.fields.toast.textContent || 'PNG missing');
  assert.equal(T.link.download, 'PocketLesson-Card-' + room.code + '.png');
  const full = latestPNG;
  const im = await loadImage(full);
  assert.deepEqual([im.width, im.height], [1200, 1660]);
  const S = session(site);
  await S.settle();
  assert.equal(await S.scan(full), room.code);
  console.log(
    'PASS 1: Private app generated a full 1200x1660 card in software canvas. Bundled photo reader parsed the saved PNG.',
  );
  const half = createCanvas(600, 830);
  half.getContext('2d').drawImage(im, 0, 0, 600, 830);
  assert.equal(await S.scan(half.toBuffer('image/png')), room.code);
  await T.click('backToCard');
  await T.click('download');
  assert.equal(await S.scan(latestPNG), room.code);
  const scanCtx = createCanvas(1200, 1660);
  scanCtx.getContext('2d').drawImage(im, 0, 0);
  const url = S.ctx.jsQR(scanCtx.getContext('2d').getImageData(0, 0, 1200, 1660).data, 1200, 1660).data;
  assert.equal(url, site + '?join=' + room.code);
  console.log(
    'PASS 2: Half-sized card and QR-only PNG decode to the same classroom. The card payload uses the private site origin.',
  );
  await T.click('close');
  const { room: b } = await T.submit('createRoom', {
    ...klass,
    section: 'ب',
    kind: 'private',
    school: 'مدرسة أخرى',
  });
  assert.notEqual(b.code, room.code);
  await T.click('close');
  await T.click('chooseRoom', { code: room.code });
  const lesson = (
    await T.submit('publish', {
      title: 'التسارع',
      shelf: ['work', 'full'],
      media: 'force',
      body: '',
      task: 'ماذا يحدث للتسارع عند مضاعفة الكتلة وبقاء القوة ثابتة؟',
      due: '',
    })
  ).room.lessons[0];
  assert.ok(lesson?.id, 'Publishing should create a lesson in the selected section');
  assert.deepEqual(lesson.shelves, ['work', 'full']);
  await S.submit('join', { join: S.fields.join.value });
  await S.click('register');
  assert.match(S.screen(), /value="student" checked/);
  const joined = await S.submit('register', student);
  assert.equal(joined.room.code, room.code);
  assert.equal(joined.rooms.length, 1);
  assert.equal(joined.room.lessons[0].id, lesson.id);
  await S.click('identity');
  assert.match(S.fields.panel.innerHTML, /طباعة الهوية/);
  await S.click('saveCard');
  const idCard = await loadImage(latestPNG);
  scanCtx.getContext('2d').drawImage(idCard, 0, 0);
  const idPayload = S.ctx.jsQR(
    scanCtx.getContext('2d').getImageData(0, 0, 1200, 1660).data,
    1200,
    1660,
  ).data;
  assert.equal(idPayload, 'PLID:' + joined.room.pass);
  assert.ok(!idPayload.includes(room.code));
  await S.click('close');
  console.log('PASS 3: Saved classroom PDF and read the membership-only payload of the student ID.');
  await S.click('lesson', { id: lesson.id });
  await S.submit('ask', { text: 'هل تغيّرت القوة؟' }, { second: '9' });
  await S.submit('submit', { answer: 'ينخفض التسارع إلى نصف قيمته' });
  console.log(
    'PASS 4: A second profile signed up with this card, saw the new lesson, asked at 00:09 and submitted a solution.',
  );
  assert.equal((await T.click('chooseRoom', { code: b.code })).room.lessons.length, 0);
  const refreshed = await T.click('chooseRoom', { code: room.code });
  const latest = refreshed.room.lessons[0];
  const uid = Object.keys(latest.work)[0];
  assert.equal(latest.questions[0].second, 9);
  await T.click('lesson', { id: lesson.id });
  await T.click('attendance');
  await T.submit('attendance', { [uid]: 'absent' }, { version: '0' });
  assert.ok(T.screen().includes('الغياب 1'));
  await T.submit('reply', { text: 'القوة ثابتة' }, { question: latest.questions[0].id });
  await T.submit(
    'review',
    { decision: 'done', feedback: 'جواب صحيح', score: '10' },
    { student: uid, attempt: '1' },
  );
  await S.click('logout');
  const back = await S.submit('login', { username: student.username, password: student.password });
  assert.equal(back.room.lessons[0].mine.feedback, 'جواب صحيح');
  assert.equal(back.room.lessons[0].questions[0].reply, 'القوة ثابتة');
  await S.click('lesson', { id: lesson.id });
  assert.ok(S.screen().includes('جواب صحيح') && S.screen().includes('القوة ثابتة'));
  console.log(
    'PASS 5: Section B stayed empty. After logout and login, section A student saw the review and the timestamped reply.',
  );
  await T.click('logout');
  assert.equal((await T.submit('login', teacher)).rooms.length, 2);
  const L = session(url);
  await L.settle();
  await L.click('login');
  assert.equal(back.room.lessons[0].mine.score, 10);
  assert.equal(back.room.lessons[0].attendance, 'absent');
  assert.ok(S.screen().includes('10 / 10'));
  console.log(
    'PASS 6: Saved an absence, confirmed student-visible grade 10/10 and persisted the feedback across sessions.',
  );
  const viaURL = await L.submit('login', student);
  assert.equal(viaURL.room.code, room.code);
  console.log(
    'PASS 7: Teacher login restored both classes. Direct link in a fresh session opened the correct class on student login.',
  );
} finally {
  env.close();
}
