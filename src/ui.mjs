import { units } from './core.mjs';

export const safe = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
export const stamp = (n) =>
  [Math.floor(n / 60), Math.floor(n % 60)].map((n) => String(n).padStart(2, '0')).join(':');
export function inviteCode(raw) {
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s)) {
    try {
      return new URL(s).searchParams.get('join') || '';
    } catch {
      return '';
    }
  }
  return s
    .replace(/^pocketlesson:/i, '')
    .replace(/[\s-]/g, '')
    .toUpperCase();
}
export function inviteTarget(href, code) {
  const url = new URL(href);
  if (!['http:', 'https:'].includes(url.protocol)) return 'PocketLesson:' + code;
  return url.origin + url.pathname + '?join=' + encodeURIComponent(code);
}
export function qrImage(text, codec) {
  const qr = codec(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let path = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
  return (
    '<svg aria-label="QR" role="img" class="qr" viewBox="0 0 ' +
    (n + 8) +
    ' ' +
    (n + 8) +
    '" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="' +
    path +
    '" fill="black"/></svg>'
  );
}
const drawings = {
  student: '<path d="m2 9 10-5 10 5-10 5zM6 11v5q6 5 12 0v-5M21 10v7"/>',
  teacher:
    '<rect x="3" y="3" width="18" height="13" rx="2"/><path d="m8 21 4-5 4 5m-8-10 4-3 2 2 3-3"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm11 0h3v3h4v4h-3m-4-1v1m7-7v.5M6.5 6.5h.1m10.9 0h.1m-11 11h.1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>',
  group: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-9 14-9 14 0m-1-17q7 3 2 7m0 4q5 1 5 6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  book: '<path d="M12 6Q8 3 2 4v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14"/>',
  homework: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM8 13l3 3 5-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  chat: '<path d="M5 4h14q2 0 2 2v10q0 2-2 2h-9l-6 4V6q0-2 1-2zM8 9h9m-9 4h5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V3H4Q3 3 3 5v11h2"/>',
  print: '<path d="M6 8V3h12v5M6 18H2V9h20v9h-4M6 14h12v7H6zm11-2h1"/>',
  refresh: '<path d="M20 5v6h-6m6-1a8.3 8.3 0 1 0 0 5"/>',
  logout: '<path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  spark: '<path d="m10 3 2 6 6 2-6 2-2 7-2-7-6-2 6-2zM19 3v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5"/>',
  code: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h5"/>',
};
export const icon = (k) =>
  '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24">' + drawings[k] + '</svg>';
export function screens(s, assets, qr) {
  const ar = s.lang === 'ar',
    t = (en, arab) => (ar ? arab : en);
  const e = safe,
    bi = (v) => '<bdi dir="auto">' + e(Array.isArray(v) ? v[ar ? 1 : 0] : v) + '</bdi>';
  const { room: r, rooms, me } = s,
    teacher = me?.role === 'teacher';
  const who = (n) =>
    s.room?.demo && n === 'Mariam Hassan'
      ? t(n, 'مريم حسن')
      : s.room?.demo && n === 'Omar Ali'
        ? t(n, 'عمر علي')
        : n;
  const btn = (action, body, style = 'ghost', i = '', attr = '') =>
    '<button type="button" class="btn ' +
    style +
    '" data-do="' +
    action +
    '" ' +
    attr +
    '>' +
    (i ? icon(i) : '') +
    body +
    '</button>';
  const submit = (text, i = 'check') =>
    '<button class="btn main" type="submit">' + icon(i) + text + '</button>';
  const tag = (str, cl = '') => '<span class="tag ' + cl + '">' + str + '</span>';
  const inp = (name, label, opts = '', ph = '', type = 'text') =>
    '<label class="field">' +
    label +
    '<input type="' +
    type +
    '" dir="auto" name="' +
    name +
    '" ' +
    opts +
    ' placeholder="' +
    e(ph) +
    '"></label>';
  const area = (name, label, max, ph = '', val = '', req = true) =>
    '<label class="field">' +
    label +
    '<textarea name="' +
    name +
    '" rows="3" maxlength="' +
    max +
    '" dir="auto" placeholder="' +
    e(ph) +
    '" ' +
    (req ? 'required' : '') +
    '>' +
    e(val) +
    '</textarea></label>';
  const groupInfo = (room) => bi(room.subject) + ' <span class="dot">·</span> ' + bi(room.grade);
  const teacherName = (room) => bi(room.demo ? t('Ms. Mariam Hassan', 'أ. مريم حسن') : room.teacher);
  const date = (x) =>
    new Intl.DateTimeFormat(ar ? 'ar-IQ' : 'en-GB', { day: 'numeric', month: 'short' }).format(
      new Date(typeof x === 'string' ? x + 'T12:00:00' : x),
    );
  const badge = (w) =>
    w
      ? {
          done: tag(t('Reviewed', 'تم التصحيح'), 'ok'),
          revise: tag(t('Try again', 'يحتاج تعديل'), 'amber'),
          sent: tag(t('Submitted', 'تم التسليم'), 'blue'),
        }[w.state]
      : tag(t('To do', 'مطلوب'), 'amber');
  const buttonMode = (role) =>
    btn(
      'demo-' + role,
      role === 'teacher' ? t('Try as teacher', 'جرّب كمدرّس') : t('Try as student', 'جرّب كطالب'),
      role === 'student' ? 'main' : 'outline',
      role,
    );
  const guide = () => {
    const steps = [
      t(
        'Try as teacher. Publish a new lesson with an included clip and one assignment.',
        'جرّب كمدرّس. انشر حصة جديدة بفيديو مرفق وسؤال واجب.',
      ),
      t(
        'Open All lessons and check the class card. Its code stays the same.',
        'افتح كل الحصص وشوف بطاقة الصف. رمزها يبقى نفسه.',
      ),
      t(
        'Switch to student. Open the lesson, pause at a tricky moment and send a question. Submit an answer.',
        'بدّل للطالب. افتح الحصة، وقّف الفيديو عند نقطة صعبة، أرسل سؤالك وسلّم الحل.',
      ),
      t(
        'Switch back. Select the timestamp, reply and review the work. Return as student to see the feedback.',
        'ارجع للمدرّس. اضغط على وقت السؤال، جاوب وصحّح الواجب. بدّل للطالب حتى تشوف الملاحظة.',
      ),
    ];
    return (
      '<details class="guide"><summary>' +
      icon('spark') +
      t('How to try both roles', 'شلون أجرّب الدورين؟') +
      '</summary><ol>' +
      steps.map((text) => '<li>' + text + '</li>').join('') +
      '</ol></details>'
    );
  };
  const joinForm = () =>
    '<form class="join" data-form="join"><label class="field">' +
    t('Join with a class code', 'انضم برمز الصف') +
    '<input name="join" id="join" dir="ltr" value="' +
    e(s.pending || '') +
    '" placeholder="PL8K4M72" autocomplete="off" maxlength="1600" required></label>' +
    submit(t('Join', 'انضم'), 'code') +
    '<label class="btn outline file">' +
    icon('qr') +
    t('Read QR image', 'اختار صورة QR') +
    '<input type="file" id="readQR" accept="image/*"></label></form>';
  const env = s.volatile
    ? t('Temporary preview • Keep this tab open.', 'معاينة مؤقتة · خلّي هالصفحة مفتوحة.')
    : s.shared
      ? t('Shared classroom on this server', 'صف مشترك على هذا الخادم')
      : t(
          'Local preview • Use both roles in this browser.',
          'معاينة محلية · جرّب الدورين بنفس المتصفّح.',
        );
  const head = () =>
    '<header><nav class="wrap top"><button type="button" class="brand" data-do="home"><img src="' +
    assets.logo +
    '" alt="PocketLesson"></button><div class="topactions">' +
    btn('lang', t('العربية', 'English'), 'lite', 'globe') +
    (me
      ? btn('logout', t('Sign out', 'خروج'), 'lite', 'logout')
      : btn('login', t('Sign in', 'دخول'), 'outline', 'user')) +
    '</div></nav></header>';
  const art = () =>
    '<div class="visual" aria-hidden="true"><div class="orbit"></div><div class="spark">' +
    icon('spark') +
    '</div><div class="mockPhone"><div class="notch"></div><img class="miniLogo" src="' +
    assets.logo +
    '" alt=""><div class="miniHead"><strong>' +
    t('Ms. Mariam Hassan', 'أ. مريم حسن') +
    '</strong><span>' +
    t('Physics · Grade 11', 'الفيزياء · الخامس العلمي') +
    '</span></div><div class="miniBody"><div class="miniMedia"><img src="' +
    assets.forcePoster +
    '" alt=""><span>' +
    icon('play') +
    '</span></div><strong>' +
    bi(units.force.title) +
    '</strong><small>' +
    icon('clock') +
    t('14 seconds', '١٤ ثانية') +
    '</small><div class="miniTask">' +
    icon('homework') +
    t('Homework', 'الواجب') +
    '</div></div></div><div class="mockPass"><img src="' +
    assets.logo +
    '" alt=""><strong>' +
    t('Physics', 'الفيزياء') +
    '</strong>' +
    qr('PL8K4M72', true) +
    '<small>PocketLesson</small></div></div>';
  function start() {
    const invite = s.pending
      ? '<div class="callout">' +
        icon('qr') +
        t(
          'Class invitation. Sign in or create a student account to join.',
          'دعوة الصف جاهزة. سجّل دخولك كطالب أو أنشئ حساب طالب حتى تنضم.',
        ) +
        ' <bdi>' +
        e(s.pending) +
        '</bdi></div>'
      : '';
    return (
      '<main class="wrap entry">' +
      invite +
      '<section class="hero"><div class="intro"><div class="eyebrow">' +
      icon('book') +
      t('A classroom in your pocket', 'صفّك بجيبك') +
      '</div><h1>' +
      t('Missed class?<br><span>Catch up here.</span>', 'غبت عن الحصة؟<br><span>درسك ينتظرك.</span>') +
      '</h1><p>' +
      t(
        'One teacher card keeps every lesson and assignment together. Replay a class, ask at the exact second you got stuck and send your work back.',
        'بطاقة وحدة تجمع حصص المدرّس وواجباته. شوف الدرس، اسأل بالثانية اللي ما فهمتها وسلّم حلّك.',
      ) +
      '</p><div class="actions demoActions">' +
      buttonMode('student') +
      buttonMode('teacher') +
      '</div><div class="accountLine">' +
      t('No sign-up needed for the demo.', 'التجربة ما تحتاج حساب.') +
      ' ' +
      btn('register', t('Create an account', 'إنشاء حساب'), 'link') +
      '</div>' +
      guide() +
      '</div>' +
      art() +
      '</section><section class="paper entryJoin">' +
      joinForm() +
      '</section></main>'
    );
  }
  const studentPending = (l) => !l.mine || l.mine.state === 'revise';
  function counts(l) {
    const work = Object.values(l.work || {});
    return {
      reviews: work.filter((w) => w.state === 'sent').length,
      questions: l.questions.filter((q) => !q.reply).length,
      work: work.length,
    };
  }
  function bar() {
    const action = teacher ? 'student' : 'teacher';
    return (
      '<section class="profile"><div class="profileUser"><span class="avatar">' +
      icon(me.role) +
      '</span><div><strong>' +
      bi(who(me.name)) +
      '</strong><small>' +
      (teacher ? t('Teacher', 'مدرّس') : t('Student', 'طالب')) +
      (me.demo ? t(' · Demo', ' · تجريبي') : '') +
      '</small></div></div><div class="actions">' +
      (me.demo
        ? btn(
            'demo-' + action,
            teacher ? t('Switch to student', 'جرّب كطالب') : t('Switch to teacher', 'جرّب كمدرّس'),
            'outline',
            action,
          )
        : '') +
      btn('refresh', t('Refresh', 'تحديث'), 'lite refresh', 'refresh') +
      '</div></section>'
    );
  }
  function classHeader() {
    const choices =
      !teacher && rooms?.length > 1
        ? '<label class="roomList">' +
          t('Class', 'الصف') +
          '<select id="roomselect">' +
          rooms
            .map(
              (o) =>
                '<option value="' +
                o.code +
                '" ' +
                (r.code === o.code ? 'selected' : '') +
                '>' +
                e(who(o.teacher)) +
                ' · ' +
                o.code +
                '</option>',
            )
            .join('') +
          '</select></label>'
        : '';
    const actions = teacher
      ? btn('new', t('New lesson', 'إضافة حصة'), 'lime', 'plus') +
        btn('share', t('Class card', 'بطاقة الصف'), 'glass', 'qr')
      : btn('join', t('Add a class', 'انضم لصف آخر'), 'glass', 'plus');
    return (
      '<section class="room"><div class="roomIntro"><div class="over">' +
      groupInfo(r) +
      '</div><h1>' +
      teacherName(r) +
      '</h1><div class="roomFacts"><bdi>' +
      icon('qr') +
      r.code +
      '</bdi>' +
      (teacher
        ? '<span>' +
          icon('group') +
          t('Students', 'الطلاب') +
          ' ' +
          Object.keys(r.members).length +
          '</span>'
        : '') +
      '</div></div><div class="roomControls">' +
      choices +
      '<div class="actions">' +
      actions +
      '</div></div></section>'
    );
  }
  function studentActions() {
    const todo = r.lessons.filter(studentPending);
    const completed = r.lessons.length - todo.length;
    return (
      '<div class="catchup paper"><div><strong>' +
      t('Catch-up list', 'اللي فاتني') +
      '</strong><p>' +
      (todo.length
        ? t('Still to submit', 'باقي للتسليم') +
          ' <bdi>' +
          todo.length +
          ' / ' +
          r.lessons.length +
          '</bdi>'
        : t('No missing assignments', 'ما عندك واجبات ناقصة')) +
      '</p></div><progress aria-label="' +
      t('Submitted', 'تم التسليم') +
      '" value="' +
      completed +
      '" max="' +
      Math.max(1, r.lessons.length) +
      '"></progress>' +
      btn(
        'filter',
        s.filter ? t('Show all', 'عرض الكل') : t('Show missing', 'عرض الناقص'),
        'outline',
        'homework',
      ) +
      '</div>'
    );
  }
  function row(l) {
    const c = counts(l),
      built = Object.hasOwn(units, l.media);
    const src = built ? '<img src="' + assets[l.media + 'Poster'] + '" alt="">' : icon('book');
    const status = teacher
      ? tag(t('Submissions', 'التسليمات') + ' ' + c.work, 'ok') +
        (c.reviews ? tag(t('To review', 'للتصحيح') + ' ' + c.reviews, 'amber') : '') +
        (c.questions ? tag(t('Questions', 'أسئلة') + ' ' + c.questions, 'blue') : '')
      : badge(l.mine) +
        (l.questions.some((q) => q.reply) ? tag(t('Teacher replied', 'ردّ المدرّس'), 'blue') : '');
    return (
      '<button class="lessonRow paper" type="button" data-do="lesson" data-id="' +
      l.id +
      '"><span class="cover">' +
      src +
      '<span class="play">' +
      icon('play') +
      '</span>' +
      (built ? '<time>0:14</time>' : '') +
      '</span><span class="summary"><span class="small">' +
      date(l.published) +
      (l.due ? ' · ' + t('Due ', 'التسليم ') + date(l.due) : '') +
      '</span><strong>' +
      bi(l.title) +
      '</strong><span class="taskline">' +
      bi(l.task) +
      '</span><span class="badges">' +
      status +
      '</span></span></button>'
    );
  }
  const empty = (text, ico = 'book') => '<div class="empty">' + icon(ico) + '<p>' + text + '</p></div>';
  function dashboard() {
    if (!r)
      return (
        '<section class="paper enrollment"><h1>' +
        t('Find your classroom', 'افتح صفّك') +
        '</h1>' +
        joinForm() +
        '<p>' +
        t(
          'Ask your teacher for the code on the printed card.',
          'خذ رمز الصف من البطاقة اللي وزّعها المدرّس.',
        ) +
        '</p></section>'
      );
    let list = r.lessons.filter(
      (l) => !s.filter || (teacher ? counts(l).reviews + counts(l).questions > 0 : studentPending(l)),
    );
    const num = r.lessons.reduce((n, l) => n + counts(l).reviews + counts(l).questions, 0);
    const tools = teacher
      ? btn(
          'filter',
          s.filter
            ? t('All lessons', 'كل الحصص')
            : t('Needs a reply', 'بانتظار الرد') + ' (' + num + ')',
          'outline',
          'chat',
        )
      : '';
    const fallback = s.filter
      ? t('You’re caught up.', 'كلشي مكتمل حالياً.')
      : teacher
        ? t('Publish your first lesson with a video and a task.', 'انشر أول حصة ويا فيديو وواجب.')
        : t('Your teacher hasn’t published a lesson yet.', 'المدرّس بعده ما نشر حصة.');
    return (
      classHeader() +
      (teacher ? '' : studentActions()) +
      '<div class="sectionHead"><h2>' +
      (s.filter ? t('Needs attention', 'يحتاج متابعة') : t('Lessons', 'الحصص')) +
      ' <small>' +
      list.length +
      '</small></h2>' +
      tools +
      '</div><div class="lessons">' +
      (list.map(row).join('') || empty(fallback)) +
      '</div>'
    );
  }
  function review(l) {
    const entries = Object.entries(l.work).sort(([, a], [, b]) => b.at - a.at);
    return (
      '<section class="paper pane"><h2>' +
      icon('homework') +
      t('Submissions', 'تسليمات الطلاب') +
      ' <small>' +
      entries.length +
      ' / ' +
      Object.keys(r.members).length +
      '</small></h2><p class="prompt">' +
      bi(l.task) +
      '</p>' +
      (entries
        .map(
          ([id, w]) =>
            '<article class="answer"><div class="split"><strong>' +
            bi(who(r.members[id])) +
            '</strong>' +
            badge(w) +
            '</div><small>' +
            t('Attempt ', 'المحاولة ') +
            w.attempt +
            '</small><p class="long">' +
            bi(w.answer) +
            '</p>' +
            (w.state === 'sent'
              ? '<form data-form="review" data-student="' +
                id +
                '" data-attempt="' +
                w.attempt +
                '">' +
                area('feedback', t('Your feedback', 'ملاحظتك'), 900) +
                '<label class="field">' +
                t('Decision', 'القرار') +
                '<select name="decision"><option value="done">' +
                t('Mark complete', 'اعتماد الحل') +
                '</option><option value="revise">' +
                t('Request a revision', 'طلب تعديل') +
                '</option></select></label>' +
                submit(t('Send review', 'إرسال التصحيح')) +
                '</form>'
              : '<div class="response">' + bi(w.feedback) + '</div>') +
            '</article>',
        )
        .join('') ||
        empty(t('Student answers appear here.', 'هنا راح توصل حلول الطلاب.'), 'homework')) +
      '</section>'
    );
  }
  function homework(l) {
    const w = l.mine;
    return (
      '<section class="paper pane"><div class="split"><h2>' +
      icon('homework') +
      t('Homework', 'واجب الحصة') +
      '</h2>' +
      badge(w) +
      '</div>' +
      (l.due ? '<p class="small">' + t('Due ', 'موعد التسليم ') + date(l.due) + '</p>' : '') +
      '<p class="prompt">' +
      bi(l.task) +
      '</p>' +
      (w
        ? '<strong>' +
          t('Your answer', 'حلّك') +
          ' · ' +
          w.attempt +
          '</strong><p class="long">' +
          bi(w.answer) +
          '</p>' +
          (w.feedback || w.previous
            ? '<div class="response"><strong>' +
              (w.feedback
                ? t('Teacher feedback', 'ملاحظة المدرّس')
                : t('Previous feedback', 'الملاحظة السابقة')) +
              '</strong><p>' +
              bi(w.feedback || w.previous) +
              '</p></div>'
            : '')
        : '') +
      (studentPending(l)
        ? '<form data-form="submit">' +
          area(
            'answer',
            w ? t('Revise your answer', 'عدّل حلّك') : t('Your answer', 'اكتب حلّك'),
            1800,
            t('Explain your steps…', 'وضّح خطواتك…'),
            w?.answer || '',
          ) +
          submit(w ? t('Resubmit', 'إعادة التسليم') : t('Submit homework', 'تسليم الواجب')) +
          '</form>'
        : '') +
      '</section>'
    );
  }
  function discussions(l) {
    const qs = l.questions.slice().sort((a, b) => a.second - b.second);
    const pin = teacher
      ? ''
      : '<p class="soft">' +
        t(
          'Pause at the confusing part and attach your question to that second.',
          'وقّف الفيديو بالمكان اللي ما فهمته واربط سؤالك بنفس الثانية.',
        ) +
        '</p>' +
        btn('pin', t('Ask at this moment', 'اسأل بهاللحظة'), 'outline', 'clock') +
        '<form data-form="ask" id="ask" hidden><div class="time" id="time"></div>' +
        area('text', t('What would you like explained?', 'شنو تحب يوضّح لك المدرّس؟'), 500) +
        submit(t('Send question', 'إرسال السؤال'), 'chat') +
        '</form>';
    const items = qs
      .map(
        (q) =>
          '<article class="answer"><div class="split"><strong>' +
          bi(teacher ? who(r.members[q.from]) : t('You', 'سؤالك')) +
          '</strong>' +
          btn(
            'jump',
            '<bdi>' + stamp(q.second) + '</bdi>',
            'timebtn',
            'play',
            'data-sec="' + q.second + '"',
          ) +
          '</div><p class="long">' +
          bi(q.text) +
          '</p>' +
          (q.reply
            ? '<div class="response"><strong>' +
              t('Teacher reply', 'ردّ المدرّس') +
              '</strong><p>' +
              bi(q.reply) +
              '</p></div>'
            : teacher
              ? '<form data-form="reply" data-question="' +
                q.id +
                '">' +
                area('text', t('Your reply', 'ردّك'), 900) +
                submit(t('Send reply', 'إرسال الرد'), 'chat') +
                '</form>'
              : tag(t('Awaiting reply', 'ينتظر الرد'), 'amber')) +
          '</article>',
      )
      .join('');
    return (
      '<section class="paper pane questions"><h2>' +
      icon('chat') +
      t('Video questions', 'أسئلة الفيديو') +
      ' <small>' +
      qs.length +
      '</small></h2>' +
      pin +
      (items ||
        (teacher
          ? empty(
              t(
                'Click a question time to revisit that moment.',
                'الأسئلة تظهر هنا. اضغط على الوقت حتى تشوف المقطع.',
              ),
              'clock',
            )
          : '')) +
      '</section>'
    );
  }
  function detail(l) {
    const built = Object.hasOwn(units, l.media);
    return (
      '<div class="crumb">' +
      btn('home', t('All lessons', 'كل الحصص'), 'link', 'book') +
      '<span>/</span>' +
      groupInfo(r) +
      '</div><h1 class="lessonTitle">' +
      bi(l.title) +
      '</h1><div class="detail"><div><section class="paper player"><video controls playsinline preload="metadata" id="video" aria-label="' +
      t('Lesson recording', 'فيديو الحصة') +
      '" ' +
      (built ? 'poster="' + assets[l.media + 'Poster'] + '"' : '') +
      (l.media === 'file' && !s.shared
        ? ''
        : ' src="' +
          (built ? assets[l.media] : l.media === 'file' ? '/media/' + l.id : e(l.media)) +
          '"') +
      '></video><p class="error" id="mediaerr" hidden>' +
      t(
        'This video is unavailable. You can still read the notes and submit homework.',
        'تعذّر تشغيل الفيديو. تگدر تقرأ الشرح وتسلّم الواجب.',
      ) +
      '</p>' +
      (l.body
        ? '<div class="notes"><strong>' +
          t('Lesson notes', 'شرح الحصة') +
          '</strong><p>' +
          bi(l.body) +
          '</p></div>'
        : '') +
      '</section>' +
      discussions(l) +
      '</div><div>' +
      (teacher ? review(l) : homework(l)) +
      '</div></div>'
    );
  }
  function modal() {
    let body = '',
      title = '';
    if (s.modal === 'new') {
      title = t('Publish a lesson', 'نشر حصة جديدة');
      body =
        '<form data-form="publish">' +
        inp(
          'title',
          t('Lesson title', 'عنوان الحصة'),
          'required maxlength="88"',
          t('e.g. Balanced forces', 'مثلاً، القوى المتزنة'),
        ) +
        '<label class="field">' +
        t('Recording', 'فيديو الحصة') +
        '<select name="media" id="source"><option value="force">' +
        t('Force and mass · included', 'القوة والكتلة · مرفق') +
        '</option><option value="speed">' +
        t('Average speed · included', 'السرعة المتوسطة · مرفق') +
        '</option><option value="file">' +
        t('Upload a video · 12 MB', 'رفع فيديو · ١٢ ميغابايت') +
        '</option><option value="url">' +
        t('Direct video link', 'رابط فيديو مباشر') +
        '</option></select></label><div id="clipbox" hidden><label class="field">' +
        t('A short clip you own', 'فيديو قصير من تصويرك') +
        '<input name="recording" type="file" accept="video/mp4,video/webm,.mp4,.webm"></label><small>MP4 / WebM · 12 MiB</small></div><div id="urlbox" hidden>' +
        inp(
          'url',
          t('Public HTTPS video URL', 'رابط فيديو عام وآمن'),
          'maxlength="1600"',
          'https://…/lesson.mp4',
          'url',
        ) +
        '<small>MP4 / WebM</small></div>' +
        area('body', t('Notes (optional)', 'شرح مختصر (اختياري)'), 1200, '', '', false) +
        area(
          'task',
          t('Assignment', 'سؤال الواجب'),
          650,
          t('What should students solve?', 'شنو المطلوب من الطالب؟'),
        ) +
        inp('due', t('Due date (optional)', 'موعد التسليم (اختياري)'), '', '', 'date') +
        submit(t('Publish now', 'نشر الحصة'), 'plus') +
        '</form>';
    } else if (s.modal === 'share') {
      title = t('Your class card', 'بطاقة صفّك');
      body =
        '<div class="pass"><img class="passLogo" src="' +
        assets.logo +
        '" alt="PocketLesson"><h3>' +
        teacherName(r) +
        '</h3><div>' +
        groupInfo(r) +
        '</div>' +
        qr(r.code, false) +
        '<bdi class="classCode">' +
        r.code +
        '</bdi><p>' +
        (s.shared
          ? t('One card for every lesson', 'بطاقة وحدة لكل الحصص')
          : t('Local demo · same browser', 'تجربة محلية · نفس المتصفّح')) +
        '</p></div><p class="soft">' +
        (s.shared
          ? t(
              'The code grants membership. Share it only with your class. For another device, use a reachable server address, not localhost.',
              'الرمز يسمح بالانضمام. وزّعه بس على طلابك. حتى يشتغل على جهاز ثاني، افتح الخادم من عنوان الشبكة بدل localhost.',
            )
          : t(
              'This local card carries the class code. Reopen this preview in the same browser to use it.',
              'بطاقة المعاينة تحمل رمز الصف. استعملها بنفس المتصفّح لأن البيانات محلية.',
            )) +
        '</p><div class="actions">' +
        btn(
          'copy',
          s.shared ? t('Copy link', 'نسخ الرابط') : t('Copy code', 'نسخ الرمز'),
          'outline',
          'copy',
        ) +
        btn('print', t('Print', 'طباعة'), 'main', 'print') +
        btn('download', t('Save QR', 'حفظ QR'), 'outline', 'qr') +
        '</div><input id="copyval" dir="ltr" readonly hidden>';
    } else if (s.modal === 'join') {
      title = t('Join a classroom', 'الانضمام لصف');
      body = joinForm();
    } else if (s.modal === 'login' || s.modal === 'register') {
      const reg = s.modal === 'register';
      title = reg ? t('Create an account', 'إنشاء حساب') : t('Sign in', 'تسجيل الدخول');
      body =
        (s.pending
          ? '<p class="callout">' +
            t('Join after sign-in', 'رمز الصف بعد الدخول') +
            ' <bdi>' +
            e(s.pending) +
            '</bdi></p>'
          : '') +
        '<p class="soft">' +
        (s.shared
          ? t(
              'Use a nickname and a new test password.',
              'استخدم اسماً مستعاراً وكلمة مرور خاصة بالتجربة.',
            )
          : t(
              'Test profiles stay on this device. Use fictional details and a throwaway password.',
              'حسابات التجربة تبقى على جهازك. استخدم بيانات وهمية وكلمة مرور مؤقتة.',
            )) +
        '</p><form data-form="' +
        s.modal +
        '">' +
        (reg
          ? '<label class="field">' +
            t('I am a', 'نوع الحساب') +
            '<select id="role" name="role"><option value="student">' +
            t('Student', 'طالب') +
            '</option><option value="teacher">' +
            t('Teacher', 'مدرّس') +
            '</option></select></label>' +
            inp('name', t('Display name', 'الاسم الظاهر'), 'required maxlength="48"') +
            '<div id="teacherFields" hidden>' +
            inp('subject', t('Subject', 'المادة'), 'maxlength="54"') +
            inp('grade', t('Class', 'الصف والشعبة'), 'maxlength="42"') +
            '</div>'
          : '') +
        inp(
          'username',
          t('Username · English letters, numbers, . _ -', 'اسم المستخدم بالإنكليزي أو أرقام أو . _ -'),
          'autocomplete="username" required minlength="3" maxlength="32"',
          'student01',
        ) +
        inp(
          'password',
          t('Password · 8+ characters', 'كلمة المرور · ٨ أحرف فأكثر'),
          'required minlength="8" maxlength="128" autocomplete="' +
            (reg ? 'new-password' : 'current-password') +
            '"',
          '',
          'password',
        ) +
        submit(title) +
        '</form>' +
        btn(
          reg ? 'login' : 'register',
          reg
            ? t('Have an account? Sign in', 'عندك حساب؟ سجّل دخولك')
            : t('Create an account', 'إنشاء حساب'),
          'link',
        );
    }
    return (
      '<div class="modalTitle"><h2>' +
      title +
      '</h2>' +
      btn('close', '<span class="sr">' + t('Close', 'إغلاق') + '</span>', 'lite', 'close') +
      '</div>' +
      body
    );
  }
  const current = r?.lessons.find((l) => l.id === s.lesson);
  return {
    modal,
    screen: () =>
      head() +
      (me
        ? '<main class="wrap">' +
          bar() +
          (me.demo && !current ? '<div class="dashGuide">' + guide() + '</div>' : '') +
          (current ? detail(current) : dashboard()) +
          '</main>'
        : start()) +
      '<footer class="wrap"><span>' +
      env +
      '</span><span>' +
      t('Use sample data only.', 'استخدم بيانات تجريبية فقط.') +
      '</span></footer>',
  };
}
