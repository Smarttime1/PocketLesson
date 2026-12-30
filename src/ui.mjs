import { frontDoor } from './entry.mjs';
import { fieldPanel } from './handoff.mjs';
import { campusUI } from './campus.mjs';
import { schoolUI } from './school-ui.mjs';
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
  settings:
    '<path d="M3 6h6m4 0h8M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="11" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  edit: '<path d="m3 17 13-13a3 3 0 0 1 4 4L7 21l-5 1zM14 6l4 4"/>',
  save: '<path d="M4 4h13l4 4v13H3V4zM7 4v6h9V4M7 21v-7h10v7"/>',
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
  const who = (n) => n;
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
  const groupInfo = (room) => bi(room.subject) + ' <span class="dot">·</span> ' + school.title(room);
  const teacherName = (room) => bi(room.teacher);
  const school = schoolUI(s, assets, { t, e, bi, btn, icon, inp, submit, qr, teacherName, who });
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
  const campus = campusUI(s, assets, { e, t, bi, btn, icon, qr, school, submit, date, tag });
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
    : s.cloud
      ? t('Shared test class · Use fictional accounts only', 'صف تجريبي مشترك · استخدم حسابات وهمية فقط')
    : s.privateSite
      ? t('Private classroom · ChatGPT', 'مساحة خاصة بحسابك على ChatGPT')
      : s.shared
        ? t('Shared classroom on this server', 'صف مشترك على هذا الخادم')
        : t(
            'Local edition · accounts are stored in this browser.',
            'نسخة محلية · الحسابات محفوظة بهذا المتصفح فقط.',
          );
  const door = frontDoor(s, assets, {t,btn,icon,bi,e});
  const head = () =>
    '<header><nav class="wrap top"><button type="button" class="brand" data-do="home"><img src="' +
    assets.logo +
    '" alt="PocketLesson"></button><div class="topactions">' +
    btn('lang', t('العربية', 'English'), 'lite', 'globe') +
    (me
      ? btn('logout', t('Sign out', 'خروج'), 'lite', 'logout')
      : btn('help', t('Guide', 'شلون أبدأ؟'), 'outline', 'book')) +
    '</div></nav></header>';
  function help() {
    return `<div class="explain"><h3>${t('Teacher', 'للمدرّس')}</h3><p>${t('Create an account with your school. Under Settings, create a class, print the class card and add a lesson with a task. Open a lesson to mark attendance and review work.', 'أنشئ حساب وحدد المدرسة ونوعها. من الإعدادات أضف صف، واطبع بطاقة الصف. أضف حصة وواجب، وافتح الحصة حتى تثبّت الحضور وتصحّح الحلول.')}</p>
    <h3>${t('Student', 'للطالب')}</h3><p>${t('Register a separate student account. Open the teacher’s link, enter the code or read a card photo. Ask at a video timestamp, turn in your work and check the reply.', 'سوّ حساب طالب منفصل. افتح رابط المدرّس أو اكتب رمز الصف أو ارفع صورة البطاقة. اسأل عند أي ثانية، سلّم الواجب وتابع الرد.')}</p>
    <div class="callout">${s.privateSite ? t('Only your ChatGPT account can open this site. To test both sides, sign out of PocketLesson and use a second username. Refresh the class after switching.', 'هالموقع خاص بحسابك على ChatGPT. لفحص الطرفين، سجّل خروج من PocketLesson، وافتح حساب ثاني باسم مستخدم مختلف. حدّث الصف حتى تشوف التغييرات.') : s.shared ? t('Use two browser profiles on this server.', 'استخدم متصفّحين منفصلين على نفس الخادم.') : t('Use two usernames in this same browser, signing out between them.', 'استعمل حسابين بنفس المتصفح، وسجّل خروج حتى تبدّل بينهم.')}</div></div>`;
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
    return (
      '<section class="profile"><div class="profileUser"><span class="avatar">' +
      icon(me.role) +
      '</span><div><strong>' +
      bi(who(me.name)) +
      '</strong><small>' +
      (teacher ? t('Teacher', 'مدرّس') : t('Student', 'طالب')) +
      (me.username ? ' · <bdi>@' + e(me.username) + '</bdi>' : '') +
      '</small></div></div><div class="actions">' +
      (teacher
        ? btn('settings', t('Settings', 'الإعدادات'), 'outline settingsButton', 'settings')
        : '') +
      btn('field',t('Field trial','التجربة الميدانية'),'outline','homework') +
      btn('tour',t('Interactive tour','العرض التفاعلي'),'lite','play') +
      btn('help', t('Guide', 'دليل الاستخدام'), 'lite', 'book') +
      btn('refresh', t('Refresh', 'تحديث'), 'lite refresh', 'refresh') +
      '</div></section>'
    );
  }
  function classHeader() {
    const choices =
      rooms?.length > 1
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
                e(
                  [
                    school.local(o.grade),
                    school.local(o.section),
                    school.local(o.subject),
                    school.local(o.school),
                    who(o.teacher),
                  ]
                    .filter(Boolean)
                    .join(' · '),
                ) +
                '</option>',
            )
            .join('') +
          '</select></label>'
        : '';
    const actions = teacher
      ? btn('new', t('New lesson', 'إضافة حصة'), 'lime', 'plus') +
        btn('createRoom', t('New class', 'إضافة صف'), 'glass', 'plus')
      : btn('join', t('Add a class', 'انضم لصف آخر'), 'glass', 'plus');
    return (
      '<section class="room"><div class="roomIntro"><div class="over">' +
      school.place(r) +
      '</div><h1>' +
      school.title(r) +
      '<span class="subjectLine">' +
      bi(r.subject) +
      ' · ' +
      teacherName(r) +
      '</span>' +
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
  const collections = [['work',t('Homework','الواجبات')], ['full',t('Full material','المادة الكاملة')], ['exam',t('Exam material','مادة الامتحان')]];
  const inCollection = (l,k) => (l.shelves || ['work','full']).includes(k);
  const topics = l => '<span class="shelfNames">' + collections.filter(([k])=>inCollection(l,k)).map(([,n]) =>n).join(' · ') + '</span>';
  function shelves(publishing, list=[]) {
    return '<fieldset class="shelves"><legend>'+ (publishing ? t('Where should this lesson appear?', 'وين تظهر الحصة؟') : t('Browse by collection', 'تصفح حسب القسم'))+'</legend><div>' +
      collections.map(([k,n]) => publishing ?
        `<label><input type="checkbox" name="shelf" value="${k}" ${k==='exam'?'':'checked'}> ${n}</label>` :
        `<button type="button" data-shelf="${k}" aria-pressed="false">${n} <b>${list.filter(l=>inCollection(l,k)).length}</b></button>`
      ).join('') + '</div><small>'+(publishing ? t('Choose one or more. Each lesson includes a practice task.','اختار قسما واحدا أو أكثر. كل حصة بيها تمرين.') : t('Select a collection again to clear it.','اضغط على نفس القسم حتى تعرض الكل.'))+'</small></fieldset>';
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
      '<button class="lessonRow paper" type="button" data-collections="' + (l.shelves || ['work','full']).join(' ') + '" data-do="lesson" data-id="' +
      l.id +
      '"><span class="cover">' +
      src +
      '<span class="play">' +
      icon('play') +
      '</span>' +
      (built ? '<time>0:14</time>' : '') +
      '</span><span class="summary"><span class="small">' +
      topics(l) + date(l.published) +
      (l.due ? ' · ' + t('Due ', 'التسليم ') + date(l.due) : '') +
      '</span><strong>' +
      bi(l.title) +
      '</strong><span class="taskline">' +
      bi(l.task) +
      '</span><span class="badges">' +
      (!teacher && l.attendance === 'absent'
        ? tag(
            l.mine?.state === 'done'
              ? t('Absence made up', 'تم تعويض الغياب')
              : t('Missed lesson', 'حصة غبت عنها'),
            'amber',
          )
        : '') +
      status +
      '</span></span></button>'
    );
  }
  const empty = (text, ico = 'book') => '<div class="empty">' + icon(ico) + '<p>' + text + '</p></div>';
  function teacherReport() {
    const total = r.lessons.length;
    if (!total) return '';
    const n = Object.keys(r.members).length;
    const pending = r.lessons.reduce((x, l) => x + counts(l).reviews, 0);
    const questions = r.lessons.reduce((x, l) => x + counts(l).questions, 0);
    const unsent = r.lessons.reduce(
      (x, l) => x + n - Object.values(l.work).filter((w) => w.state !== 'revise').length,
      0,
    );
    const stats = [
      [t('To review', 'للتصحيح'), pending, 'homework'],
      [t('Open questions', 'أسئلة تنتظر الرد'), questions, 'chat'],
      [t('Outstanding tasks', 'واجبات ناقصة'), unsent, 'clock'],
    ];
    return (
      '<div class="report paper">' +
      stats
        .map(([txt, num, i]) => '<div>' + icon(i) + '<b>' + num + '</b><span>' + txt + '</span></div>')
        .join('') +
      '</div>'
    );
  }
  function dashboard() {
    if (teacher && (!r || s.page === 'settings')) return school.settings();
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
      campus.toolsRow() +
      (teacher && !r.lessons.length
        ? `<section class="journey"><strong>${t('Your first lesson', 'أول حصة')}</strong><span>${t('You can start with the included physics clip. Invite a student with your class card to test an offline return.', 'ابدأ بفيديو الفيزياء المرفق. خلي طالب ينضم ببطاقة الصف حتى تجرب التسليم بدون نت.')}</span>${btn('new', t('Add a lesson', 'إضافة حصة'), 'main', 'plus')}</section>`
        : '') +
      (r.lessons.length
        ? shelves(false, list) + `<div class="search4">${icon('search' in drawings ? 'search' : 'book')}<input type="search" id="lookup4" placeholder="${t('Find a lesson or assignment', 'ابحث عن حصة أو واجب')}" aria-label="${t('Find a lesson or assignment', 'ابحث عن حصة أو واجب')}"></div>`
        : '') +
      campus.progress() +
      (teacher ? teacherReport() : r.lessons.length ? studentActions() : '') +
      '<p id="none4" hidden>' +
      t('No matching lessons', 'ماكو حصة مطابقة') +
      '</p><div class="sectionHead"><h2>' +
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
    const missing = Object.entries(r.members).filter(
      ([id]) => !l.work[id] || l.work[id].state === 'revise',
    );
    const followup = missing.length
      ? '<details class="miss"><summary>' +
        t('Awaiting work', 'بانتظار التسليم') +
        ' <b>' +
        missing.length +
        '</b></summary>' +
        missing
          .map(([id, n]) => '<div class="split">' + bi(who(n)) + badge(l.work[id]) + '</div>')
          .join('') +
        '</details>'
      : '';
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
      followup +
      (entries
        .map(
          ([id, w]) =>
            '<article class="answer"><div class="split"><strong>' +
            bi(who(r.members[id])) +
            '</strong>' +
            badge(w) +
            '</div><small>' +
            (w.source === 'handoff' ? t('Offline return · ', 'حل بدون نت · ') : '') +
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
                inp(
                  'score',
                  t(
                    'Mark out of 10 (optional, approved work only)',
                    'الدرجة من ١٠ (اختياري للحل المعتمد فقط)',
                  ),
                  'min="0" max="10" step="1" inputmode="numeric"',
                  '0 – 10',
                  'number',
                ) +
                '<label class="field">' +
                t('Decision', 'القرار') +
                '<select name="decision"><option value="done">' +
                t('Mark complete', 'اعتماد الحل') +
                '</option><option value="revise">' +
                t('Request a revision', 'طلب تعديل') +
                '</option></select></label>' +
                submit(t('Send review', 'إرسال التصحيح')) +
                '</form>'
              : '<div class="response">' +
                (Number.isInteger(w.score) ? '<bdi>' + w.score + ' / 10</bdi> · ' : '') +
                bi(w.feedback) +
                '</div>') +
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
      (Number.isInteger(w?.score) ? tag('<bdi>' + w.score + ' / 10</bdi>', 'ok') : '') +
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
      '</h1>' +
      topics(l) + campus.lessonTools(l) +
      (l.media==='force' ? '<section class="physics6"><div><strong>'+t('Physics lab · 3D','مختبر الفيزياء ثلاثي الأبعاد')+'</strong><p>'+t('What changes if both carts have the same mass?','شنو يتغير لو صارت كتلة العربتين متساوية؟')+'</p></div>'+btn('physics',t('Run the experiment','جرب العربتين'),'main','play')+'</section>':'') +
      (teacher
        ? `<section class="offlineBar">${icon('qr')}<div><b>${t('No internet at home?', 'الطالب ما عنده نت بالبيت؟')}</b><p>${t('Pack this lesson for one student, then collect their answer in person.', 'جهز نسخة للطالب واستلم الجواب من يرجع للصف.')}</p></div>${btn('handoff', t('Offline lesson', 'حصة بدون نت'), 'lime', 'book')}${btn('pilot', t('Trial results', 'قياس التجربة'), 'outline', 'homework')}</section>`
        : l.attendance === 'absent'
          ? '<div class="journey"><b>' +
            t('Catch up', 'عوض الحصة') +
            '</b><span>' +
            (!l.mine
              ? t(
                  'Watch or read the lesson. Then send your answer.',
                  'شوف الحصة أو اقرأ الشرح، بعدها سلم الحل.',
                )
              : l.mine.state === 'sent'
                ? t('Your teacher is reviewing your answer.', 'حلك بانتظار التصحيح.')
                : l.mine.state === 'revise'
                  ? t('Read the feedback and try again.', 'اقرأ الملاحظة وجرب مرة ثانية.')
                  : t('Your teacher approved your work.', 'مدرسك اعتمد الحل.')) +
            '</span></div>'
          : '') +
      '<div class="detail"><div><section class="paper player"><video controls playsinline preload="metadata" id="video" aria-label="' +
      t('Lesson recording', 'فيديو الحصة') +
      '" ' +
      (built ? 'poster="' + assets[l.media + 'Poster'] + '"' : '') +
      (l.media === 'file' && (!s.shared || s.privateSite || s.cloud)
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
    if (['handoff', 'incoming', 'pilot'].includes(s.modal)) {
      title =
        s.modal === 'handoff'
          ? t('Offline lesson', 'حصة بدون نت')
          : s.modal === 'pilot'
            ? t('Trial results', 'قياس التجربة')
            : t('Check this return', 'تأكد من الحل');
      body = fieldPanel(s, current, { t, e, btn, icon, submit });
    } else if (s.modal === 'physics') {
      title=t('Same force, different masses','نفس القوة وكتلتين مختلفتين');
      body='<div id="lab6"></div>';
    } else if (s.modal === 'help') {
      title = t('How to use PocketLesson', 'شلون تستخدم PocketLesson؟');
      body = help();
    } else if (s.modal === 'roster') {
      title = t('Student IDs', 'هويات الطلاب');
      body = campus.roster();
    } else if (s.modal === 'identity') {
      title = t('Student ID card', 'بطاقة هوية الطالب');
      body = campus.idPanel();
    } else if (s.modal === 'report') {
      title = t('Progress report', 'تقرير المتابعة');
      body = campus.report();
    } else if (s.modal === 'attendance') {
      title = t('Attendance', 'سجل الحضور');
      body = campus.attendance(current);
    } else if (s.modal === 'new') {
      title = t('Publish a lesson', 'نشر حصة جديدة');
      body =
        '<div class="target">' +
        icon('book') +
        '<div><b>' +
        groupInfo(r) +
        '</b><small>' +
        school.place(r) +
        '</small></div></div><form data-form="publish">' + shelves(true) +
        btn(
          'example',
          t('Fill with a sample assignment', 'استخدم مثال جاهز للحصة'),
          'outline',
          'book',
        ) +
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
        '</option>' +
        (s.cloud && !s.uploads ? '' : '<option value="file">' +
        t('Upload a video · 12 MB', 'رفع فيديو · ١٢ ميغابايت') + '</option>') +
        '<option value="url">' +
        t('Direct video link', 'رابط فيديو مباشر') +
        '</option></select></label>' +
        (s.cloud && !s.uploads ? '<small>' + t('Includes two offline clips. An external link needs internet.', 'الفيديوهين المرفقين يشتغلون بدون نت بملف الحصة. الروابط الخارجية تحتاج إنترنت.') + '</small>' : '') +
        '<div id="clipbox" hidden><label class="field">' +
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
    } else if (s.modal === 'editRoom' || s.modal === 'createRoom') {
      const editing = s.modal === 'editRoom';
      title = editing ? t('Edit class', 'تعديل الصف') : t('New class', 'إضافة صف جديد');
      body = school.editor(editing);
    } else if (s.modal === 'share') {
      title = t('Your class card', 'بطاقة صفّك');
      body = school.pass(s.selected || r);
    } else if (s.modal === 'join') {
      title = t('Join a classroom', 'الانضمام لصف');
      body = joinForm();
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
    printBody: campus.printBody,
    reportData: campus.reportData,
    screen: () =>
      ((!me && s.page === 'welcome') ? '' : head()) +
      (me
        ? '<main class="wrap">' + bar() + (s.page==='field'?door.trial():current ? detail(current) : dashboard()) + '</main>'
        : s.page==='welcome'?door.overview():s.page==='field'?'<main class="wrap">'+door.trial()+'</main>':school.auth()) +
      '<footer class="wrap"><span>' +
      env +
      '</span>' +
      (s.shared
        ? '<button type="button" class="dbState" id="dbstatus" data-do="' +
          (me ? 'refresh' : 'retry') +
          '">' +
          (s.ready
            ? icon('check') +
              t('Connected to ', 'متصل بقاعدة البيانات · ') +
              (s.privateSite || s.cloud ? 'D1' : 'SQLite')
            : t('Checking connection…', 'جاري فحص الاتصال…')) +
          '</button>'
        : '<span>' + t('Local storage', 'تخزين محلي') + '</span>') +
      '</footer>',
  };
}
