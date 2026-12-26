// The same classroom rules run inside the portable preview and behind the SQLite API.
export const units = {
  force: {
    title: ['Newton’s second law', 'قانون نيوتن الثاني'],
    body: [
      'Both carts start at rest. The same 4 N net force acts on 1 kg and 2 kg. The heavier cart accelerates half as much. Watch the simulation clock during slow motion.',
      'تبدأ العربتان من السكون. تؤثر قوة محصلة مقدارها ٤ نيوتن في كتلتين ١ و٢ كغم. تتسارع الأثقل بنصف تسارع الأخف. راقب زمن المحاكاة أثناء العرض البطيء.',
    ],
    task: [
      'What is the acceleration of each cart? Explain why they travel different distances.',
      'احسب تسارع كل عربة. ليش قطعن مسافتين مختلفتين؟',
    ],
  },
  speed: {
    title: ['Distance and speed', 'المسافة والسرعة'],
    body: [
      'A cart moves 12 metres along a straight track in 4 seconds. Average speed equals total distance divided by time.',
      'تقطع العربة ١٢ متراً بخط مستقيم خلال ٤ ثوانٍ. السرعة المتوسطة تساوي المسافة الكلية مقسومة على الزمن.',
    ],
    task: [
      'Calculate the average speed. At that speed, how far would it travel in 6 seconds?',
      'احسب السرعة المتوسطة. شكد تقطع العربة خلال ٦ ثوانٍ إذا بقيت سرعتها نفسها؟',
    ],
  },
};
export class ClassroomError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
export function check(value, code = 'invalid') {
  if (!value) throw new ClassroomError(code);
}
export function field(value, max, required = true) {
  check(typeof value === 'string');
  const s = value.trim();
  check(s.length <= max && (!required || s.length > 0));
  return s;
}
export function credentials(p) {
  const login = field(p.username, 32).toLowerCase();
  check(/^[a-z0-9][a-z0-9._-]{2,31}$/.test(login), 'username');
  check(
    typeof p.password === 'string' && p.password.length >= 8 && p.password.length <= 128,
    'password',
  );
  return login;
}
export function cleanCode(value) {
  const code = field(value, 32).replace(/[\s-]/g, '').toUpperCase();
  check(/^[A-Z2-9]{8}$/.test(code), 'code');
  return code;
}
export function randomCode(bytes) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(bytes, (v) => chars[v % 32]).join('');
}
export function schoolDetails(p) {
  const school = field(p.school, 80).replace(/\s+/g, ' ');
  check(['public', 'private'].includes(p.kind), 'school');
  return { school, kind: p.kind };
}
export function account(p, uid) {
  check(['student', 'teacher'].includes(p.role));
  const me = { id: uid, name: field(p.name, 48), role: p.role, demo: false };
  if (me.role === 'teacher') Object.assign(me, schoolDetails(p));
  return { me };
}
export function roomKey(r) {
  return JSON.stringify(
    [r.school, r.kind, r.grade, r.section, r.subject].map((x) =>
      String(x ?? '')
        .normalize('NFKC')
        .trim()
        .toLowerCase()
        .replace(/[\u0640\u064B-\u065F]/gu, '')
        .replace(/\s+/gu, ' '),
    ),
  );
}
function classDetails(p) {
  return {
    ...schoolDetails(p),
    grade: field(p.grade, 42),
    section: field(p.section, 24),
    subject: field(p.subject, 54),
  };
}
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
export function videoSource(input) {
  if (input === 'force' || input === 'speed') return input;
  const src = field(input, 1600);
  let u;
  try {
    u = new URL(src);
  } catch {
    throw new ClassroomError('video');
  }
  check(
    u.protocol === 'https:' && !u.username && !u.password && /\.(mp4|webm)$/i.test(u.pathname),
    'video',
  );
  return u.href;
}
function validateDate(day) {
  if (!day) return '';
  check(
    /^\d{4}-\d\d-\d\d$/.test(day) &&
      Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0, 10) === day,
    'date',
  );
  return day;
}
function summary(r, report = false) {
  const basic = {
    code: r.code,
    teacher: r.teacher,
    school: r.school || '',
    kind: r.kind || '',
    grade: r.grade,
    section: r.section || '',
    subject: r.subject,
    demo: r.demo,
  };
  if (report) {
    basic.size = Object.keys(r.members).length;
    basic.total = r.lessons.length;
    basic.waiting = r.lessons.reduce(
      (n, l) =>
        n +
        l.questions.filter((q) => !q.reply).length +
        Object.values(l.work).filter((w) => w.state === 'sent').length,
      0,
    );
  }
  return basic;
}
function view(me, room, rooms) {
  if (!room) return { me, room: null, rooms };
  const owner = room.owner === me.id && me.role === 'teacher';
  check(owner || (me.role === 'student' && Object.hasOwn(room.members, me.id)), 'access');
  const lessons = room.lessons.map((l) => {
    const { work, questions, ...info } = l;
    if (owner) return { ...info, work, questions };
    return { ...info, mine: work[me.id] || null, questions: questions.filter((q) => q.from === me.id) };
  });
  return {
    me,
    rooms,
    room: { ...summary(room), lessons, ...(owner ? { members: room.members } : {}) },
  };
}
// Call inside a database transaction. Never accept the acting identity from a request body.
export function classroom(
  repo,
  me,
  op,
  p = {},
  uid = () => crypto.randomUUID(),
  now = Date.now(),
  hasClip = false,
) {
  check(me, 'auth');
  const teacher = me.role === 'teacher';
  if (['publish', 'review', 'reply', 'editRoom', 'createRoom'].includes(op)) check(teacher, 'access');
  if (['join', 'submit', 'ask'].includes(op)) check(!teacher, 'access');
  const assigned = repo.list(me.id);
  const rooms = assigned.map((item) => summary(item, teacher));
  if (op === 'createRoom' || op === 'editRoom') {
    check(teacher, 'access');
    const fresh = op === 'createRoom';
    const old = fresh ? null : repo.get(cleanCode(p.code));
    if (!fresh) check(old && old.owner === me.id, 'access');
    check(!fresh || assigned.length < 40, 'limit');
    const details = classDetails(p);
    check(
      !assigned.some((item) => item.code !== old?.code && roomKey(item) === roomKey(details)),
      'duplicate',
    );
    const r = old || {
      code: repo.unique(),
      owner: me.id,
      teacher: me.name,
      demo: !!me.demo,
      members: me.demo && me.peer ? { [me.peer]: 'Omar Ali' } : {},
      lessons: [],
    };
    Object.assign(r, details);
    repo.put(r);
    return view(me, r, [summary(r, true), ...rooms.filter((i) => i.code !== r.code)]);
  }
  const target = p.code ? cleanCode(p.code) : rooms[0]?.code;
  if (!target && op === 'state') return view(me, null, rooms);
  if (!target) check(false, 'classFirst');
  if (op !== 'state' && op !== 'join' && rooms.length > 1) check(p.code, 'classFirst');
  const r = repo.get(target);
  check(r, 'code');
  if (op === 'join') {
    check(!teacher, 'access');
    check(!me.demo || r.demo, 'registered');
    if (!Object.hasOwn(r.members, me.id)) {
      check(Object.keys(r.members).length < 120 && rooms.length < 60, 'limit');
      r.members[me.id] = me.name;
      repo.put(r);
      rooms.unshift(summary(r));
    }
    return view(me, r, rooms);
  }
  check(teacher ? r.owner === me.id : Object.hasOwn(r.members, me.id), 'access');
  if (op === 'state') return view(me, r, rooms);
  const lesson = r.lessons.find((l) => l.id === p.lesson);
  if (op === 'publish') {
    check(teacher, 'access');
    check(r.lessons.length < 120, 'limit');
    const media = hasClip ? 'file' : videoSource(p.media);
    const fresh = {
      id: uid(),
      media,
      title: field(p.title, 88),
      body: field(p.body, 1200, false),
      task: field(p.task, 650),
      due: validateDate(p.due),
      published: now,
      work: {},
      questions: [],
    };
    r.lessons.unshift(fresh);
  } else {
    check(lesson, 'lesson');
    if (op === 'submit') {
      check(!teacher, 'access');
      const old = lesson.work[me.id];
      check(!old || old.state === 'revise', 'submitted');
      lesson.work[me.id] = {
        answer: field(p.answer, 1800),
        at: now,
        attempt: (old?.attempt || 0) + 1,
        state: 'sent',
        previous: old?.feedback || '',
      };
    } else if (op === 'review') {
      check(teacher, 'access');
      check(typeof p.student === 'string' && Object.hasOwn(lesson.work, p.student), 'missing');
      const w = lesson.work[p.student];
      check(w.state === 'sent' && w.attempt === p.attempt, 'stale');
      check(['revise', 'done'].includes(p.decision));
      w.feedback = field(p.feedback, 900);
      w.reviewed = now;
      w.state = p.decision;
    } else if (op === 'ask') {
      check(!teacher, 'access');
      const second = p.second;
      check(
        Number.isInteger(second) &&
          second >= 0 &&
          second <= (Object.hasOwn(units, lesson.media) ? 14 : 43200),
      );
      check(lesson.questions.filter((q) => q.from === me.id).length < 10, 'limit');
      lesson.questions.push({
        id: uid(),
        from: me.id,
        second,
        text: field(p.text, 500),
        at: now,
        reply: '',
      });
    } else if (op === 'reply') {
      check(teacher, 'access');
      const q = lesson.questions.find((q) => q.id === p.question);
      check(q && !q.reply, 'stale');
      q.reply = field(p.text, 900);
      q.replied = now;
    } else throw new ClassroomError('invalid');
  }
  repo.put(r);
  return view(
    me,
    r,
    rooms.map((item) => (item.code === r.code ? summary(r, teacher) : item)),
  );
}
