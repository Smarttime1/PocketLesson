// Home uses the same class actions, built-in recording and cart model as a signed-in lesson.
export function landing(s, a, { t, icon }) {
  const go = (op, words, cls = '', graphic = '', attrs = '') =>
    '<button type="button" class="pl7-action ' +
    cls +
    '" data-do="' +
    op +
    '" ' +
    attrs +
    '>' +
    (graphic ? icon(graphic) : '') +
    words +
    '</button>';
  const scroll = (id, label) => go('section', label, '', '', 'data-anchor="' + id + '"');
  const wordmark =
    '<span class="pl7-sign" dir="ltr"><img width="42" height="42" src="' +
    a.mark +
    '" alt="">PocketLesson</span>';
  const field = go('field', t('Field trial', 'التجربة الميدانية'));
  const nav =
    scroll('route7', t('How it works', 'شلون تشتغل؟')) +
    go('teacher', t('For teachers', 'للمدرسين')) +
    go('student', t('For students', 'للطلاب')) +
    field;
  const cta = go('tour', t('Try the interactive demo', 'جرب العرض التفاعلي'), 'pl7-primary', 'play');
  const line =
    '<svg class="pl7-ink" viewBox="0 0 325 31" preserveAspectRatio="none" aria-hidden="true"><path d="M7 23 Q130 -1 318 11 Q205 10 101 26" fill="none" stroke="#bcea58" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const planet =
    '<svg width="26" height="26" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><circle cx="16" cy="16" r="10"/><ellipse cx="16" cy="16" rx="16" ry="4.3" transform="rotate(-32 16 16)"/><path d="M23 3v6m-3-3h6"/></svg>';
  const picture = `<div class="pl7-visual">
    <div class="pl7-sun"></div>
    <svg viewBox="0 0 600 550" class="pl7-paper" aria-hidden="true" fill="none" stroke="#005953" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">
      <g transform="translate(113 94) rotate(-19)">
      <ellipse rx="39" ry="15"/><ellipse rx="39" ry="15" transform="rotate(60)"/><ellipse rx="39" ry="15" transform="rotate(120)"/><circle r="4" fill="currentColor"/></g>
      <path d="M71 146C11 123 67 22 199 65" stroke-width="2" stroke-dasharray="4 10"/>
      <g transform="translate(516 109) rotate(12)"><path d="m-23 -7 52 -21 -16 49 -10 -19 -26 -9 19 3 33 -24 -26 30 -9 10 2 -16" fill="#fff"/></g>
      <path d="M504 119C464 170 573 120 567 188C565 210 541 213 545 195C550 175 603 202 571 248" stroke-dasharray="5 9" stroke-width="2"/>
      <path d="m191 34 8 19m-32 -4 16 14m28 -35 -1 20M520 409l19 -11m-11 24 24 2m-30 10 12 13"/>
      <path d="M544 274Q547 295 565 299Q547 301 544 324Q540 301 522 299Q539 294 544 274Z" fill="#ffce55"/>
      <path d="M60 282Q63 300 77 302Q63 305 60 320Q57 304 43 302Q56 299 60 282Z" fill="#fff"/>
    </svg>
    <img class="pl7-learner" decoding="async" fetchpriority="high" src="${a.study || ''}" alt="${t('A student taking notes while watching a lesson on his phone', 'طالب يكتب ملاحظاته وهو يتابع الحصة على الموبايل')}" width="1254" height="1254">
    <button class="pl7-clip" type="button" data-do="sample" aria-label="${t('Open the physics example at nine seconds', 'افتح مثال الفيزياء عند الثانية التاسعة')}"><span>${icon('play')}</span><span>${t('Physics lesson', 'حصة الفيزياء')}<bdi dir="ltr">00:09 <i></i> 00:14</bdi></span></button>
    <div class="pl7-stamp">${icon('check')}${t('Work submitted', 'تم تسليم الواجب')}</div>
  </div>`;
  const stations = [
    [
      'qr',
      t('One class card', 'بطاقة الصف'),
      t('Scan once to join', 'امسح الرمز وانضم للصف'),
      t('Keep the same card all year.', 'بطاقة تبقى وياك طول السنة.'),
      t(
        'The teacher creates a section and prints its QR. Once you join, new lessons and homework appear in your account. No new link to chase.',
        'ينشئ المدرس صف ويطبع بطاقته. من تنضم بحسابك، كل درس وواجب جديد يطلع بنفس الصف، بدون ما تدور على رابط جديد.',
      ),
      a.hero6,
    ],
    [
      'book',
      t('An offline lesson', 'حصة بدون نت'),
      t('Watch on your phone', 'شاهد الدرس على موبايلك'),
      t('The lesson goes home with you.', 'خذ الحصة وياك للبيت.'),
      t(
        'Your teacher can give you a file containing an uploaded video, notes and homework. Open it in your browser without a connection. External video links still need internet.',
        'المدرس ينقل إلك ملف بيه التسجيل المرفوع والشرح والواجب. افتحه بالمتصفح حتى لو ما عندك نت بالبيت. روابط الفيديو الخارجية تحتاج اتصال.',
      ),
      a.pack6,
    ],
    [
      'homework',
      t('Teacher feedback', 'تصحيح الواجب'),
      t('Bring your answer back', 'رجع حلك للمدرس'),
      t('Return a question with the answer.', 'حلك وسؤالك يوصلون سوه.'),
      t(
        'Bring the answer QR or saved file back to school. The teacher checks who returned it and can ask for a revision. Approval records a catch-up and preserves the original absence.',
        'ارجع للصف بصورة رمز الجواب أو ملف الحل. المدرس يتأكد من صاحب الجواب ويصحح أو يطلب تعديل. من يعتمد الحل، تنحسب الحصة معوضة ويبقى الغياب مسجل.',
      ),
      a.data6,
    ],
  ];
  const faqs = [
    [
      t('Do I need a new QR for every lesson?', 'كل حصة تحتاج رمز جديد؟'),
      t(
        'No. Your class card joins you to one section. Your personal ID is separate, and each offline answer has its own single-use code.',
        'لا، بطاقة الصف تكفي للانضمام للشعبة مرة وحدة. هوية الطالب مختلفة، ولكل حل بدون نت رمز خاص يستخدم مرة وحدة.',
      ),
    ],
    [
      t('Can I start without internet?', 'أقدر أستخدمها إذا ما عندي نت؟'),
      t(
        'A shared account needs access to its server. Once your teacher has transferred a lesson file to your device, you can study an included clip and prepare your answer offline. Bring the answer back in person.',
        'الحساب المشترك يحتاج اتصال بخادم الصف. بعد ما تستلم ملف الحصة من مدرسك، تقدر تشاهد التسجيل المرفق وتجهز الحل بلا نت. ترجع الحل للمدرس بنفسك.',
      ),
    ],
    [
      t('Who can see my question?', 'منو يشوف سؤالي؟'),
      t(
        'In the classroom, your question is visible to you and your teacher. Anyone with a copy of an offline answer file or QR can read it. Share it directly and keep sensitive details out.',
        'داخل الصف تشوفه أنت ومدرسك. أي شخص عنده نسخة من ملف الجواب أو صورة رمز الحل يقدر يقرأها. سلمها مباشرة للمدرس وتجنب المعلومات الخاصة.',
      ),
    ],
    [
      t('How do I get started?', 'شلون أبدأ؟'),
      t(
        'Teachers register their school and choose its type. In Settings they add a class, section and subject. Students sign up separately and join with the teacher’s code.',
        'سجل كمدرس واكتب اسم المدرسة ونوعها. من الإعدادات أضف الصف والشعبة والمادة. الطالب ينشئ حساب منفصل وينضم برمز المدرس.',
      ),
    ],
  ];
  return `<div class="pl7 pl7-event" id="start7">
    <a class="pl7-skip" href="#main7">${t('Skip to content', 'انتقل للمحتوى')}</a>
    <div class="pl7-mast"><nav class="pl7-wrap pl7-nav" aria-label="${t('Main navigation', 'التنقل الرئيسي')}">
      ${wordmark}<div class="pl7-links" id="links7">${nav}</div>
      <div class="pl7-utils">${go('lang', t('العربية', 'English'), 'pl7-lang', 'globe')}${go('login', t('Sign in', '<span class="pl7-logintext">تسجيل </span>الدخول'), 'pl7-login')}
      <button type="button" aria-label="${t('Menu', 'القائمة')}" aria-controls="links7" aria-expanded="false" class="pl7-menu" data-do="menu7"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button></div>
    </nav></div>
    <main id="main7">
    <div class="pl7-splash"><div class="pl7-wrap pl7-pair">
    <div class="pl7-copy">
      <div class="pl7-kicker">${planet + '<bdi dir="ltr">Cosmo Hacks 2026</bdi><i></i>' + t('Iraq', 'العراق')}</div>
      <h1>${t('Every lesson.', 'دروس صفك،')}<br><span>${t('One class card.', 'ببطاقة وحدة.')}${line}</span></h1>
      <p>${t('Scan your class QR to find lessons and homework. Take a recording home offline and send your teacher a question at the exact second you got stuck.', 'امسح رمز الصف وشوف حصصك وواجباتك. خذ تسجيل الدرس وياك بدون نت، واسأل مدرسك عن الثانية اللي ما فهمتها.')}</p>
      <div class="pl7-buttons">${cta + go('register', t('Create an account', 'إنشاء حساب'), 'pl7-outline', 'user')}</div>
      <div class="pl7-hint">${icon('check')}${t('Try both roles without an account.', 'جرب دور المدرس والطالب بدون تسجيل.')}</div>
    </div>${picture}
    </div></div>
    <div class="pl7-ribbon"><div class="pl7-wrap pl7-steps">
      ${stations.map(([glyph, title, sub], i) => `<button type="button" data-do="way7" data-way="${i}"><span>${icon(glyph)}</span><span>${title}<small>${sub}</small></span></button>`).join('')}
    </div></div>
    <section class="pl7-wrap pl7-moment" id="moment7">
      <div class="pl7-lesson">
        <div class="pl7-meta">${icon('book')}${t('Physics  /  Newton’s second law', 'الفيزياء  /  قانون نيوتن الثاني')}</div>
        <video id="snippet7" preload="none" controls playsinline src="${a.force || ''}" aria-label="${t('Two carts under the same net force, silent example', 'مثال صامت لعربتين تحت تأثير نفس القوة')}" poster="${a.forcePoster || ''}"></video>
        <button type="button" data-do="sample" class="pl7-question"><bdi dir="ltr">${icon('play')} 00:09</bdi> ${t('Why did the blue cart only go half as far?', 'ليش العربة الزرقاء قطعت نص المسافة؟')}</button>
        <div class="pl7-reply" id="reply7" hidden><strong>${t('Teacher’s reply', 'جواب المدرس')}</strong> ${t('It has twice the mass. With the same force, its acceleration is halved. Both start at rest and travel for the same time.', 'كتلتها ضعف كتلة الثانية. بنفس القوة، تسارعها يصير النص. العربتان بدأتا من السكون وتحركن لنفس المدة.')}</div>
      </div>
      <div class="pl7-info"><strong class="pl7-label">${icon('chat')}${t('Try a sample lesson', 'حصة تجريبية')}</strong>
        <h2>${t('Ask at the exact second.', 'سؤالك يوصل بنفس الثانية.')}</h2>
        <p>${t('Jump to the moment the two carts pull apart. See a sample reply, then change the mass yourself in the 3D lab.', 'اضغط على وقت السؤال حتى تشوف وين اختلفت حركة العربتين واقرأ جواب المدرس بالمثال. بعدها غير الكتلة بنفسك بالمختبر.')}</p>
        <div class="pl7-buttons">${go('sample', t('Show question at 00:09', 'شوف سؤال الثانية ٩'), 'pl7-primary', 'clock')}${go('tryLab', t('3D lab', 'مختبر 3D'), 'pl7-outline', 'spark')}</div>
      </div>
    </section>
    <section class="pl7-route" id="route7"><div class="pl7-wrap pl7-flow">
      <div class="pl7-info"><strong class="pl7-label">${icon('qr')}${t('How it works', 'شلون تشتغل؟')}</strong>
      <div class="pl7-chapters" role="group" aria-label="${t('Lesson stages', 'مراحل الحصة')}">${stations.map(([, title], i) => `<button type="button" data-do="stage7" data-way="${i}" aria-pressed="${!i}">${title}</button>`).join('')}</div>
      <div aria-live="polite">${stations.map(([, , , title, body], i) => `<div data-stage="${i}" ${i ? 'hidden' : ''}><h2>${title}</h2><p>${body}</p></div>`).join('')}</div>
      <div class="pl7-buttons">${cta}</div></div>
      <div class="pl7-still">${stations.map((x, i) => `<img alt="" loading="lazy" src="${x[5] || ''}" data-stage="${i}" ${i ? 'hidden' : ''}>`).join('')}</div>
    </div></section>
    <section class="pl7-wrap pl7-test"><div class="pl7-info"><strong class="pl7-label">${planet} Cosmo Hacks 2026</strong><h2>${t('What counts as catching up?', 'متى تنحسب الحصة معوضة؟')}</h2><p>${t('Noor missed physics. Try both teacher decisions and compare her attendance record. These are practice values. The field trial records real attempts separately.', 'نور غابت عن الفيزياء. جرب القرارين وشوف شنو يتغير بسجلها. هذا مثال تدريبي، والتجربة الميدانية تحفظ المحاولات الفعلية بشكل منفصل.')}</p>${go('field', t('Open field trial', 'افتح التجربة الميدانية'), 'pl7-outline', 'homework')}</div>
      <div class="pl7-report"><div>${icon('student')} ${t('Noor  /  Physics  /  Example', 'نور  /  الفيزياء  /  مثال')}</div><div class="pl7-metrics"><span><strong>1</strong>${t('Absent', 'غياب')}</span><span><strong id="recovered7">0</strong>${t('Caught up', 'تعويض')}</span></div>
      <div class="pl7-pick">${[t('Request revision', 'اطلب تعديل'), t('Approve answer', 'اعتمد الحل')].map((x, i) => go('decision7', x, '', '', `data-n="${i}" aria-pressed="${!i}"`)).join('')}</div>
      <div id="note7" aria-live="polite">${t('Awaiting revision. The absence stays on record.', 'بانتظار التعديل. الغياب يبقى مسجل.')}</div></div></section>
    <section class="pl7-faq pl7-wrap" id="answers7"><h2>${t('Questions about your class', 'أسئلة عن الصف')}</h2><div>${faqs.map(([q, b]) => `<details><summary>${q}${icon('plus')}</summary><p>${b}</p></details>`).join('')}</div></section>
    <div class="pl7-end"><div class="pl7-wrap">${wordmark}<div>${go('teacher', t('Teacher account', 'حساب مدرس'))}${go('student', t('Student account', 'حساب طالب'))}${go('help', t('Guide', 'دليل الاستخدام'))}</div>${go('login', t('Sign in', 'تسجيل الدخول'), 'pl7-primary')}</div></div>
    </main></div>`;
}
