import { classroom, units } from './core.mjs';
import { pilotSummary, encodeReturn, readReturn, makeSheet } from './handoff.mjs';
import { followUp } from './campus.mjs';
import { safe, icon, qrImage, stamp } from './ui.mjs';
import { cartLab } from './lab.mjs';

// Each frame rebuilds an isolated example from the visitor's choices. No test
// operation goes through the account API or uses a real class invitation.
export function storyModel(lang) {
  const ar = lang === 'ar',
    pick = (a, b) => (ar ? b : a);
  return {
    school: pick('Al-Nahr School', 'مدرسة النهر'),
    grade: pick('Grade 11', 'الخامس العلمي'),
    section: pick('A', 'أ'),
    kind: 'public',
    subject: pick('Physics', 'الفيزياء'),
    name: pick('Noor', 'نور'),
    teacher: pick('Mr Saad', 'أستاذ سعد'),
    code: 'H8KM2T7Q',
    title: units.force.title[+ar],
    task: units.force.task[+ar],
    body: units.force.body[+ar],
    shelves: ['work', 'full', 'exam'],
    at: 9,
    elapsed: null,
    measure: true,
    helped: false,
    gradeWork: 'done',
    answer: pick(
      '4 and 2 m/s². At the same force, doubling mass halves acceleration.',
      '٤ و٢ م/ث². بنفس القوة، مضاعفة الكتلة تقلل التسارع للنصف.',
    ),
    ask: pick('Why is the blue cart behind?', 'ليش العربة الزرقاء متأخرة؟'),
    feedback: pick('Compare the two masses at the same force.', 'قارن بين الكتلتين بنفس القوة.'),
    reply: pick(
      'Twice the mass gives half the acceleration.',
      'كتلتها ضعف الأولى، فتسارعها نصف تسارع الأولى.',
    ),
    serial: Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join(''),
  };
}
export function storyAt(m, step) {
  const t = { role: 'teacher', name: m.teacher, id: 'mentor', school: m.school, kind: m.kind },
    u = { role: 'student', id: 'pupil', name: m.name };
  let room = null,
    count = 0;
  const repo = {
    list: (id) => (room && (id === t.id || room.members[id]) ? [room] : []),
    get: (code) => (room?.code === code ? room : null),
    put: (r) => (room = r),
    unique: () => m.code,
  };
  function act(who, op, p = {}) {
    return classroom(repo, who, op, { code: m.code, ...p }, () =>
      op === 'issue' ? m.serial : 'example' + ++count,
    );
  }
  act(t, 'createRoom', m);
  if (step >= 3) act(u, 'join');
  if (step >= 4)
    act(t, 'publish', { media: 'force', title: m.title, body: m.body, task: m.task, shelves: m.shelves });
  const lesson = room.lessons[0],
    args = { lesson: lesson?.id, student: u.id };
  if (step >= 6) act(t, 'attendance', { ...args, records: { [u.id]: 'absent' } });
  if (step >= 7) act(t, 'issue', { ...args, previous: '', measure: m.measure });
  const raw = step >= 8 ? encodeReturn([m.serial, m.answer, m.ask, m.at, m.measure ? m.elapsed : null]) : '';
  if (step >= 9) act(t, 'returnWork', { ...args, ...readReturn(raw, lesson), helped: m.helped });
  if (step >= 10) {
    act(t, 'review', { ...args, attempt: 1, decision: m.gradeWork, feedback: m.feedback });
    if (lesson.questions[0])
      act(t, 'reply', { lesson: lesson.id, question: lesson.questions[0].id, text: m.reply });
  }
  return {
    room,
    lesson,
    raw,
    progress: followUp(room, u.id),
    student: step >= 3 ? act(u, 'state').room : null,
    trial: lesson ? pilotSummary(lesson) : null,
  };
}

