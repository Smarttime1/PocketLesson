import test from 'node:test';
import assert from 'node:assert/strict';
import { screens } from '../src/ui.mjs';
import { buildPage } from '../scripts/build.mjs';
import { followUp } from '../src/campus.mjs';
test('Navigation, timestamp, teaching example and real role entry are available in both languages', () => {
  for (const lang of ['en', 'ar']) {
    const page = screens(
      { lang, page: 'welcome', rooms: [] },
      { study: 'portrait', force: 'local-movie' },
      () => '<svg/>',
    ).screen();
    assert.equal((page.match(/<h1>/g) || []).length, 1);
    assert.match(page, /Cosmo Hacks 2026/);
    assert.match(page, /src="portrait"/);
    assert.match(page, /id="snippet7"[^>]+src="local-movie"/);
    for (const cmd of [
      'way7',
      'stage7',
      'decision7',
      'teacher',
      'student',
      'field',
      'sample',
      'tryLab',
      'tour',
      'login',
    ])
      assert.ok(page.includes('data-do="' + cmd + '"'));
    assert.doesNotMatch(page, /AI Teacher|AI Sodo/);
  }
});
test('The two decisions on the example never overwrite the original roll', () => {
  for (const state of ['revise', 'done']) {
    const record = followUp({ lessons: [{ attendance: 'absent', mine: { state } }] });
    assert.equal(record.absent, 1);
    assert.equal(record.recovered, state === 'done' ? 1 : 0);
  }
});
test('Competition handout has an embedded illustration, local styles and reduced motion support', () => {
  const page = buildPage('local');
  assert.match(page, /"study":"data:image\/webp;base64/);
  assert.match(page, /prefers-reduced-motion/);
  assert.doesNotMatch(page, /AI Sodo|AI Teacher|<iframe /);
});
