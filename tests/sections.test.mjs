import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSchool } from '../server/database.mjs';
import { portable } from '../src/local.mjs';
export const person = (name, role = 'student') => ({
  name,
  username: name,
  password: 'fictional-user-04',
  role,
  school: 'مدرسة النخيل',
  kind: 'public',
});
export const group = {
  school: 'مدرسة النخيل',
  kind: 'public',
  grade: 'الخامس العلمي',
  section: 'أ',
  subject: 'الفيزياء',
};
export const task = {
  title: 'قانون نيوتن',
  task: 'شنو يصير للتسارع؟',
  body: '',
  media: 'force',
  due: '',
};
export async function sections(call) {
  const teacher = person('Teacher1', 'teacher');
  for (const bad of [{ school: '  ' }, { kind: 'other' }, { kind: '' }])
    await assert.rejects(call('register', { ...teacher, ...bad }));
  const created = await call('register', teacher);
  assert.equal(created.room, null);
  assert.equal(created.rooms.length, 0);
  assert.equal(created.me.school, teacher.school);
  await assert.rejects(call('publish', task), { code: 'classFirst' });
  for (const key of ['school', 'kind', 'grade', 'section', 'subject'])
    await assert.rejects(call('createRoom', { ...group, [key]: '' }));
  const a = (await call('createRoom', group)).room;
  await assert.rejects(call('createRoom', { ...group, subject: '  الفيزياء ' }), { code: 'duplicate' });
  const b = (await call('createRoom', { ...group, section: 'ب' })).room;
  assert.notEqual(a.code, b.code);
  await assert.rejects(call('publish', task), { code: 'classFirst' });
  const edited = await call('editRoom', {
    ...group,
    school: 'الأفق',
    kind: 'private',
    section: 'ب',
    code: b.code,
  });
  assert.equal(edited.room.code, b.code);
  assert.equal(edited.room.kind, 'private');
  assert.equal(edited.room.school, 'الأفق');
  assert.equal(edited.rooms.length, 2);
  const published = await call('publish', { ...task, code: a.code });
  const lesson = published.room.lessons[0].id;
  assert.equal((await call('state', { code: b.code })).room.lessons.length, 0);
  await call('logout');
  await call('register', person('Visitor', 'teacher'));
  await assert.rejects(call('state', { code: a.code }), { code: 'access' });
  await assert.rejects(call('editRoom', { ...group, code: a.code }), { code: 'access' });
  await call('logout');
  const student = await call('register', person('Student1'));
  assert.equal(student.me.school, undefined);
  await assert.rejects(call('createRoom', group), { code: 'access' });
  await call('join', { code: a.code });
  const joined = await call('join', { code: a.code });
  assert.equal(joined.rooms.length, 1);
  assert.equal(joined.room.lessons[0].id, lesson);
  assert.equal(joined.room.section, 'أ');
  await assert.rejects(call('state', { code: b.code }), { code: 'access' });
  await call('submit', { lesson, code: a.code, answer: 'يقل إلى النصف' });
  await call('ask', { code: a.code, lesson, second: 8, text: 'هل القوة ثابتة؟' });
  await call('logout');
  const sec = await call('register', person('Student2'));
  const other = await call('join', { code: b.code });
  assert.equal(other.room.lessons.length, 0);
  assert.equal(other.room.school, 'الأفق');
  await assert.rejects(call('ask', { code: b.code, lesson, second: 2, text: 'Cross class' }), {
    code: 'lesson',
  });
  await call('logout');
  const returning = await call('login', teacher);
  assert.equal(returning.rooms.length, 2);
  const state = await call('state', { code: a.code });
  assert.equal(state.rooms.find((r) => r.code === a.code).waiting, 2);
  assert.equal(state.room.members[sec.me.id], undefined);
  const next = await call('publish', { ...task, title: 'حصة ثانية', code: a.code });
  assert.equal(next.room.code, a.code);
  const item = next.room.lessons[1];
  await call('reply', { code: a.code, lesson, question: item.questions[0].id, text: 'نعم' });
  await call('review', {
    code: a.code,
    lesson,
    student: student.me.id,
    decision: 'done',
    feedback: 'صحيح',
    attempt: 1,
  });
  await call('logout');
  const back = await call('login', person('Student1'));
  assert.equal(back.room.lessons.length, 2);
  assert.equal(back.room.lessons[1].mine.feedback, 'صحيح');
  assert.equal(back.room.lessons[1].questions[0].reply, 'نعم');
  assert.equal(back.rooms[0].waiting, undefined);
}
test('Portable profiles • school validation, two sections, membership, review and privacy', () =>
  sections(portable(undefined)));
test('SQLite profiles • independent sections and shared class cards', async () => {
  const server = createSchool();
  let token;
  try {
    await sections(async (op, data) => {
      const r = await server.act(op, data, token);
      token = r.token ?? token;
      return r.value;
    });
  } finally {
    server.close();
  }
});
test('A demo student can try a new section straight after the teacher creates it', async () => {
  const call = portable(undefined);
  await call('demo', { role: 'teacher' });
  const added = await call('createRoom', group);
  const learner = await call('demo', { role: 'student' });
  assert.equal(learner.room.code, added.room.code);
  assert.equal(learner.rooms.length, 2);
});
