import { pilotSummary } from './handoff.mjs';
import { csvTable } from './campus.mjs';

export function frontDoor(s, assets, { t, btn, icon, bi, e }) {
  const overview = () => `<main class="wrap doorway">
  <section class="lessonHero">
   <div class="heroCopy">
    <strong class="preline">${icon('book')}${t('From the classroom to home', 'من الصف للبيت')}</strong>
    <h1>${t('Missed class?', 'فاتتك الحصة؟')}<br><em>${t('Take it home.', 'خذها وياك.')}</em></h1>
    <p>${t('Join your class with one card. Take a video lesson home without internet, then bring your answer and question back to your teacher.', 'بطاقة وحدة تجمع دروس صفك. تقدر تفتح ملف الحصة بدون نت وترجع حلك وسؤالك للمدرس.')}</p>
    <div class="heroCtas">${btn('tour', t('Try the interactive story', 'جرب العرض التفاعلي'), 'lime', 'play')}${btn('login', t('Sign in', 'تسجيل الدخول'), 'frontLogin', 'user')}</div>
   </div>
   <div class="heroObject" aria-hidden="true"><div class="orbit6"></div><img src="${assets.hero6 || assets.hero || ''}" alt=""></div>
  </section>
  <section class="doors" aria-label="${t('Choose your path', 'اختار مسارك')}">
  ${[
    [
      'teacher',
      'teacher',
      t('For teachers', 'للمدرسين'),
      t('Create a class, publish lessons and review work.', 'أنشئ صف، انشر حصة وصحح الواجبات.'),
    ],
    [
      'student',
      'student',
      t('For students', 'للطلاب'),
      t('Join with a code, study and ask at a video moment.', 'انضم بالرمز، تابع الدرس واسأل عند أي ثانية.'),
    ],
    [
      'field',
      'homework',
      t('Field trial', 'التجربة الميدانية'),
      t('Plan an offline trial and check the returned work.', 'خطط لتجربة بدون نت وتابع النتائج.'),
    ],
  ]
    .map(
      ([action, i, h, p]) =>
        `<button data-do="${action}" type="button"><span>${icon(i)}</span><div><h2>${h}</h2><p>${p}</p></div></button>`,
    )
    .join('')}
  </section>
 </main>`;
  const trial = () => {
    const teacher = s.me?.role === 'teacher',
      room = s.room,
      rows = teacher && room ? room.lessons : [];
    const totals = rows.map(pilotSummary);
    const nums = trialTotals(rows);
    const help = [
      [
        t('Agree on a first attempt', 'اتفقوا على المحاولة'),
        t(
          'Use aliases and get permission. Each student can decline timing without affecting their grade.',
          'استعملوا أسماء تجريبية وخذوا الموافقة. يحق للطالب يرفض التوقيت بدون ما تتأثر درجته.',
        ),
      ],
      [
        t('Hand over one file', 'سلم الملف للطالب'),
        t(
          'In the teacher account, select a lesson and student. Offer timing if agreed. Transfer the downloaded file locally and open it with the connection off.',
          'المدرس يختار الحصة والطالب ويفعل خيار التوقيت عند الموافقة. ينقل الملف مباشرة للطالب حتى يفتحه بدون نت.',
        ),
      ],
      [
        t('Receive and review', 'استلم وراجع'),
        t(
          'Check the student in person. Read the QR image or answer file, record whether help was needed and review. Count non-returns separately.',
          'تأكد من صاحب الحل، واقرأ صورة الرمز أو ملف الجواب. سجل إذا احتاج مساعدة وصحح الواجب. راقب الملفات اللي ما رجعت.',
        ),
      ],
    ];
    const metrics = [
      [nums.issued, t('Timing offered*', 'دعوات القياس*')],
      [nums.received, t('Timed returns', 'حلول موقوتة')],
      [nums.unassisted, t('Without help', 'بدون مساعدة')],
      [nums.recovered, t('Absences recovered', 'غياب تم تعويضه')],
    ];
    const go = (op, i, label, kind = 'outline') =>
      btn(op, label, kind, '', 'data-lesson="' + e(rows[i].id) + '"');
    return `<section class="field6"><div class="trialTop"><div><strong class="preline">${icon('homework')}${t('Field trial', 'التجربة الميدانية')}</strong><h1>${t('Can a student return work without help?', 'يقدر الطالب يرجع الحل بدون مساعدة؟')}</h1>
   <p>${t('Take one lesson offline. Measure the first attempt separately from the teacher’s assessment.', 'جربوا حصة وحدة بدون نت. قيسوا المحاولة الأولى بشكل منفصل عن تقييم المدرس.')}</p></div>
   <div>${btn('trialTour', t('Practice the trial', 'جرب الخطوات'), 'lime', 'play')}${btn('home', s.me ? t('Back to class', 'رجوع للصف') : t('Home', 'الرئيسية'), 'frontLogin', 'book')}</div></div>
   <div class="trialSteps">${help.map(([h, p]) => `<article><h2>${h}</h2><p>${p}</p></article>`).join('')}</div>
   ${
     !teacher
       ? `<div class="fieldNote"><h2>${t('Who sees the results?', 'منو يشوف النتائج؟')}</h2><p>${t('Only the teacher sees class totals. The offline file offers optional timing. It starts when you agree and stops at the first prepared answer. You can hand in work without a timer.', 'بس المدرس يشوف نتائج الصف. توقيت الملف اختياري، يبدي بموافقتك وينتهي من تجهز أول جواب. تقدر تسلم بدون توقيت.')}</p>
    ${!s.me ? btn('trialLogin', t('Sign in as a teacher', 'دخول المدرس'), 'main', 'user') + btn('teacher', t('Create a teacher account', 'إنشاء حساب مدرس'), 'outline', 'plus') : btn('home', t('My lessons', 'حصصي'), 'main', 'book')}</div>`
       : `<section class="fieldNote"><div class="flex6"><h2>${room ? bi(room.subject) + ' · ' + bi(room.grade) + ' / ' + bi(room.section) : t('Set up your first trial', 'جهز أول تجربة')}</h2>
      ${s.rooms?.length > 1 ? '<label>' + t('Class', 'الصف') + ' <select id="trialClass">' + s.rooms.map((r) => '<option value="' + e(r.code) + '" ' + (r.code === room?.code ? 'selected' : '') + '>' + e([r.school, r.grade, r.section, r.subject].join(' · ')) + '</option>').join('') + '</select></label>' : ''}</div>
    ${
      rows.length
        ? `<div class="trialNums">${metrics.map(([val, k]) => `<div><b>${val}</b><span>${k}</span></div>`).join('')}</div>
     <p>${nums.issued ? t('Totals count attempts across lessons, not distinct students.', 'الأعداد تخص المحاولات عبر الحصص وقد يتكرر نفس الطالب.') : t('No timed trials yet. Select a lesson below to start.', 'ما عندك محاولات موقوتة بعد. اختار حصة من الأسفل للبدء.')}</p>
     <p><small>${t('* Pending invitations count. Declined timing is removed when the answer returns. Local timing excludes file transfer and resets if the lesson is reopened.', '* تشمل الدعوات اللي ما رجعت. رفض التوقيت ينحذف من العدد عند استلام الحل. الوقت من جهاز الطالب، ما يشمل النقل ويبدأ من جديد عند إعادة فتح الملف.')}</small></p>
     ${nums.issued ? btn('trialTotals', t('Download class totals · CSV', 'تنزيل أعداد الصف بدون أسماء'), 'outline', 'save') : ''}
     ${rows.map((l, i) => `<article class="trialRow"><div><h3>${bi(l.title)}</h3><span>${t('Timed returns', 'الاستلام الموقوت')} <bdi>${totals[i].received} / ${totals[i].issued}</bdi> · ${t('Median', 'وسيط الوقت')} ${totals[i].median === null ? '—' : totals[i].median + t(' s', ' ث')}</span></div><div>${go('trialIssue', i, t('Offline lesson', 'حصة بدون نت'), 'main')}${go('trialRead', i, t('Results', 'النتائج'))}${go('trialReview', i, t('Review', 'التصحيح'))}</div></article>`).join('')}`
        : `<p>${room ? t('Publish one lesson and invite a student with the class card.', 'انشر حصة وخلي الطالب ينضم ببطاقة الصف.') : t('Add a class in Settings. Then invite a student and publish a lesson.', 'أضف صف من الإعدادات، خلي الطالب ينضم وبعدها انشر حصة.')}</p>${room ? btn('new', t('Publish a lesson', 'إضافة حصة'), 'main', 'plus') : btn('createRoom', t('New class', 'إضافة صف جديد'), 'main', 'plus')}`
    }
    ${room ? btn('shareCurrent', t('Class card', 'بطاقة الصف'), 'outline', 'qr') : ''}
    </section>`
   }
   </section>`;
  };
  return { overview, trial };
}
export function trialTotals(lessons) {
  const result = { issued: 0, received: 0, unassisted: 0, approved: 0, absent: 0, recovered: 0 };
  for (const lesson of lessons) {
    const m = pilotSummary(lesson);
    for (const n of Object.keys(result)) result[n] += m[n];
  }
  return result;
}
export function totalsSheet(lessons) {
  const m = trialTotals(lessons);
  return csvTable([Object.keys(m), Object.values(m)]);
}
