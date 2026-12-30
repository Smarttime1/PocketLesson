import { person, group } from './scenarios.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext, Script } from 'node:vm';
import { portable } from '../src/local.mjs';
import { screens, stamp, inviteCode, inviteTarget, qrImage } from '../src/ui.mjs';
import { buildPage } from '../scripts/build.mjs';

function vendor(name) {
  const module = { exports: {} };
  runInNewContext(readFileSync(new URL('../public/vendor/' + name + '.js', import.meta.url), 'utf8'), {
    module,
    exports: module.exports,
  });
  return module.exports;
}
const encode = vendor('qr'),
  decode = vendor('read');

test('An actual printed QR matrix decodes to the same code in both modes', () => {
  const code = 'QZP7AR52';
  const targets = [
    'PocketLesson:' + code,
    inviteTarget('https://class.example.edu/index.html?lang=en#x', code),
  ];
  assert.equal(targets[1], 'https://class.example.edu/index.html?join=' + code);
  for (const target of targets) {
    const svg = qrImage(target, encode);
    const size = Number(svg.match(/viewBox="0 0 (\d+)/)[1]),
      factor = 6,
      n = size * factor;
    const pixels = new Uint8ClampedArray(n * n * 4).fill(255);
    for (const [, sx, sy] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
      for (let i = 0; i < factor; i++)
        for (let j = 0; j < factor; j++) {
          const x = Number(sx) * factor + i,
            y = Number(sy) * factor + j,
            k = (y * n + x) * 4;
          pixels[k] = pixels[k + 1] = pixels[k + 2] = 0;
        }
    }
    const result = decode(pixels, n, n);
    assert.equal(result.data, target);
    assert.equal(inviteCode(result.data), code);
  }
  assert.equal(inviteCode(' qzp7-ar52 '), code);
});
test('Both languages render class, student, teacher, upload, invite, sign-in and review states', async () => {
  const mem = new Map();
  const call = portable({
    getItem: (k) => mem.get(k),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  });
  const qr = (code) => qrImage('PocketLesson:' + code, encode),
    assets = { logo: 'logo.svg', forcePoster: 'a', speedPoster: 'b', force: 'f', speed: 's' };
  const t = person('Teacher', 'teacher');
  await call('register', t);
  const x = await call('createRoom', group);
  const title = 'A < B & "</h1><img src=x>';
  const { room } = await call('publish', {
    media: 'speed',
    task: 'Analyze distance',
    title,
    body: 'Speed is distance over time.',
  });
  const ctx = { code: room.code, lesson: room.lessons[0].id };
  await call('logout');
  await call('register', person('Student'));
  const s = await call('join', { code: room.code });
  await call('ask', { ...ctx, second: 4, text: 'Why?' });
  const a = await call('submit', { ...ctx, answer: '<script>unsafe</script>' });
  await call('logout');
  const reviewed = await call('login', t);
  for (const lang of ['en', 'ar']) {
    for (const item of [{ me: null }, x, s, a, reviewed]) {
      const page = (lesson) => screens({ ...item, lang, lesson }, assets, qr).screen();
      const base = page();
      assert.match(base, /PocketLesson/);
      assert.doesNotMatch(base, /undefined|NaN|<img src=x>/);
      if (!item.me) {
        assert.match(base, /data-form="login"/);
        assert.doesNotMatch(base, /data-do="demo-/);
      }
      if (item.me?.role === 'teacher') assert.match(base, /data-do="share"/);
      if (item.me?.role === 'student') assert.match(base, /data-do="filter"/);
      if (item.room?.lessons[0]?.id === ctx.lesson) {
        const detail = page(ctx.lesson);
        assert.match(detail, /<video controls playsinline/);
        assert.doesNotMatch(detail, /<script>|<img src=x>/);
        if (item === reviewed) {
          assert.match(detail, /data-form="review"/);
          assert.match(detail, /data-form="reply"/);
          assert.match(detail, /0:04/);
        }
        if (item === s) {
          assert.match(detail, /data-form="submit"/);
          assert.match(detail, /data-do="pin"/);
        }
      }
    }
    for (const modal of ['share', 'createRoom', 'new', 'editRoom', 'join']) {
      const content = screens({ ...x, lang, modal }, assets, qr).modal();
      assert.ok(content.includes('data-do="close"'));
      if (modal === 'new') assert.match(content, /name="recording"/);
      if (modal === 'share') assert.ok(content.includes(x.room.code));
    }
  }
  assert.equal(stamp(63), '01:03');
});

test('Single-file output ships its own scripts, fonts, licensed assets and both playable clips', () => {
  for (const mode of ['shared', 'local']) {
    const html = buildPage(mode);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    assert.equal(scripts.length, 3);
    scripts.forEach((code) => new Script(code));
    assert.doesNotMatch(html, /<script src|<link rel="stylesheet"|type="module"/i);
    assert.match(html, /data:font\/woff2;base64/);
    const videos = [...html.matchAll(/data:video\/mp4;base64,([A-Za-z0-9+/=]+)/g)];
    assert.equal(videos.length, 2);
    for (const [i, name] of ['speed', 'force'].entries()) {
      assert.deepEqual(
        Buffer.from(videos[i][1], 'base64'),
        readFileSync(new URL('../public/assets/' + name + '.mp4', import.meta.url)),
      );
    }
  }
});

// Pure Node event-handler integration. This is not a browser or layout test.
test('Built application requires two logins for a publish, submit and review cycle', async () => {
  const html = buildPage();
  const listeners = {};
  const el = () => ({
    dataset: {},
    hidden: false,
    classList: { toggle() {}, remove() {}, add() {} },
    addEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    append() {},
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  });
  const app = el(),
    panel = el(),
    toast = el();
  app.querySelectorAll = () => [];
  const nodes = { app, panel, toast };
  const doc = {
    getElementById: (k) => nodes[k] || null,
    documentElement: el(),
    body: el(),
    addEventListener: (k, fn) => (listeners[k] = fn),
  };
  const map = new Map();
  const ctx = {
    URL,
    URLSearchParams,
    crypto: globalThis.crypto,
    navigator: { language: 'en' },
    document: doc,
    TextEncoder,
    location: new URL('file:///PocketLesson.html'),
    localStorage: {
      getItem: (k) => map.get(k) || null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    },
    scrollTo() {},
    setTimeout() {},
    clearTimeout() {},
    FormData: class {
      constructor(el) {
        const entries = Object.entries(el.values);
        entries.getAll = key => entries.filter(([k])=>k===key).flatMap(([,v])=>v);
        return entries;
      }
    },
  };
  ctx.window = ctx;
  ctx.self = ctx;
  for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) runInNewContext(js, ctx);
  let busy = false;
  doc.body.setAttribute = (k) => {
    if (k === 'aria-busy') busy = true;
  };
  doc.body.removeAttribute = (k) => {
    if (k === 'aria-busy') busy = false;
  };
  const settle = async () => {
    const deadline = Date.now() + 15000;
    do {
      await new Promise((r) => setTimeout(r, 5));
      assert.ok(Date.now() < deadline);
    } while (busy);
  };

  const click = async (cmd, opts = {}) => {
    listeners.click({ target: { closest: () => ({ dataset: { do: cmd, ...opts } }) } });
    await settle();
  };
  const submit = async (form, values, meta = {}) => {
    listeners.submit({ preventDefault() {}, target: { dataset: { form, ...meta }, values } });
    await settle();
  };
  await settle();
  assert.match(app.innerHTML, /data-do="tour"/);
  await click("login");
  assert.match(app.innerHTML, /data-form="login"/);
  const t = person('Owner1', 'teacher'),
    u = person('Student2');
  await click('register');
  await submit('register', t);
  await submit('createRoom', group);
  const code = panel.innerHTML.match(/classCode">([A-Z2-9]{8})/)[1];
  await click('close');
  assert.match(app.innerHTML, /New lesson/);
  await click('new');
  assert.ok(panel.open);
  await submit('publish', {
    title: 'Today’s test',
    shelf: ['full', 'exam'],
    body: 'Short',
    task: 'Answer this',
    media: 'force',
    due: '',
  });
  assert.match(app.innerHTML, /Today’s test/);
  assert.match(app.innerHTML, /Full material · Exam material/);
  await click("home");
  assert.match(app.innerHTML, /data-collections="full exam"/);
  assert.equal(panel.open, false);
  await click('logout');
  await submit('register', u);
  await submit('join', { join: code });
  const first = async () =>
    click('lesson', { id: app.innerHTML.match(/data-do="lesson" data-id="([^"]+)"/)[1] });
  await first();
  assert.match(app.innerHTML, /data-form="submit"/);
  await submit('submit', { answer: 'Test answer' });
  assert.match(app.innerHTML, /Test answer/);
  await click('logout');
  await submit('login', t);
  await first();
  assert.match(app.innerHTML, /Test answer/);
  const id = app.innerHTML.match(/data-student="([^"]+)"/)[1];
  await submit('review', { decision: 'done', feedback: 'Well done' }, { student: id, attempt: '1' });
  await click('logout');
  await submit('login', u);
  await first();
  assert.match(app.innerHTML, /Well done/);
  await click('lang');
  assert.match(app.innerHTML, /تم التصحيح/);
  await click('home');
  assert.match(app.innerHTML, /اللي فاتني/);
  await click('logout');
  assert.match(app.innerHTML, /تسجيل الدخول/);
});

test('The downloadable demo exactly matches a fresh build of the source', () => {
  const page = readFileSync(new URL('../demo/PocketLesson.html', import.meta.url), 'utf8');
  assert.equal(page === buildPage(), true, 'Run npm run demo to refresh the downloadable page');
});

test('School belongs to teacher registration, class and section belong in Settings', () => {
  for (const lang of ['ar', 'en']) {
    const s = {
      lang,
      shared: true,
      privateSite: true,
      page: 'register',
      rooms: [],
      me: null,
      room: null,
    };
    const show = (patch) =>
      screens({ ...s, ...patch }, { logo: 'logo', forcePoster: 'still' }, () => '<svg></svg>');
    const neutral = show({}).screen();
    assert.doesNotMatch(neutral,/name="role"[^>]*checked/);
    assert.match(neutral,/id="signup8" disabled/);
    const teacher = show({roleChoice:'teacher'}).screen();
    assert.match(teacher, /name="school"[^>]+required/);
    assert.match(teacher, /name="kind" required/);
    assert.doesNotMatch(teacher, /name="(grade|section|subject)"/);
    const fromCard = show({ pending: 'TRS2U569' }).screen();
    assert.match(fromCard, /value="student" checked/);
    assert.match(fromCard, /name="school"[^>]+disabled/);
    assert.match(fromCard, /name="kind" disabled/);
    assert.match(fromCard, /TRS2U569/);
    const login = show({ page: 'login' }).screen();
    assert.doesNotMatch(login, /name="(school|kind|grade|section|subject)"/);
    const me = { role: 'teacher', name: 'Tester', school: 'Example School', kind: 'private' };
    const setup = show({ me, page: 'settings', modal: 'createRoom' });
    assert.match(setup.screen(), /data-do="createRoom"/);
    assert.doesNotMatch(setup.screen(), /undefined|NaN/);
    const editor = setup.modal();
    for (const key of ['school', 'kind', 'grade', 'section', 'subject']) {
      assert.match(editor, new RegExp('name="' + key + '"[^>]*required'));
    }
    assert.match(editor, /value="private" selected/);
    assert.match(editor, /Example School/);
  }
});
