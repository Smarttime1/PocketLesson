import { units } from '../src/core.mjs';
export function demoClass(code, uid, now) {
  const teacher = { id: uid(), role: 'teacher', demo: true, name: 'Mariam Hassan', code };
  const student = { id: uid(), role: 'student', demo: true, name: 'Omar Ali' };
  teacher.school = 'مدرسة الأفق';
  teacher.kind = 'public';
  teacher.peer = student.id;
  const lessons = ['force', 'speed'].map((media, i) => ({
    id: uid(),
    media,
    ...units[media],
    published: now - i * 86400000,
    due: '',
    work: {},
    questions: [],
  }));
  const room = {
    code,
    owner: teacher.id,
    teacher: teacher.name,
    subject: ['Physics', 'الفيزياء'],
    grade: ['Grade 11', 'الخامس العلمي'],
    school: ['Horizon School', 'مدرسة الأفق'],
    kind: 'public',
    section: ['A', 'أ'],
    demo: true,
    members: { [student.id]: student.name },
    lessons,
  };
  return { room, pair: { teacher, student } };
}
