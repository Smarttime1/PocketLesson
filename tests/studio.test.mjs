import test from 'node:test';
import assert from 'node:assert/strict';
import { storyModel, storyAt } from '../src/studio.mjs';
import { screens } from '../src/ui.mjs';
import { trialTotals, totalsSheet } from '../src/entry.mjs';
import { cartState } from '../src/lab.mjs';
import { readReturn } from '../src/handoff.mjs';
import { buildPage } from '../scripts/build.mjs';
const draw = (state) =>
  screens({ lang: 'ar', shared: true, rooms: [], ...state }, {}, () => '<svg/>').screen();
test('Landing and sign-up keep role paths explicit and student forms disable school fields', () => {
  const front = draw({ page: 'welcome' });
  for (const key of ['teacher', 'student', 'field', 'login', 'tour'])
    assert.ok(front.includes('data-do="' + key + '"'));
  const student = draw({ page: 'register', roleChoice: 'student' });
  assert.match(student, /value="student" checked/);
  assert.match(student, /id="teacherFields" hidden/);
  assert.match(draw({ page: 'register', roleChoice: 'teacher' }), /value="teacher" checked/);
  assert.doesNotMatch(front, /name="password"/);
});
test('Both entry points run the same application and presentation code', () => {
  const html = buildPage('presentation');
  assert.equal(html.replace('"presentation":true', '"presentation":false'), buildPage('local'));
  for (const name of ['cartLab', 'launchStudio', 'trialTotals', 'storyAt', 'makeSheet'])
    assert.ok(html.includes('function ' + name + '('));
});
test('English and Arabic practice sessions use the shared permissions and reject a second ticket', () => {
  for (const lang of ['en', 'ar']) {
    const s = storyModel(lang);
    for (let i = 0; i < 12; i++) storyAt(s, i);
    const a = storyAt(s, 8),
      b = storyAt(s, 9);
    assert.equal(a.student.members, undefined);
    assert.equal(a.student.lessons[0].trials, undefined);
    assert.equal(a.student.lessons[0].tickets, undefined);
    assert.equal(readReturn(a.raw, a.lesson).second, 9);
    assert.throws(() => readReturn(a.raw, b.lesson), { code: 'expired' });
    assert.throws(() => readReturn(a.raw, storyAt(storyModel(lang), 8).lesson), { code: 'expired' });
    assert.equal(b.progress.recovered, 0);
    assert.equal(storyAt(s, 10).progress.recovered, 1);
  }
});
test('Revisions leave absences open and help and timing never determine approval', () => {
  const s = storyModel('en');
  s.elapsed = 22;
  s.helped = true;
  s.gradeWork = 'revise';
  const r = storyAt(s, 10);
  assert.equal(r.trial.median, 22);
  assert.equal(r.trial.unassisted, 0);
  assert.equal(r.progress.recovered, 0);
  s.gradeWork = 'done';
  s.elapsed = null;
  const a = storyAt(s, 10);
  assert.equal(a.trial.issued, 0);
  assert.equal(a.progress.recovered, 1);
  assert.equal(a.student.lessons[0].attendance, 'absent');
  assert.equal(a.student.lessons[0].questions[0].reply, s.reply);
});
test('The teacher sees action buttons and aggregate trial totals without student names. No lesson data leaks into the public view.', () => {
  const s = storyModel('ar');
  s.title = '<bad field>';
  s.elapsed = 16;
  const a = storyAt(s, 10);
  s.elapsed = 20;
  s.helped = true;
  s.name = 'TEST_PRIVATE';
  const b = storyAt(s, 10);
  const room = { ...b.room, lessons: [a.lesson, b.lesson] };
  assert.deepEqual(trialTotals(room.lessons), {
    issued: 2,
    received: 2,
    unassisted: 1,
    approved: 2,
    absent: 2,
    recovered: 2,
  });
  assert.doesNotMatch(totalsSheet(room.lessons), /TEST_PRIVATE|bad field/);
  const admin = draw({ page: 'field', room, me: { role: 'teacher', name: 'Teacher' } });
  assert.match(admin, /trialIssue/);
  assert.match(admin, /trialRead/);
  assert.match(admin, /trialTotals/);
  assert.doesNotMatch(admin, /<bad field>|TEST_PRIVATE/);
  for (const me of [null, { role: 'student', name: 'Student' }])
    assert.doesNotMatch(draw({ page: 'field', me, room: b.student }), /bad field|trialTotals|trialRead/);
});
test('The cart lab uses the same constant force and elapsed time as the lesson', () => {
  for (const m of [1, 2, 3])
    for (let n = 0; n <= 1000; n++) {
      const t = n / 1000,
        { x, y, acceleration } = cartState(t, m);
      assert.equal(x, 2 * t * t);
      assert.equal(acceleration, 4 / m);
      assert.ok(Math.abs(y - (acceleration * t * t) / 2) < 1e-10);
    }
});