export function launchStudio(assets, lang, startStep, exit) {
  let ar = lang === 'ar',
    s = storyModel(lang),
    step = startStep;
  const T = (en, arabic) => (ar ? arabic : en),
    e = safe;
  const host = document.createElement('section'),
    root = document.getElementById('app'),
    focusBefore = document.activeElement;
  host.className = 'studio';
  host.setAttribute('role', 'dialog');
  host.setAttribute('aria-modal', 'true');
  host.setAttribute('aria-label', 'PocketLesson');
  root.inert = true;
  document.body.classList.add('present6');
  document.body.append(host);
  let playing = false,
    stopLab = null,
    tickID = 0,
    base = 0,
    elapsed = 0,
    drawer = '',
    note = '',
    runAt = null,
    decoded = false,
    model = null,
    shelf = '';
  const times = [9, 13, 12, 14, 15, 14, 13, 14, 13, 14, 13, 10];
  const $ = (q) => host.querySelector(q);
  const cta = (op, txt, cls = 'quiet6', i = '') =>
    `<button type="button" class="${cls}" data-scene="${op}">${i ? icon(i) : ''}${txt}</button>`;
  const field = (k, label, max, multi = false) =>
    `<label class="sField">${label}${
      multi
        ? `<textarea rows="2" data-bind="${k}" maxlength="${max}" dir="auto">${e(s[k])}</textarea>`
        : `<input data-bind="${k}" maxlength="${max}" dir="auto" value="${e(s[k])}">`
    }</label>`;
  const art = (key) =>
    `<div class="render6"><div class="orbit6"></div><img src="${assets[key + '6']}" alt="" draggable="false"></div>`;
  const types = () => ({
    work: T('Homework', 'الواجبات'),
    full: T('Full material', 'المادة الكاملة'),
    exam: T('Exam material', 'مادة الامتحان'),
  });
  const tag = (i, label) => `<span class="chip6">${icon(i)}${label}</span>`;
  const map = () => [
    [
      T('Introduction', 'البداية'),
      T('Middle/High School Division', 'فئة المتوسطة والإعدادية'),
      T('Class goes home.', 'الحصة توصل للبيت.'),
      T('The answer comes back.', 'والحل يرجع للصف.'),
      T(
        'Noor missed physics. How can she catch up with a phone and no internet at home?',
        'نور غابت عن الفيزياء. عدها موبايل بس ما عدها نت بالبيت. شلون تعوض الحصة وتسأل المدرس؟',
      ),
      T('Start with the teacher', 'ابدأ ويا المدرس'),
      T(
        'This is a fictional classroom. You can edit the example, try an offline return or leave the tour to use real accounts.',
        'هذا صف افتراضي. تقدر تعدل المثال، تجرب التسليم، أو تفتح المنصة وتسجل بحساب خاص بيك. كل خطوات العرض معزولة عن بيانات الحسابات.',
      ),
    ],
    [
      T('Teacher', 'المدرس'),
      T('Teacher account', 'حساب المدرس'),
      T('One card for', 'بطاقة وحدة'),
      T('each section.', 'لكل شعبة.'),
      T(
        'Register with a school and its type. Under Classes, add the grade, section and subject. Edit this example to see your card change.',
        'حدد اسم المدرسة ونوعها بالتسجيل. من «صفوفي» أضف الصف والشعبة والمادة. عدل الحقول وشوف شلون تتغير بطاقتك.',
      ),
      T('Make the card', 'أنشئ البطاقة'),
      T(
        'Use New class under Classes for another section. A teacher can manage several schools. Editing the room keeps the same invitation and lessons.',
        'كل شعبة لها رمز مستقل. لتضيف مدرسة ثانية افتح صف جديد وعدل اسم المدرسة. تعديل تفاصيل صف موجود يبقي الرمز والحصص والطلاب بنفس الصف.',
      ),
    ],
    [
      T('Enrollment', 'الانضمام'),
      T('Student account', 'حساب الطالب'),
      T('Join once.', 'انضم مرة وحدة.'),
      T('Keep the same code.', 'الرمز يبقى وياك.'),
      T(
        'Students use their own accounts. Read the class QR image or enter the code. Later lessons appear in the same class.',
        'الطالب يسجل بحسابه. يرفع صورة بطاقة الصف أو يدخل الرمز. بعدها كل حصة جديدة تظهر بنفس الصف.',
      ),
      T('Join the class', 'انضم للصف'),
      T(
        'A class card invites students. An individual student ID records attendance. Print both from the teacher account. The card here belongs only to this practice class.',
        'بطاقة الصف للانضمام. هوية الطالب للحضور. المدرس يقدر يطبع الاثنين ويوقف الانضمام بعد اكتمال الشعبة. رمز هذا العرض يخص الصف التدريبي وحده.',
      ),
    ],
    [
      T('Publishing', 'نشر الحصة'),
      T('Teacher · New lesson', 'المدرس · إضافة حصة'),
      T('One lesson,', 'حصة وحدة،'),
      T('three collections.', 'ثلاثة أقسام.'),
      T(
        'Choose where to publish this video and task. Checking multiple collections still leaves one homework submission.',
        'اختار وين يظهر الفيديو والواجب. حتى إذا نشرت الحصة بأكثر من قسم، يبقى للطالب تسليم واحد.',
      ),
      T('Publish the lesson', 'انشر الحصة'),
      T(
        'Write notes, an assignment and an optional deadline. Use a built-in clip, upload your own MP4 or WebM up to 12 MiB, or link a public HTTPS video. Links require internet.',
        'اكتب الشرح وسؤال الواجب وموعد اختياري. استعمل مثال جاهز أو ارفع مقطع تملكه بصيغة MP4 أو WebM لغاية 12 MiB. رابط الفيديو الخارجي يحتاج نت.',
      ),
    ],
    [
      T('Learning', 'الحصة'),
      T('Student · Lessons', 'الطالب · الحصص'),
      T('Ask at the moment', 'اسأل بالثانية'),
      T('you got stuck.', 'اللي وقفت عندها.'),
      T(
        'Play the clip and pin a question. Your teacher can jump straight to that second. You can also send homework from the lesson.',
        'شغل الفيديو وثبت السؤال باللحظة اللي ما فهمتها. المدرس يفتح نفس الثانية. وتقدر تسلم الواجب من داخل الحصة.',
      ),
      T('Try the experiment', 'جرب المختبر'),
      T(
        'Filter by collection, search by title, or open missed work. Questions and replies are private to the student and teacher. The next steps use the offline route for this class.',
        'الطالب يقدر يختار القسم ويبحث عن حصة ويراجع الغياب. السؤال والرد يظهرون للطالب ومدرسه. بالتجربة راح نرجع السؤال ويا الحل بدون نت.',
      ),
    ],
    [
      T('3D lab', 'المختبر'),
      T('Interactive physics lab', 'مختبر الفيزياء التفاعلي'),
      T('Same force.', 'نفس القوة.'),
      T('Which cart wins?', 'أي عربة تسبق؟'),
      T(
        'Change the blue cart’s mass. Drag the track or scrub through one simulated second. The net force on each cart is 4 N.',
        'غير كتلة العربة الزرقاء. اسحب المسار أو حرك الوقت. العربتان تنطلقان من السكون والقوة المحصلة على كل وحدة ٤ نيوتن.',
      ),
      T('Prepare an offline lesson', 'جهز حصة بدون نت'),
      T(
        'Acceleration equals force divided by mass. After one second the 1 kg cart moves 2 m, while a 2 kg cart moves 1 m. This interactive lab is available from the Newton lesson.',
        'التسارع يساوي القوة مقسومة على الكتلة. بعد ثانية العربة ذات الكيلو الواحد تقطع مترين، وذات الكيلوين تقطع متر واحد. المختبر موجود أيضا داخل حصة قانون نيوتن بالمنصة.',
      ),
    ],
    [
      T('Offline file', 'ملف الحصة'),
      T('Teacher · Field trial', 'المدرس · التجربة الميدانية'),
      T('No internet', 'ماكو نت'),
      T('at home?', 'بالبيت؟'),
      T(
        'Mark the absence. Choose one learner and hand over a personal offline file. Try the downloaded lesson in a browser with the connection off.',
        'ثبت الغياب واختار الطالب. الملف الشخصي يجمع الفيديو والشرح والواجب. نزله وانقله للطالب مباشرة حتى يفتحه بدون نت.',
      ),
      T('Open as the student', 'افتح كطالب'),
      T(
        'The teacher needs access to prepare and receive the file. The file itself opens offline. External video URLs do not travel. A new copy invalidates the previous answer ticket.',
        'المدرس يحتاج وصول للمنصة قبل وبعد النقل. الملف ينفتح وحده. الروابط الخارجية ما تنحفظ كفيديو. إصدار ملف جديد يلغي رمز الإرجاع القديم. من تسلم الملف للطالب، خليه يرجع الجواب بنفسه.',
      ),
    ],
    [
      T('Homework', 'الواجب'),
      T('Student · No connection needed', 'الطالب · بدون اتصال'),
      T('The answer travels', 'الجواب والسؤال'),
      T('with the question.', 'يرجعون سوه.'),
      T(
        'Edit the example answer. An optional question keeps the video time. Choose whether to time your attempt.',
        'عدل الجواب التجريبي وأضف سؤال إذا تريد. وقت الفيديو يبقى وياه. توقيت المحاولة اختياري وما يأثر على الدرجة.',
      ),
      T('Prepare the return', 'جهز الحل للتسليم'),
      T(
        'In a real trial the timer starts only after the learner agrees. It stops at the first prepared answer and excludes the handover. Reloading the file resets the timer.',
        'بالتجربة الحقيقية التوقيت يبدي بموافقة الطالب وينتهي بتجهيز أول جواب. الوقت يعتمد على الجهاز وما يشمل النقل. إعادة فتح الملف تصفر المؤقت.',
      ),
    ],
    [
      T('Receipt', 'استلام الحل'),
      T('Back at school', 'العودة للمدرسة'),
      T('One return.', 'حل واحد.'),
      T('One use.', 'استلام مرة وحدة.'),
      T(
        'Check the student in person. Read the answer QR or load the answer file. This code is different from the class invitation.',
        'تأكد من صاحب الجواب شخصيا. اقرأ صورة رمز الحل أو ملف الجواب. رمز التسليم يختلف عن بطاقة الانضمام.',
      ),
      T('Receive the answer', 'استلم الحل'),
      T(
        'For longer answers use the JSON file. The code holds homework text, so share it only with the teacher. On a real account you can revoke an outstanding file.',
        'الجواب الطويل يرجع بملف JSON. الرمز يحتوي نص الواجب، شاركه ويا المدرس فقط. المدرس يقدر يلغي ملف فعال من شاشة حصة بدون نت.',
      ),
    ],
    [
      T('Feedback', 'التصحيح'),
      T('Teacher · Private feedback', 'المدرس · تصحيح خاص'),
      T('What counts as', 'متى ينحسب'),
      T('caught up?', 'الغياب متعوض؟'),
      T(
        'Reply to the question, then approve the answer or request a revision. The original absence stays on record.',
        'جاوب السؤال، بعدها اعتمد الحل أو رجعه للتعديل. سجل الغياب الأصلي يبقى محفوظ. جرب القرارين وشوف الفرق.',
      ),
      T('Send feedback', 'أرسل الملاحظة'),
      T(
        'A revised submission needs another review. Teachers can add a score out of ten on approval. The optional time is never used to calculate the score.',
        'إذا رجعت الواجب للطالب يحتاج يعيد التسليم ويصححه المدرس. عند الاعتماد تقدر تضيف درجة من عشرة. التوقيت ما يدخل بحساب الدرجة.',
      ),
    ],
    [
      T('Field trial', 'التجربة الميدانية'),
      T('Field trial · Practice only', 'تجربة ميدانية · محاكاة'),
      T('Did the student', 'هل الطالب'),
      T('finish unaided?', 'كمل بدون مساعدة؟'),
      T(
        'These numbers reflect your example only. The teacher dashboard counts real timed returns, help and approved catch-ups by lesson.',
        'هاي الأرقام من تجربتك داخل العرض فقط. لوحة المدرس تحسب المحاولات الموقوتة والمساعدة والتعويض لكل حصة.',
      ),
      T('How it works', 'شلون بنيناه؟'),
      T(
        'Get permission first. Count invitations that have not returned. Declined timing is removed upon receipt. Compare the median time and unaided returns. This does not measure learning gains.',
        'خذ الموافقة قبل التجربة. الدعوة اللي ما رجعت تبقى بالعدد واللي رفض توقيتها تنحذف عند استلام الحل. تابع وسيط الوقت والإنجاز بدون مساعدة. هاي مؤشرات استخدام، ما تثبت تحسن دراسي.',
      ),
    ],
    [
      T('How it works', 'التنفيذ'),
      T('PocketLesson · Cosmo Hacks 2026', 'PocketLesson · Cosmo Hacks 2026'),
      T('The next step is', 'الخطوة الجاية'),
      T('a classroom trial.', 'نجربها بصف حقيقي.'),
      T(
        'One set of JavaScript rules connects the roles and checks each return. Explore the software, then run a trial with permission.',
        'نفس قواعد JavaScript تربط الطرفين وتتحقق من كل تسليم. افتح تفاصيل التنفيذ، أو انتقل للمنصة وجربها بحسابين.',
      ),
      T('Open PocketLesson', 'افتح المنصة'),
      T(
        'Abbas Bassem Mohammed defined the classroom workflow. ChatGPT and Codex helped design the offline return, write much of the code, test the project and create the presentation. No field results are claimed.',
        'عباس باسم محمد حدد الفكرة ومسارات الاستخدام. ساعد ChatGPT وCodex بتصميم الإرجاع بدون نت وكتابة معظم الكود والاختبارات والعرض. ما عدنا نتائج ميدانية مؤكدة بعد.',
      ),
    ],
  ];

  const shelves = () =>
    Object.entries(types())
      .map(
        ([k, label]) =>
          `<button type="button" class="choice6" data-scene="tag-${k}" aria-pressed="${s.shelves.includes(k)}">${icon(s.shelves.includes(k) ? 'check' : 'plus')}${label}</button>`,
      )
      .join('');

  const clip = () =>
    `<video id="film6" preload="auto" muted playsinline controls src="${assets.force}" poster="${assets.forcePoster}"></video>`;
  function panel() {
    const { progress, raw, lesson, student, trial } = model;
    const qm = (q) => qrImage(q, window.qrcode);
    const name = () => `<bdi>${e(s.name)}</bdi>`,
      className = () => `<bdi>${e(s.grade)} · ${e(s.section)}</bdi>`;
    switch (step) {
      case 0:
        return art('hero');
      case 1:
        return `<div class="paper6"><div class="top6">${tag('settings', T('New class', 'إضافة صف جديد'))}<small>${e(s.teacher)}</small></div>
    ${field('school', T('School', 'المدرسة'), 80)}
    <div class="tog6">${['public', 'private'].map((k, i) => cta('kind-' + k, i ? T('Private', 'أهلية') : T('Public', 'حكومية'), s.kind === k ? 'yes6' : 'no6')).join('')}</div>
    <div class="pair6">${field('grade', T('Grade', 'الصف'), 42)}${field('section', T('Section', 'الشعبة'), 24)}</div>
    ${field('subject', T('Subject', 'المادة'), 54)}</div>`;
      case 2:
        return `<div class="pass6"><img src="${assets.logo}" alt="PocketLesson"><div>${e(s.school)} · ${s.kind === 'public' ? T('Public', 'حكومية') : T('Private', 'أهلية')}</div><h3>${e(s.subject)} · ${className()}</h3>${qm('PocketLesson:' + s.code)}<b dir="ltr">${s.code}</b><small>${T('Practice card only', 'بطاقة تدريبية فقط')}</small></div><div class="pair6 login6">${field('name', T('Student', 'اسم الطالب'), 48)}<label class="sField">${T('Class code', 'رمز الصف')}<input data-entry value="${s.code}" dir="ltr" maxlength="8" autocapitalize="characters"></label></div>`;
      case 3:
        return `<div class="paper6"><div class="top6">${tag('book', e(s.subject))}<small>${className()}</small></div>
     ${field('title', T('Lesson title', 'عنوان الحصة'), 88)}
     <div class="videoBrief"><img alt="" src="${assets.forcePoster}"><div><strong>${T('Physics clip', 'فيديو الفيزياء')}</strong><small>MP4 · 00:14</small></div></div>
     <div class="switchRow">${shelves()}</div>${field('task', T('Assignment', 'سؤال الواجب'), 650, true)}</div>`;
      case 4:
        return `<div class="paper6"><div class="top6">${tag('student', name())}<small>${e(s.subject)} · ${className()}</small></div>
    <h3>${e(student.lessons[0].title)}</h3><div class="switchRow">${Object.entries(types())
      .map(([k, label]) => cta('shelf-' + k, label, shelf === k ? 'yes6' : 'no6'))
      .join('')}</div>
    ${!shelf || s.shelves.includes(shelf) ? `<div class="movie6">${clip()}</div><div class="top6">${cta('pin', T('Pin this moment', 'ثبت هاللحظة'), 'yes6', 'clock')}<b dir="ltr" id="when6">${stamp(s.at)}</b></div>` : `<div class="empty6">${T('The teacher did not select this collection.', 'المدرس ما اختار هذا القسم للحصة.')} ${cta('shelf-', T('All lessons', 'كل الحصص'), 'yes6')}</div>`}</div>`;
      case 5:
        return '<div class="paper6 lab6"></div>';
      case 6:
        return `<div class="packet6">${art('pack')}<div class="paper6"><div class="top6">${tag('user', name())}<small>${T('Absent', 'غائب')} · ${className()}</small></div><h3>${e(lesson.title)}</h3><p>${T('Video + notes + homework', 'الفيديو والشرح والواجب')}</p><div class="bottom6">${cta('packet', T('Save lesson file', 'نزل ملف الدرس'), 'yes6', 'save')}${cta('load', T('Load a return', 'حمل جواب الملف'), 'no6', 'qr')}</div></div></div>`;
      case 7:
        return `<div class="paper6"><div class="top6">${tag('homework', name())}<small>${T('Offline lesson', 'حصة بدون نت')}</small></div><h3 class="question6">${e(s.task)}</h3>
      <div class="tog6">${cta('timed', T('Time my attempt', 'ابدأ التوقيت'), runAt !== null ? 'yes6' : 'no6', 'clock')}${cta('untimed', T('No timer', 'بدون توقيت'), runAt === null ? 'yes6' : 'no6')}</div>
      ${field('answer', T('Example answer · editable', 'جواب تجريبي قابل للتعديل'), 1800, true)}
      ${field('ask', T('My question at ', 'سؤالي عند ') + stamp(s.at), 260)}
      <input type="range" dir="ltr" data-moment min="0" max="14" value="${s.at}" aria-label="${T('Video second', 'ثانية السؤال')}"></div>`;
      case 8:
        return `<div class="paper6"><div class="top6">${tag('qr', T('Answer ticket', 'رمز الإرجاع'))}<small>${name()} · ${e(s.subject)}</small></div>
       ${raw.length <= 530 ? '<div class="qr6"><canvas></canvas><i></i></div>' : '<div class="file6">JSON</div>'}
       <div class="top6">${cta('read', raw.length <= 530 ? T('Read QR', 'اقرأ الرمز') : T('Read file', 'اقرأ الملف'), 'yes6', 'qr')}${cta('load', T('From file', 'من ملف'), 'no6', 'save')}</div>
       <label class="helped6"><input type="checkbox" data-help ${s.helped ? 'checked' : ''}>${T('Student needed help', 'الطالب احتاج مساعدة')}</label><div class="read6" aria-live="polite"></div></div>`;
      case 9:
        return `<div class="paper6"><div class="top6">${tag('check', T('Received', 'تم الاستلام'))}${cta('duplicate', T('Try the code again', 'جرب الرمز مرة ثانية'), 'no6', 'qr')}</div>
       <p class="quote6">${name()} · ${e(lesson.work.pupil.answer)}</p>
       ${s.ask ? `<p class="asked6"><bdi>${stamp(s.at)}</bdi> · ${e(s.ask)}</p>${field('reply', T('Private reply', 'الرد الخاص'), 900)}` : ''}
       ${field('feedback', T('Teacher feedback', 'ملاحظة المدرس'), 900)}
       <div class="tog6">${cta('done', T('Approve', 'اعتماد الحل'), s.gradeWork === 'done' ? 'yes6' : 'no6', 'check')}${cta('revise', T('Request revision', 'طلب تعديل'), s.gradeWork === 'revise' ? 'yes6' : 'no6', 'edit')}</div></div>`;
      case 10: {
        const result = student.lessons[0].mine,
          confirmed = progress.recovered > 0;
        return `<div class="paper6"><div class="top6">${tag('student', name())}<small>${T('Original record · absent', 'السجل الأصلي · غائب')}</small></div>
      <div class="recover6 ${confirmed ? '' : 'hold6'}"><strong>${confirmed ? T('Caught up', 'تم تعويض الحصة') : T('Revision required', 'بانتظار التعديل')}</strong><p>${e(result.feedback)}</p></div>
      <div class="stats6">${[
        [progress.recovered + ' / ' + progress.absent, T('Caught up', 'التعويض')],
        [trial.median === null ? '—' : trial.median + ' s', T('Median', 'وسيط الوقت')],
        [trial.received ? trial.unassisted + ' / ' + trial.received : '—', T('Unaided', 'بدون مساعدة')],
      ]
        .map(([v, k]) => `<div><b dir="ltr">${v}</b><small>${k}</small></div>`)
        .join('')}</div>
      <p>${trial.received ? T('Timed practice attempt, excluded from classroom results.', 'توقيت تدريبي معزول عن نتائج الصف.') : T('No timer selected. The answer still counts.', 'بدون توقيت. الواجب يبقى محسوب.')}</p>
      <div class="bottom6">${cta('jump9', T('Change the decision', 'بدل القرار'), 'no6', 'edit')}${cta('route-field', T('Field trial', 'التجربة الميدانية'), 'yes6', 'homework')}</div></div>`;
      }
      case 11:
        return `<div class="tech6">${art('data')}<div class="paper6">${[
          ['JavaScript', T('The same checks run for both roles.', 'قواعد موحدة تتحقق من صلاحيات الطرفين.')],
          ['Node.js + SQLite', T('Shared classroom on a local server.', 'صف مشترك على خادم محلي.')],
          ['D1 + R2', T('Private preview data and uploads.', 'بيانات وفيديوهات النسخة الخاصة.')],
          [
            'ChatGPT + Codex',
            T('Design, code, testing and visuals.', 'مساعدة بالتصميم والكود والفحص والعرض.'),
          ],
        ]
          .map(([h, d]) => `<p><bdi>${h}</bdi><span>${d}</span></p>`)
          .join('')}</div></div>`;
    }
  }
  function paintQR() {
    const c = $('.qr6 canvas');
    if (!c) return;
    const q = window.qrcode(0, 'M');
    q.addData(model.raw);
    q.make();
    const n = q.getModuleCount();
    c.width = c.height = (n + 8) * 10;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#002d29';
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (q.isDark(y, x)) ctx.fillRect((x + 4) * 10, (y + 4) * 10, 10, 10);
  }
  function readCode() {
    const c = $('.qr6 canvas');
    const raw = c
      ? window.jsQR(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data
      : model.raw;
    const result = readReturn(raw, model.lesson);
    if (raw !== model.raw) throw Error();
    decoded = true;
    $('.read6').textContent = T('Read successfully · ', 'تمت القراءة · ') + result.answer.slice(0, 68);
  }
  function stop() {
    playing = false;
    cancelAnimationFrame(tickID);
    const b = $('[data-scene=play]');
    if (b) {
      b.innerHTML = icon('play') + T('Play', 'تشغيل');
      b.setAttribute('aria-pressed', 'false');
    }
  }
  function end(dest) {
    stop();
    clearTimeout(note);
    stopLab?.();
    document.removeEventListener('keydown', keys, true);
    host.remove();
    document.body.classList.remove('present6');
    root.inert = false;
    focusBefore?.focus?.({ preventScroll: true });
    exit(dest);
  }
  function tell(txt) {
    const el = $('.message6');
    el.textContent = txt;
    el.hidden = !txt;
    clearTimeout(note);
    note = setTimeout(() => {
      el.hidden = true;
    }, 5500);
  }
  function animate() {
    if (!playing) return;
    const dt = performance.now() - base;
    elapsed = dt;
    const pane = $('.layout6');
    const overflow = pane.scrollHeight - pane.clientHeight;
    if (overflow > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frac = Math.max(0, Math.min(1, (dt / (times[step] * 1000) - 0.36) * 3.1));
      pane.scrollTop = overflow * frac * frac * (3 - 2 * frac);
    }
    const fill = $('.line6 .here6 i');
    if (fill) fill.style.width = Math.min(100, dt / (times[step] * 10)) + '%';
    if (dt >= times[step] * 1000) {
      if (step === 11) {
        stop();
        elapsed = 0;
        return;
      }
      next();
      return;
    }
    tickID = requestAnimationFrame(animate);
  }
  function play() {
    if (playing) {
      stop();
      return;
    }
    drawer = '';
    if (!validate()) return;
    if (step === 11) {
      step = 0;
      elapsed = 0;
    }
    playing = true;
    render(true);
  }
  function render(resume = false) {
    stopLab?.();
    stopLab = null;
    cancelAnimationFrame(tickID);
    if (!resume) elapsed = 0;
    decoded = false;
    model = storyAt(s, step);
    const a = map(),
      [label, sub, h, k, p, action, detail] = a[step];
    host.lang = ar ? 'ar' : 'en';
    host.dir = ar ? 'rtl' : 'ltr';
    host.dataset.frame = step;
    const html = panel(),
      last = step === 11;
    host.innerHTML = `
    <div class="stage6">
    <div class="bar6"><button data-scene="route-home" class="logo6" aria-label="PocketLesson"><img src="${assets.logo}" alt="PocketLesson"></button>
    <div class="shortcuts6">${cta('index', T('Index', 'الفهرس'), 'bare6', 'book')}${cta('lang', T('AR', 'EN'), 'bare6')}${cta('fullscreen', T('Full screen', 'ملء الشاشة'), 'full6', 'plus')}${cta('exit', T('App', 'المنصة'), 'bare6', 'close')}</div></div>
    <div class="layout6">
     <div class="word6"><div class="eyebrow6">${sub}</div><h1>${h}<br><em>${k}</em></h1><p>${p}</p>
      <div class="buttons6">${cta('next', action, 'primary6', last ? 'book' : step === 0 ? 'play' : 'check')}${cta('details', T('Details', 'التفاصيل'), 'soft6', 'plus')}</div>
      ${step === 0 ? '<div class="jump6">' + cta('jump1', T('Teachers', 'للمدرسين'), 'shortcut6', 'teacher') + cta('jump4', T('Students', 'للطلاب'), 'shortcut6', 'student') + cta('jump6', T('Field trial', 'التجربة الميدانية'), 'shortcut6', 'homework') + '</div>' : ''}
      ${step === 0 || last ? '<span class="by6">Abbas Bassem Mohammed &nbsp; / &nbsp; Iraq</span>' : ''}
     </div>
     <div class="object6">${html}</div>
    </div>
    <div class="control6">
    <div class="ctrlTop6">${cta('play', playing ? T('Pause', 'إيقاف') : T('Play', 'تشغيل'), 'play6', playing ? 'clock' : 'play')}<span>${step === 0 ? 'Cosmo Hacks 2026' : T('Practice only', 'بيانات تدريبية')}</span>
    <div class="line6">${a.map(([name], i) => `<button type="button" data-scene="jump${i}" title="${name}" aria-label="${name}" class="${i === step ? 'here6' : i < step ? 'past6' : ''}"><i></i></button>`).join('')}</div>
    <b dir="ltr">${String(step + 1).padStart(2, '0')} / ${a.length}</b>${cta('prev', T('Back', 'السابق'), 'step6')}${cta('next', last ? T('Open app', 'المنصة') : T('Next', 'التالي'), 'step6 next6')}</div>
    </div></div>
    <div class="message6" role="status" hidden></div>
    <section class="veil6" hidden><div class="drawer6"></div></section>
    <input type="file" id="answerUpload6" accept="image/png,image/jpeg,image/webp,.json,application/json" hidden>`;
    $('[data-scene=prev]').disabled = !step;
    $('[data-scene=play]').setAttribute('aria-pressed', String(playing));
    if (step === 5)
      stopLab = cartLab($('.lab6'), T, playing || !matchMedia('(prefers-reduced-motion: reduce)').matches);
    const film = $('#film6');
    if (film) {
      film.onloadedmetadata = () => {
        film.currentTime = playing ? 0 : s.at;
        if (playing) film.play().catch(() => {});
      };
      film.ontimeupdate = () => {
        if (playing && film.currentTime >= 9) {
          s.at = 9;
          film.pause();
          if ($('#when6')) $('#when6').textContent = stamp(9);
        }
      };
    }
    if (step === 8) paintQR();
    if (step === 7 && runAt !== null)
      $('[data-scene=timed]').textContent =
        s.elapsed === null
          ? T('Timing on', 'التوقيت شغال')
          : T('Recorded ', 'وقت المحاولة ') + s.elapsed + T(' s', ' ث');
    host.scrollTop = 0;
    $('.layout6').scrollTop = 0;
    if (playing) {
      base = performance.now() - elapsed;
      tickID = requestAnimationFrame(animate);
    }
  }

  function menu(key) {
    const [label, sub, h, k, p, action, detail] = map()[step];
    drawer = key;
    const box = $('.veil6');
    box.hidden = !key;
    $('.layout6').inert = !!key;
    $('.control6').inert = !!key;
    $('.bar6').inert = !!key;
    if (!key) return;
    $('.drawer6').innerHTML =
      `<div class="top6"><strong>${key === 'index' ? T('Chapters', 'فهرس العرض') : label}</strong>${cta('dismiss', T('Close', 'إغلاق'), 'no6', 'close')}</div>
    ${
      key === 'index'
        ? '<div class="index6">' +
          map()
            .map(([n], i) => cta('jump' + i, n, i === step ? 'yes6' : 'no6'))
            .join('') +
          '</div>'
        : `<h2>${h} ${k}</h2><p>${detail}</p><p class="hint6">${T('Practice data stays here. Open the platform to use your own account.', 'بيانات التدريب تبقى داخل العرض. افتح المنصة إذا تريد تستخدم حسابك.')}</p>`
    }
    <div class="bottom6">${cta('route-home', T('Open platform', 'افتح المنصة'), 'yes6', 'book')}${cta('route-field', T('Field trial', 'التجربة الميدانية'), 'no6', 'homework')}${cta('restart', T('Restart', 'إعادة من البداية'), 'no6', 'refresh')}</div>`;
    $('[data-scene=dismiss]').focus();
  }
  function validate() {
    for (const input of host.querySelectorAll('[data-bind]')) {
      const k = input.dataset.bind;
      if (!input.value.trim() && k !== 'ask') {
        input.focus();
        tell(T('Complete the highlighted field.', 'كمل الحقل المطلوب.'));
        stop();
        return false;
      }
      s[k] = input.value.trim();
    }
    const entry = $('[data-entry]');
    if (entry && entry.value.trim().toUpperCase() !== s.code) {
      entry.focus();
      tell(T('Enter the code printed on the card.', 'اكتب الرمز المطبوع على البطاقة.'));
      stop();
      return false;
    }
    return true;
  }
  function jump(target) {
    if (target === step && drawer) {
      menu('');
      return;
    }
    if (target > step && !validate()) return;
    if (step === 7 && target > 7 && runAt !== null && s.elapsed === null) {
      s.elapsed = Math.min(86400, Math.max(0, Math.round((performance.now() - runAt) / 1000)));
    }
    if (step === 8 && target > 8 && !decoded) {
      try {
        readCode();
      } catch {
        stop();
        tell(T('Could not read the code. Load a file instead.', 'ما انقرا الرمز. جرب ملف الجواب.'));
        return;
      }
    }
    if (target >= 12) {
      end('home');
      return;
    }
    drawer = '';
    step = Math.max(0, target);
    render();
  }
  function next() {
    jump(step + 1);
  }
  function savePacket() {
    const sample = storyAt(s, 7),
      html = makeSheet(sample.lesson, sample.lesson.tickets.pupil, assets.force, assets, ar);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    a.download = 'PocketLesson-Practice.html';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    tell(T('Open the saved lesson, then load its answer here.', 'افتح ملف الدرس بمتصفح ورجع ملف الحل هنا.'));
  }
  async function loadReturn(file) {
    if (!file) return;
    try {
      if (file.size > 4500000) throw Error();
      let raw;
      if (file.type.startsWith('image/')) {
        const bitmap = await createImageBitmap(file),
          can = document.createElement('canvas'),
          k = Math.min(1, 1750 / Math.max(bitmap.width, bitmap.height));
        can.width = bitmap.width * k;
        can.height = bitmap.height * k;
        const ctx = can.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, can.width, can.height);
        bitmap.close();
        raw = window.jsQR(ctx.getImageData(0, 0, can.width, can.height).data, can.width, can.height)?.data;
      } else raw = JSON.parse(await file.text()).pocketlesson;
      const data = readReturn(raw, storyAt(s, 7).lesson);
      if (data.second > 14) throw Error();
      Object.assign(s, { answer: data.answer, ask: data.question, at: data.second, elapsed: data.elapsed });
      step = 8;
      runAt = null;
      render();
      readCode();
    } catch {
      tell(T('Choose the answer from this practice lesson.', 'اختار جواب ملف الدرس من نفس العرض.'));
    }
  }
  host.oninput = (ev) => {
    const el = ev.target;
    if (el.matches('[data-bind]') && (el.value.trim() || el.dataset.bind === 'ask'))
      s[el.dataset.bind] = el.value.trim();
    if (el.matches('[data-moment]')) {
      s.at = Number(el.value);
      $('[data-bind=ask]').parentElement.firstChild.nodeValue =
        T('My question at ', 'سؤالي عند ') + stamp(s.at);
    }
    if (el.matches('[data-help]')) s.helped = el.checked;
  };
  host.onchange = (ev) => {
    if (ev.target.id === 'answerUpload6') loadReturn(ev.target.files[0]);
  };
  host.addEventListener(
    'pointerdown',
    (ev) => {
      if (playing && ev.target.closest('.object6')) stop();
    },
    { capture: true },
  );
  host.onclick = (ev) => {
    if (ev.target === $('.veil6')) {
      menu('');
      return;
    }
    const b = ev.target.closest('[data-scene]');
    if (!b) return;
    const op = b.dataset.scene;
    if (op === 'play') {
      play();
      return;
    }
    stop();
    if (op === 'exit' || op.startsWith('route-')) {
      end(op === 'exit' ? null : op.slice(6));
      return;
    }
    if (op === 'index' || op === 'details') {
      menu(op);
      return;
    }
    if (op === 'dismiss') {
      menu('');
      return;
    }
    if (op === 'fullscreen') {
      try {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (host.requestFullscreen)
          host
            .requestFullscreen()
            .catch(() => tell(T('Full screen unavailable here.', 'ملء الشاشة غير متاح هنا.')));
        else tell(T('Full screen unavailable here.', 'ملء الشاشة غير متاح هنا.'));
      } catch {
        tell(T('Full screen unavailable.', 'ملء الشاشة غير متاح.'));
      }
      return;
    }
    if (op === 'lang') {
      const orig = storyModel(ar ? 'ar' : 'en');
      ar = !ar;
      const changed = storyModel(ar ? 'ar' : 'en');
      for (const k of [
        'name',
        'teacher',
        'subject',
        'title',
        'task',
        'body',
        'answer',
        'ask',
        'reply',
        'feedback',
        'grade',
        'section',
        'school',
      ])
        if (s[k] === orig[k]) s[k] = changed[k];
      render();
      return;
    }
    if (op === 'restart') {
      drawer = '';
      runAt = null;
      s = storyModel(ar ? 'ar' : 'en');
      step = 0;
      shelf = '';
      render();
      return;
    }
    if (op === 'next') {
      next();
      return;
    }
    if (op === 'prev') {
      jump(step - 1);
      return;
    }
    if (op.startsWith('jump')) {
      jump(Number(op.slice(4)));
      return;
    }
    if (op.startsWith('kind-')) {
      s.kind = op.slice(5);
      for (const k of ['public', 'private'])
        $('[data-scene=kind-' + k + ']').className = k === s.kind ? 'yes6' : 'no6';
      return;
    }
    if (op.startsWith('shelf-')) {
      const k = op.slice(6);
      shelf = shelf === k ? '' : k;
      render();
      return;
    }
    if (op.startsWith('tag-')) {
      const k = op.slice(4);
      if (s.shelves.includes(k) && s.shelves.length === 1) {
        tell(T('Keep at least one collection.', 'لازم تختار قسم واحد على الأقل.'));
        return;
      }
      s.shelves = s.shelves.includes(k) ? s.shelves.filter((v) => v !== k) : [...s.shelves, k];
      shelf = '';
      $('.switchRow').innerHTML = shelves();
      return;
    }
    if (op === 'pin') {
      const f = $('#film6');
      f.pause();
      s.at = Math.min(14, Math.floor(f.currentTime));
      $('#when6').textContent = stamp(s.at);
      tell(T('Question pinned at ', 'ثبتت السؤال عند ') + stamp(s.at));
      return;
    }
    if (op === 'packet') {
      savePacket();
      return;
    }
    if (op === 'load') {
      const f = $('#answerUpload6');
      f.value = '';
      f.click();
      return;
    }
    if (op === 'timed' || op === 'untimed') {
      if (op === 'timed' && runAt !== null) return;
      runAt = op === 'timed' ? performance.now() : null;
      s.elapsed = null;
      const a = $('[data-scene=timed]'),
        c = $('[data-scene=untimed]');
      a.className = runAt !== null ? 'yes6' : 'no6';
      c.className = runAt === null ? 'yes6' : 'no6';
      a.textContent = runAt !== null ? T('Timing on', 'التوقيت شغال') : T('Time my attempt', 'ابدأ التوقيت');
      return;
    }
    if (op === 'read') {
      try {
        readCode();
      } catch {
        tell(T('Could not read. Choose the file.', 'تعذرت القراءة، اختار الملف.'));
      }
      return;
    }
    if (op === 'duplicate') {
      try {
        readReturn(model.raw, model.lesson);
      } catch {
        tell(T('Already received. A second return was blocked.', 'هذا الحل مستلم. ما ينقبل مرة ثانية.'));
      }
      return;
    }
    if (op === 'done' || op === 'revise') {
      s.gradeWork = op;
      for (const k of ['done', 'revise']) $('[data-scene=' + k + ']').className = k === op ? 'yes6' : 'no6';
      return;
    }
  };
  let pointer = null;
  host.addEventListener(
    'touchstart',
    (ev) => {
      const x = ev.touches[0];
      pointer = ev.target.closest('.object6,button,.veil6,input,textarea') ? null : [x.clientX, x.clientY];
    },
    { passive: true },
  );
  host.addEventListener(
    'touchend',
    (ev) => {
      if (!pointer) return;
      const x = ev.changedTouches[0];
      let dx = x.clientX - pointer[0],
        dy = x.clientY - pointer[1];
      pointer = null;
      if (Math.abs(dx) > 64 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        stop();
        jump(step + ((ar ? dx > 0 : dx < 0) ? 1 : -1));
      }
    },
    { passive: true },
  );
  function keys(ev) {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (drawer) menu('');
      else end(null);
      return;
    }
    if (ev.target.matches('input,textarea,video,select') || drawer) return;
    if (['ArrowRight', 'ArrowLeft', 'PageUp', 'PageDown'].includes(ev.key)) {
      ev.preventDefault();
      stop();
      jump(step + (ev.key === 'PageDown' || ev.key === (ar ? 'ArrowLeft' : 'ArrowRight') ? 1 : -1));
    }
    if (ev.code === 'Space' && !ev.target.closest('button')) {
      ev.preventDefault();
      play();
    }
  }
  document.addEventListener('keydown', keys, true);
  render();
  host.tabIndex = -1;
  host.focus({ preventScroll: true });
}
