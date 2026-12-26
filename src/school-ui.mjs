// Additional views share the same bilingual text, escaping and button helpers.
export function schoolUI(s, assets, tools) {
  const { t, e, bi, btn, icon, inp, submit, qr, teacherName, who } = tools;
  const { me, room: r, rooms = [] } = s;
  const local = (v) => (Array.isArray(v) ? v[s.lang === 'ar' ? 1 : 0] : v || '');
  const kind = (value) =>
    value === 'private' ? t('Private', 'أهلية') : value === 'public' ? t('Public', 'حكومية') : '';
  const title = (x) => bi(x.grade) + (x.section ? ' · ' + t('Section ', 'شعبة ') + bi(x.section) : '');
  const place = (x) => (x?.school ? bi(x.school) + ' · ' + kind(x.kind) : '');
  const schoolFields = (x = {}, disabled = false) => {
    const attrs = disabled ? ' disabled' : ' required';
    return `<div class="schoolFields">${inp('school', t('School name', 'اسم المدرسة'), 'maxlength="80" autocomplete="off" value="' + e(local(x.school)) + '"' + attrs, t('e.g. Horizon School', 'مثلاً، مدرسة الأفق'))}<label class="field">${t('School type', 'نوع المدرسة')}<select name="kind"${attrs}><option disabled value="" ${!x.kind ? 'selected' : ''}>${t('Choose type', 'اختار النوع')}</option><option value="public" ${x.kind === 'public' ? 'selected' : ''}>${kind('public')}</option><option value="private" ${x.kind === 'private' ? 'selected' : ''}>${kind('private')}</option></select></label></div>`;
  };
  function auth() {
    const reg = s.page === 'register',
      student = !!s.pending;
    const role = (key, label) =>
      `<label class="roleOption"><input type="radio" name="role" value="${key}" ${(key === 'student') === student ? 'checked' : ''}><span>${icon(key)}${label}</span></label>`;
    return `<main class="wrap entry authGrid paper"><section class="authBody">
   <nav class="tabs">${btn('login', t('Sign in', 'دخول'), reg ? 'tab' : 'tab active')}${btn('register', t('Create account', 'إنشاء حساب'), reg ? 'tab active' : 'tab')}</nav>
   <h1>${reg ? t('Create your account', 'سوّي حسابك') : t('Welcome back', 'حيّاك من جديد')}</h1>
   ${s.pending ? '<p class="callout">' + icon('qr') + ' ' + t('Join as a student with code', 'انضم كطالب برمز') + ' <bdi>' + e(s.pending) + '</bdi></p>' : ''}
   <form data-form="${s.page}" id="authForm">
   ${
     reg
       ? `<div class="roles" role="group" aria-label="${t('Account type', 'نوع الحساب')}">${role('teacher', t('Teacher', 'مدرّس'))}${role('student', t('Student', 'طالب'))}</div>
   ${inp('name', t('Display name', 'الاسم الظاهر'), 'required maxlength="48" autocomplete="nickname"', t('Your test nickname', 'اسم تجريبي'))}
   <div id="teacherFields" ${student ? 'hidden' : ''}>${schoolFields({}, student)}<small>${t('Add classes and sections in Settings after registration.', 'تضيف الصفوف والشُعب من الإعدادات بعد التسجيل.')}</small></div>
   <small id="studentHint" ${student ? '' : 'hidden'}>${t('Your teacher’s card supplies the school and section.', 'بطاقة المدرّس تحدّد مدرستك وصفّك وشعبتك.')}</small>`
       : ''
   }
   ${inp('username', t('Username', 'اسم المستخدم'), 'required maxlength="32" minlength="3" autocapitalize="none" spellcheck="false" autocomplete="username"', t('English letters or numbers', 'حروف إنكليزية أو أرقام'))}
   <div class="pwd"><label class="field">${t('Password', 'كلمة المرور')}<input id="pass" dir="ltr" type="password" name="password" required minlength="8" maxlength="128" placeholder="${t('8 or more characters', '٨ أحرف أو أكثر')}" autocomplete="${reg ? 'new-password' : 'current-password'}"></label>${btn('reveal', t('Show', 'إظهار'), 'reveal')}</div>
   <p role="alert" id="authError" class="inlineError" hidden></p>
   ${submit(reg ? t('Create account', 'إنشاء الحساب') : t('Sign in', 'تسجيل الدخول'), 'user')}
   </form>
   <small class="privacy">${t('For this preview, use fictional details and a test password.', 'للتجربة، استخدم بيانات وهمية وكلمة مرور خاصة بالفحص.')}</small>
   ${btn('home', t('Back to the demo', 'رجوع للتجربة'), 'link')}
   </section>
   <aside class="story"><div class="storyHead"><span>${icon('clock')} ${t('From the student’s desk', 'من مقعد الطالب')}</span>
   <h2>${t('A question, right where it happened.', 'سؤالك بنفس لحظة الشرح.')}</h2></div>
   <div class="storyStack">
   <div class="still"><img src="${assets.forcePoster}" alt="${t('Two carts under the same force', 'عربتان تحت تأثير نفس القوة')}"><div class="timeline" dir="ltr">${icon('play')}<span></span>00:09</div></div>
   <div class="bubble q"><b>${t('Omar', 'عمر')} <bdi>00:09</bdi></b><div>${t('Why did the second cart move less?', 'ليش العربة الثانية قطعت مسافة أقل؟')}</div></div>
   <div class="bubble a"><b>${icon('teacher')}${t('Ms. Mariam', 'أ. مريم')}</b><div>${t('Same force, twice the mass. Its acceleration is half as large.', 'نفس القوة، بس كتلتها ضعف الأولى. لهذا تسارعها صار النص.')}</div></div>
   </div><span class="storyFoot">${icon('qr')} ${t('Every section has its own class card.', 'لكل شعبة بطاقة خاصة بيها.')}</span></aside></main>`;
  }
  function settings() {
    const cards = rooms
      .map((x) => {
        const ref = 'data-code="' + e(x.code) + '"';
        return `<article class="paper classTile"><div class="tileTop"><span>${icon('book')} ${bi(x.subject)}</span><bdi class="miniCode">${e(x.code)}</bdi></div>
     <h2>${title(x)}</h2><p>${place(x)}</p>
     <div class="tileMetrics">${[
       [x.size, t('Students', 'الطلاب')],
       [x.total, t('Lessons', 'الحصص')],
       [x.waiting, t('Pending', 'بانتظارك')],
     ]
       .map(([n, k]) => `<div><b>${n ?? 0}</b><small>${k}</small></div>`)
       .join('')}</div>
     <div class="actions">${btn('chooseRoom', t('Open', 'فتح الصف'), 'main', 'book', ref)}${btn('share', t('Card', 'البطاقة'), 'outline', 'qr', ref)}${btn('editRoom', t('Edit', 'تعديل'), 'lite', 'edit', ref)}</div></article>`;
      })
      .join('');
    return `<div class="manage"><div class="manageHead">
   <div><p class="manageLabel">${icon('settings')} ${t('Teacher settings', 'إعدادات المدرّس')}</p><h1>${t('My classes', 'صفوفي')} <span>${rooms.length}</span></h1>
   <p>${me.school ? place(me) : t('Set up your school when creating a class.', 'حدّد مدرستك وأنت تضيف الصف.')}</p></div>
   <div class="actions">${btn('createRoom', t('New class', 'إضافة صف جديد'), 'main', 'plus')}${r ? btn('home', t('Back to class', 'رجوع للصف'), 'outline', 'book') : ''}</div></div>
   ${cards ? '<div class="classTiles">' + cards + '</div>' : `<section class="firstClass"><div><div class="over">${t('Your first classroom', 'صفّك الأول')}</div><h2>${t('Give each section a card of its own.', 'خلّي لكل شعبة بطاقتها.')}</h2><p>${t('Choose the school, grade, section and subject. New recordings and homework stay behind the same code.', 'حدّد المدرسة والصف والشعبة والمادة. كل حصة وواجب تنشره بعدين يبقى بنفس الرمز.')}</p>${btn('createRoom', t('Create first class', 'أنشئ أول صف'), 'lime', 'plus')}</div><div class="cardStack" aria-hidden="true"><div><img src="${assets.logo}" alt=""><b>${t('Grade 11 · A', 'الخامس العلمي · أ')}</b><i>${icon('qr')}</i></div></div></section>`}
   </div>`;
  }
  function editor(edit) {
    const item = edit ? s.selected : null;
    const defaults = item || r || me;
    const field = (key, label, n, ph) =>
      inp(key, label, 'required maxlength="' + n + '" value="' + e(local(item?.[key])) + '"', ph);
    return `<form data-form="${edit ? 'editRoom' : 'createRoom'}">${schoolFields(defaults)}
   <div class="gradeFields">${field('grade', t('Grade', 'الصف'), 42, t('Grade 11', 'الخامس العلمي'))}${field('section', t('Section', 'الشعبة'), 24, t('A', 'أ'))}</div>
   ${field('subject', t('Subject', 'المادة'), 54, t('Physics', 'الفيزياء'))}
   <p class="help">${icon('qr')} ${edit ? t('The card code, roster and existing lessons will stay the same.', 'يبقى نفس الرمز والطلاب والحصص بعد التعديل.') : t('A new card is issued for this section. You can change the school above.', 'راح تطلع بطاقة خاصة بهالشعبة. تگدر تغيّر المدرسة بالأعلى.')}</p>
   ${submit(edit ? t('Save changes', 'حفظ التعديلات') : t('Create class and card', 'إنشاء الصف والبطاقة'), 'qr')}</form>`;
  }
  function pass(x) {
    const copy = s.shared ? t('Copy link', 'نسخ الرابط') : t('Copy code', 'نسخ الرمز');
    return `<div class="pass branded"><div class="printLogo"><img class="passLogo" src="${assets.logo}" alt="PocketLesson"></div>
  <div class="schoolName">${place(x)}</div><h3>${title(x)}</h3><div class="passTitle">${bi(x.subject)} · ${teacherName(x)}</div>
  ${qr(x.code, false)}<bdi class="classCode">${e(x.code)}</bdi><p>${s.privateSite ? t('Private preview · ChatGPT', 'معاينة خاصة · ChatGPT') : s.shared ? t('Scan to join', 'امسح الرمز للانضمام') : t('Local demo · same browser', 'تجربة محلية · نفس المتصفّح')}</p></div>
  <p class="soft cardHint">${s.privateSite ? t('Only your ChatGPT account can open this preview. Sign in as a student here to test the code.', 'هالرابط خاص بحسابك على ChatGPT. جرّب الرمز بحساب طالب داخل المعاينة.') : s.shared ? t('Share only with your section. Use a reachable server address to scan from a phone.', 'وزّع الرمز على طلاب الشعبة فقط. للموبايل استخدم عنوان الخادم داخل الشبكة.') : t('Read this card in the same browser using the QR image option.', 'اختار صورة البطاقة بنفس المتصفّح حتى تنضم.')}</p>
  <div class="actions cardButtons">${btn('saveCard', t('Save card', 'حفظ البطاقة'), 'main', 'save')}${btn('print', t('Print', 'طباعة'), 'outline', 'print')}${btn('copy', copy, 'outline', 'copy')}${btn('download', t('QR only', 'الرمز فقط'), 'outline', 'qr')}</div><input id="copyval" dir="ltr" readonly hidden>`;
  }
  return { title, place, settings, auth, editor, pass, local };
}
