import { launchStudio } from './studio.mjs';
import { cartLab } from './lab.mjs';
import { totalsSheet } from './entry.mjs';
import { units } from './core.mjs';
import { makeSheet, readReturn, pilotSummary } from './handoff.mjs';
import { cardPDF } from './pdf-card.mjs';
import { csvTable, followUp } from './campus.mjs';
import { clipStore, clipType, clipLimit } from './media.mjs';
import { portable } from './local.mjs';
import { screens, inviteTarget, inviteCode, stamp, qrImage } from './ui.mjs';

export function init(assets, shared, privateSite = false) {
  const id = (n) => document.getElementById(n),
    root = id('app'),
    dialog = id('panel');
  const apiRoot = assets.classroomApi || '';
  const usesTicket = privateSite || Boolean(apiRoot);
  const tokenKey = apiRoot ? 'pocketlesson.d1.' + apiRoot : 'pl.profile';
  const params = new URLSearchParams(location.search);
  let memory;
  try {
    memory = window.localStorage;
  } catch {}
  let lang = privateSite || (navigator.language || '').startsWith('ar') ? 'ar' : 'en';
  try {
    lang = memory?.getItem('pl.language') || lang;
  } catch {}
  if (['en', 'ar'].includes(params.get('lang'))) lang = params.get('lang');
  const showFirst=assets.presentation||params.get('show')==='1';
  if(showFirst&&!params.has('lang'))lang='ar';
  let labStop=null, showing=false;
  const s = {
    lang,
    shared,
    cloud: Boolean(apiRoot),
    uploads: !apiRoot,
    privateSite,
    page: params.get('join')?'login':'welcome',
    member: '',
    selected: null,
    me: null,
    room: null,
    rooms: [],
    lesson: '',
    filter: false,
    modal: '',
    pending: inviteCode(params.get('join') || '').slice(0, 40),
  };
  const t = (a, b) => (s.lang === 'ar' ? b : a);
  let clipURL, imageURL, store;
  try {
    store = clipStore(globalThis.indexedDB);
  } catch {}
  let tab;
  try {
    tab = window.sessionStorage;
    tab?.setItem('pl.tabcheck', '1');
    tab?.removeItem('pl.tabcheck');
  } catch {
    tab = null;
  }
  const local = shared ? null : portable(memory, globalThis.crypto, store, tab);
  const payload = (code) =>
    code.startsWith('PLID:')
      ? code
      : shared
        ? inviteTarget(location.href, code)
        : 'PocketLesson:' + code;
  const qr = (code) => qrImage(payload(code), window.qrcode);
  let busy = false,
    notifyTimer = 0;
  const setLang = () => {
    document.documentElement.lang = s.lang === 'ar' ? 'ar-IQ' : 'en';
    document.documentElement.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = 'PocketLesson · ' + t('Classroom', 'صفّي');
  };
  function toast(msg, isError = false) {
    const el = id('toast');
    clearTimeout(notifyTimer);
    el.textContent = msg;
    el.classList.toggle('bad', isError);
    const target = dialog.open ? dialog : document.body;
    if (el.parentNode !== target) target.append(el);
    el.hidden = false;
    notifyTimer = setTimeout(
      () => {
        el.hidden = true;
      },
      isError ? 5400 : 2600,
    );
  }
  function errorMsg(err) {
    const messages = {
      wrongRole:['This account has another role. Sign in from Home and check My profile.', 'هذا المعرف مسجل بنوع حساب ثاني. ادخل من الرئيسية وافتح «حسابي» لتصحيح النوع.'],
      roleLocked:['A class is linked to your account. Use a separate account for the other role.', 'حسابك مرتبط بصف. استخدم حساب ثاني للنوع الآخر.'],
      noPad:['Local saving unavailable. Keep a copy of your notes.', 'الحفظ المحلي غير متاح. احتفظ بنسخة من ملاحظاتك.'],
      pickRole:['Choose your account type first.', 'اختار نوع حسابك أولا.'],
      expired: [
        'This return is for another lesson, was cancelled or was already accepted.',
        'هذا الحل لحصة ثانية أو تم إلغاء ملفه أو استلامه من قبل.',
      ],
      wrongReturn: [
        'Use a return QR photo or the saved answer file.',
        'اختار صورة رمز الحل أو ملف الجواب المحفوظ.',
      ],
      offline: [
        'Could not include the video. Check the recording and try again.',
        'ما كدرت أحفظ التسجيل. افحص الفيديو وجرب من جديد.',
      ],
      locked: [
        'Your teacher has closed enrollment. Ask them to reopen it.',
        'المدرّس مغلق الانضمام حالياً. اطلب منه يفتح الصف.',
      ],
      wrongID: ['This ID does not match anyone in this section.', 'هذه الهوية ما تخص طالب بهالشعبة.'],
      score: ['Use a whole mark from 0 to 10.', 'اكتب درجة صحيحة من صفر إلى ١٠.'],
      duplicate: [
        'This school, grade, section and subject are already listed.',
        'هذا الصف والشعبة والمادة مسجّلين بنفس المدرسة.',
      ],
      classFirst: ['Choose a class first.', 'اختار الصف أولاً.'],
      school: ['Choose public or private.', 'اختار نوع المدرسة حكومية أو أهلية.'],
      rate: ['Too many attempts. Try again in a minute.', 'محاولات كثيرة. انتظر دقيقة وجرب مرة ثانية.'],
      noUpload: ['Choose an included video or a direct link.', 'اختار فيديو مرفق أو رابط مباشر.'],
      server: [
        'Could not reach the class database. Please retry.',
        'تعذّر الوصول لقاعدة الصفوف. جرّب مرّة ثانية.',
      ],
      access: [
        'You can’t open that class. Check the account and card.',
        'ما عندك صلاحية لهذا الصف. تأكد من الحساب والبطاقة.',
      ],
      registered: [
        'Sign in with a student account to join this class.',
        'سجّل الدخول بحساب طالب للانضمام لهذا الصف.',
      ],
      auth: ['Session ended. Please sign in again.', 'انتهت الجلسة. سجّل من جديد.'],
      code: [
        'Class not found here. Check the code and use the same server or browser.',
        'ما لكينا الصف هنا. تأكد من الرمز واستخدم نفس الخادم أو نفس متصفّح المعاينة.',
      ],
      username: [
        'Use 3–32 English letters, numbers, dots, underscores or dashes. Start with a letter or number.',
        'اسم المستخدم من ٣ إلى ٣٢ حرف إنكليزي أو رقم، ويقبل النقطة والشرطة. ابدأ بحرف أو رقم.',
      ],
      login: ['Username or password is incorrect.', 'اسم المستخدم أو كلمة المرور غير صحيحة.'],
      password: ['Choose a password with 8–128 characters.', 'اختَر كلمة مرور من ٨ إلى ١٢٨ حرف.'],
      taken: ['That username is already taken.', 'اسم المستخدم مستعمل. جرّب اسماً آخر.'],
      video: [
        'Use a direct HTTPS link ending in .mp4 or .webm, or select an included video.',
        'استخدم رابط HTTPS مباشر ينتهي بـ .mp4 أو .webm أو اختَر فيديو مرفقاً.',
      ],
      date: ['Choose a valid date.', 'اختَر تاريخاً صحيحاً.'],
      stale: [
        'This changed elsewhere. Refresh to see the latest version.',
        'صار تحديث بصفحة ثانية. اضغط تحديث حتى تشوف آخر نسخة.',
      ],
      space: [
        'Storage unavailable or full. Open in a regular browser or choose an included clip.',
        'التخزين غير متاح أو ممتلئ. افتح بمتصفّح عادي أو اختَر فيديو مرفقاً.',
      ],
      clip: [
        'Choose a playable MP4 or WebM, up to 12 MiB.',
        'اختَر فيديو MP4 أو WebM يشتغل على جهازك بحجم أقصى ١٢ ميغابايت.',
      ],
      crypto: [
        'This viewer cannot create accounts. Use a full browser.',
        'العارض ما يدعم إنشاء حساب. افتح الملف بمتصفّح كامل.',
      ],
      submitted: [
        'Already submitted. Refresh to see its status.',
        'هذا الواجب تسلّم سابقاً. اضغط تحديث.',
      ],
      limit: ['The prototype limit was reached.', 'وصلت لحد النسخة التجريبية.'],
      rate: ['Wait a minute, then try again.', 'انتظر دقيقة وجرّب من جديد.'],
      qr: [
        'Choose a clear image of a PocketLesson class QR.',
        'اختَر صورة واضحة لرمز صف PocketLesson.',
      ],
      invalid: ['Check all required fields.', 'راجع الحقول المطلوبة، لا تتركها فارغة.'],
    };
    return t(
      ...(messages[err?.code] || [
        'Could not complete the action. Please retry.',
        'تعذّر إكمال العملية. جرّب مرة ثانية.',
      ]),
    );
  }
  let profileTicket = '';
  try {
    if (usesTicket) profileTicket = sessionStorage.getItem(tokenKey) || '';
  } catch {}
  const profileHeaders = () => ({
    'X-PocketLesson': '1',
    ...(usesTicket && profileTicket ? { 'X-PL-Profile': profileTicket } : {}),
  });
  async function request(op, data = {}, clip = null, quiet = false) {
    if (!shared) {
      const res = await local(op, data, clip);
      s.ready = true;
      return res;
    }
    const headers = profileHeaders();
    let body;
    if (clip) {
      body = new FormData();
      body.set('data', JSON.stringify(data));
      body.set('clip', clip);
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify({ op, data });
    }
    let response, reply;
    try {
      response = await fetch(apiRoot + '/api', { method: 'POST', headers, body, cache: 'no-store', redirect: 'error', credentials: apiRoot ? 'omit' : 'same-origin' });
      reply = await response.json();
      if (apiRoot && response.ok && (typeof reply !== 'object' || !reply || !Object.hasOwn(reply,'me'))) throw Error('Invalid classroom response');
    } catch {
      if (!quiet) s.ready = false;
      throw { code: 'server' };
    }
    if (!response.ok) {
      if (!quiet && (response.status >= 500 || reply.error === 'auth')) s.ready = false;
      throw { code: reply.error };
    }
    if (!quiet) s.ready = true;
    if (apiRoot && typeof reply.uploads === 'boolean') s.uploads = reply.uploads;
    if (usesTicket && !quiet && reply.profileTicket !== undefined) {
      profileTicket = reply.profileTicket;
      try {
        if (profileTicket) sessionStorage.setItem(tokenKey, profileTicket);
        else sessionStorage.removeItem(tokenKey);
      } catch {}
      delete reply.profileTicket;
    }
    return reply;
  }
  const current = () => s.room?.lessons.find((v) => v.id === s.lesson);
  function draw(at = 0) {
    const y = window.scrollY,
      old = id('video'),
      pos = old?.currentTime || 0;
    if (clipURL) {
      URL.revokeObjectURL(clipURL);
      clipURL = null;
    }
    setLang();
    root.innerHTML = screens(s, assets, qr).screen();
    const v = id('video');
    if (v) {
      const unavailable = () => {
        if (id('video') === v) id('mediaerr').hidden = false;
      };
      v.addEventListener('error', unavailable);
      if (v.error) unavailable();
      if ((!shared || usesTicket) && current()?.media === 'file') {
        const path = '/media/' + s.room.code + '/' + current().id;
        const lessonId = current().id;
        Promise.resolve()
          .then(async () => {
            if (!usesTicket) return store.get(lessonId);
            const res = await fetch(apiRoot + path, { headers: profileHeaders(), cache: 'no-store', redirect:'error' });
            if (!res.ok) throw Error('missing');
            return res.blob();
          })
          .then((blob) => {
            if (id('video') !== v) return;
            if (!blob) {
              unavailable();
              return;
            }
            clipURL = URL.createObjectURL(blob);
            v.src = clipURL;
            if (at === 'keep' && pos > 0) v.currentTime = pos;
          })
          .catch(() => {
            if (id('video') === v) unavailable();
          });
      }
      if (at === 'keep' && pos > 0) {
        try {
          v.currentTime = pos;
        } catch {}
      }
    }
    window.scrollTo(0, at === 'keep' ? y : 0);
  }
  function clearExport() {
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
    if (dialog.classList) dialog.classList.remove('exporting');
  }
  function close() {
    labStop?.();labStop=null;
    clearExport();
    if (id('toast').parentNode === dialog) document.body.append(id('toast'));
    id('toast').hidden = true;
    s.incoming = null;
    id('preview8')?.pause();
    s.modal = '';
    dialog.close();
  }
  function open(name) {
    clearExport();
    if (id('toast').parentNode === dialog) document.body.append(id('toast'));
    id('toast').hidden = true;
    s.modal = name;
    dialog.dataset.mode = name;
    dialog.innerHTML = screens(s, assets, qr).modal();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  let actionId = 0;
  async function guarded(fn) {
    if (busy) return;
    busy = true;
    actionId++;
    if (id('authError')) id('authError').hidden = true;
    document.body.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch (err) {
      if (err?.code === 'auth') {
        s.me = null;
        s.room = null;
        s.lesson = '';
        s.rooms = [];
        close();
        draw();
      }
      if (!s.ready && shared && id('dbstatus')) {
        id('dbstatus').classList.add('notReady');
        id('dbstatus').textContent = t(
          'Connection lost. Tap to retry.',
          'انقطع الاتصال. اضغط للمحاولة مجدداً.',
        );
      }
      const error = id('authError');
      if (error) {
        error.textContent = errorMsg(err);
        error.hidden = false;
      } else toast(errorMsg(err), true);
    } finally {
      busy = false;
      document.body.removeAttribute('aria-busy');
    }
  }
  function markKey(){
    return ['pl.marks.v1',apiRoot||'local',s.me.id,s.room.code].join(':');
  }
  function apply(data) {
    s.me = data.me;
    if (typeof data.profileEdit === 'boolean') s.profileEdit = data.profileEdit;
    if(!s.me) {s.practice='';s.workFilter='all';s.pad=null;}
    s.room = data.room || null;
    s.rooms = data.rooms || [];
    s.volatile = data.volatile;
    s.marks={};
    if(s.room && s.me){
      try{
        const marks=JSON.parse(memory?.getItem(markKey())||'{}');
        for(const l of s.room.lessons){
          const pos=marks[l.id];
          if(Number.isSafeInteger(pos)&&pos>=0&&pos<=43200)s.marks[l.id]=pos;
        }
      }catch{}
    }
    if (!current()) s.lesson = '';
  }
  async function signed(result) {
    s.page = result.me ? (s.afterLogin==='field'?'field':'') : 'welcome';
    s.afterLogin='';s.roleChoice='';
    apply(result);
    s.lesson = '';
    s.filter = false;
    close();
    if (s.pending && s.me?.role === 'teacher') {
      s.pending = '';
      cleanLocation();
      draw();
      toast(t('Use a student account to join a class.', 'للانضمام للصف استعمل حساب طالب.'), true);
      return;
    }
    if (s.pending && s.me?.role === 'student') {
      const code = s.pending;
      try {
        apply(await request('join', { code }));
        s.pending = '';
        cleanLocation();
      } catch (err) {
        draw();
        if (s.room) open('join');
        throw err;
      }
    }
    draw();
  }
  function cleanLocation() {
    if (!params.has('join') && !params.has('sample')) return;
    try {
      history.replaceState(null, '', location.pathname);
    } catch {}
  }
  function updateLesson(data) {
    apply(data);
    // Refresh counts without discarding the teacher's unfinished feedback.
    const drafts = [...root.querySelectorAll('form[data-form]')].map((f) => [
      f.dataset,
      { ...Object.fromEntries(new FormData(f)) },
    ]);
    draw('keep');
    for (const f of root.querySelectorAll('form[data-form]')) {
      const row = drafts.find(([d]) =>
        ['form', 'student', 'question', 'attempt'].every((k) => d[k] === f.dataset[k]),
      );
      if (row)
        for (const [name, value] of Object.entries(row[1])) {
          const el = f.elements.namedItem(name);
          if (el && typeof value === 'string') el.value = value;
        }
    }
  }
  async function downloadLesson(student, issue, measure = false) {
    const l = current(),
      old = l.tickets?.[student],
      w = l.work[student];
    if (
      issue &&
      old &&
      !window.confirm(
        t('Cancel the earlier file and issue a new one?', 'تلغي الملف السابق وتصدر ملف جديد؟'),
      )
    )
      return;
    if (issue && measure && w) throw { code: 'invalid' };
    let video = Object.hasOwn(units, l.media) ? assets[l.media] : '';
    if (l.media === 'file') {
      try {
        let blob;
        if (!shared) blob = await store.get(l.id);
        else {
          const result = await fetch(apiRoot + '/media/' + (usesTicket ? s.room.code + '/' : '') + l.id, {
            redirect:'error',
            headers: profileHeaders(),
            cache: 'no-store',
          });
          if (!result.ok) throw Error();
          blob = await result.blob();
        }
        if (!blob?.size) throw Error();
        const type = clipType(new Uint8Array(await blob.slice(0, 16).arrayBuffer()));
        video = await new Promise((ok, fail) => {
          const reader = new FileReader();
          reader.onerror = fail;
          reader.onload = () => ok(reader.result);
          reader.readAsDataURL(blob.slice(0, blob.size, type));
        });
      } catch {
        throw { code: 'offline' };
      }
    }
    if (issue)
      updateLesson(
        await request('issue', {
          code: s.room.code,
          lesson: l.id,
          student,
          measure,
          previous: old?.serial || '',
        }),
      );
    const ticket = current().tickets?.[student];
    if (!ticket) throw { code: 'expired' };
    const html = makeSheet(l, { ...ticket, feedback: w?.feedback }, video, assets, s.lang === 'ar');
    open('handoff');
    saveFile(
      new Blob([html], { type: 'text/html;charset=utf-8' }),
      'PocketLesson-' + s.room.passes[student].slice(-4) + '.html',
    );
    toast(t('File prepared. Use Save again if needed.', 'الملف جاهز، تگدر تحفظه مجددا.'));
  }
  function present(step=0){
    if(showing)return;
    id('video')?.pause?.();
    id('snippet7')?.pause?.();
    showing=true;
    launchStudio(assets,s.lang,step,(destination)=>{
      showing=false;
      if(params.has('show')&&!s.pending&&location.protocol!=='file:'){
        try{const u=new URL(location.href);u.searchParams.delete('show');history.replaceState(null,'',u.href)}catch{}
      }
      if(destination && !s.me){
        if(destination==='field')s.page='field';
        else if(destination==='teacher'||destination==='student'){s.roleChoice=destination;s.page='register'}
        else s.page=s.pending?'login':'welcome';
        draw();
      }else if(destination==='field'&&s.me)guarded(()=>act({dataset:{do:'field'}}));
    });
  }
  const padKey=()=>['pl.draft.v1',apiRoot||'local',s.me.id,s.me.role].join(':');
  function storePad(data) {
    try{
      if(!memory)throw Error();
      if(data)memory.setItem(padKey(),JSON.stringify(data));
      else memory.removeItem(padKey());
      s.pad=data;
    }catch{throw {code:'noPad'}}
  }
  async function act(button) {
    const op = button.dataset.do;
    id('more8')?.removeAttribute('open');
    if(!s.me && s.page==='welcome'){
      const menu = id('links7');
      if(op==='menu7'){
        button.setAttribute('aria-expanded',String(menu.classList.toggle('is-open')));
        return;
      }
      if(menu){
        menu.classList.remove('is-open');
        root.querySelector('.pl7-menu').setAttribute('aria-expanded','false');
      }
      const scrollTo7=(target)=>{
        const el=id(target);
        if(!el)return;
        el.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      };
      if(op==='section'){scrollTo7(button.dataset.anchor);return}
      if(op==='stage7'||op==='way7'){
        const v=button.dataset.way;
        for(const node of root.querySelectorAll('[data-stage]'))node.hidden=node.dataset.stage!==v;
        for(const tab of root.querySelectorAll('[data-do="stage7"]'))tab.setAttribute('aria-pressed',String(tab.dataset.way===v));
        if(op==='way7')scrollTo7('route7');
        return;
      }
      if(op==='decision7'){
        const yes=button.dataset.n==='1';
        const sample=followUp({lessons:[{attendance:'absent',mine:{state:yes?'done':'revise'}}]});
        for(const b of root.querySelectorAll('[data-do="decision7"]'))b.setAttribute('aria-pressed',String(b===button));
        id('recovered7').textContent=String(sample.recovered);
        id('note7').textContent=yes?t('Lesson caught up. The original absence is unchanged.','تعوضت الحصة وبقي الغياب مسجل.'):t('Awaiting revision. The absence stays on record.','بانتظار التعديل. الغياب يبقى مسجل.');
        return;
      }
      if(op==='sample'){
        const clip=id('snippet7');
        clip.pause();
        const seek=()=>{clip.currentTime=9};
        if(clip.readyState>=1)seek();
        else{clip.addEventListener('loadedmetadata',seek,{once:true});clip.load()}
        id('reply7').hidden=false;
        scrollTo7('snippet7');
        return;
      }
      if(op==='tryLab'){
        id('snippet7').pause();open('physics');labStop=cartLab(id('lab6'),t);return;
      }
    }
    if(op==='tour'||op==='trialTour'){present(op==='trialTour'?6:0);return}
    if(op==='teacher'||op==='student'||op==='trialLogin'){
      s.afterLogin=op==='trialLogin'?'field':'';
      close();s.page=op==='trialLogin'?'login':'register';s.roleChoice=op==='student'?'student':'teacher';
      draw();return;
    }
    if(op==='physics'&&current()?.media==='force'){
      id('video')?.pause?.();open('physics');labStop=cartLab(id('lab6'),t);return;
    }
    if(op==='shareCurrent'&&s.room&&s.me?.role==='teacher'){s.selected=s.room;open('share');return}
    if(op==='trialTotals'&&s.room&&s.me?.role==='teacher'){
      saveFile(new Blob([totalsSheet(s.room.lessons)],{type:'text/csv;charset=utf-8'}),'PocketLesson-class.csv');return;
    }
    if(['trialIssue','trialRead','trialReview'].includes(op)&&s.me?.role==='teacher'&&s.room){
      apply(await request('state',{code:s.room.code}));
      s.lesson=button.dataset.lesson;
      if(!current()){s.lesson='';throw {code:'lesson'}}
      s.page='';draw();if(op!=='trialReview')open(op==='trialRead'?'pilot':'handoff');
      else root.querySelector('form[data-form="review"]')?.scrollIntoView?.({block:'center'});
      return;
    }
    if (op === 'example') {
      const f = button.closest('form'),
        fields = f.elements;
      if (
        (fields.title.value || fields.task.value || fields.body.value) &&
        !window.confirm(t('Replace the text with the sample?', 'تبدل النص بالمثال؟'))
      )
        return;
      const name = Object.hasOwn(units, fields.media.value) ? fields.media.value : 'force';
      fields.media.value = name;
      fields.media.dispatchEvent(new Event('change', { bubbles: true }));
      for (const field of ['title', 'body', 'task'])
        fields[field].value = units[name][field][s.lang === 'ar' ? 1 : 0];
      return;
    }
    if (op === 'handoff' || op === 'pilot') {
      apply(await request('state', { code: s.room.code }));
      open(op);
      return;
    }
    if (op === 'again') {
      await downloadLesson(button.dataset.member, false);
      return;
    }
    if (op === 'revoke') {
      const student = button.dataset.member,
        serial = current().tickets[student]?.serial;
      if (!window.confirm(t('Stop accepting this file?', 'تلغي استلام هذا الملف؟'))) return;
      updateLesson(await request('revoke', { student, serial, code: s.room.code, lesson: s.lesson }));
      open('handoff');
      return;
    }
    if (op === 'pilotCSV') {
      const m = pilotSummary(current());
      saveFile(
        new Blob([csvTable([Object.keys(m), Object.values(m)])], { type: 'text/csv;charset=utf-8' }),
        'PocketLesson-trial.csv',
      );
      return;
    }
    const unsent = Array.from(root.querySelectorAll('textarea')).some(
      (box) => box.value.trim() !== box.defaultValue.trim(),
    );
    if (unsent && ['lang', 'field', 'home', 'refresh', 'settings', 'logout', 'chooseRoom', 'queue', 'profile', 'classes8'].includes(op)) {
      if (
        !window.confirm(
          t('Leave without sending your draft?', 'تريد تغادر بدون ما ترسل النص اللي كتبته؟'),
        )
      )
        return;
    }
    if (op==='anyRole8') {s.roleChoice='';s.afterLogin='';draw();return}
    if (['queue','profile','classes8'].includes(op) && s.me) {
      s.page=op;s.lesson='';s.filter=false;s.workFilter='all';close();draw();return;
    }
    if(op==='workFilter'){
      s.workFilter=button.dataset.value;draw('keep');return;
    }
    if(['mark8','unmark8','recall8'].includes(op) && current()){
      const video=id('video'), lesson=current().id;
      if(op==='recall8'){
        if(Number.isInteger(s.marks[lesson])){
          video.currentTime=s.marks[lesson];
          video.scrollIntoView({block:'center'});
          await video.play().catch(()=>{});
        }
        return;
      }
      if(op==='mark8' && (!video.readyState||video.error))throw {code:'clip'};
      const next={...s.marks};
      if(op==='mark8')next[lesson]=Math.floor(video.currentTime);
      else delete next[lesson];
      try{memory.setItem(markKey(),JSON.stringify(next))}catch{throw {code:'noPad'}}
      s.marks=next;
      id('saved8').hidden=op==='unmark8';
      id('second8').textContent=stamp(next[lesson]||0);
      toast(op==='mark8'?t('Moment saved','انحفظت اللحظة'):t('Marker removed','شلت علامة المراجعة'));
      return;
    }
    if(op==='notes8' && s.me){
      s.pad=null;
      try {s.pad=JSON.parse(memory?.getItem(padKey())||'null')} catch{}
      open('notes8');return;
    }
    if(op==='clearPad8'){
      if(window.confirm(t('Clear this saved draft?', 'تمسح المسودة المحفوظة؟'))){storePad(null);open('notes8')}
      return;
    }
    if(op==='usePad8' && s.room && s.me?.role==='teacher'){
      const data=Object.fromEntries(new FormData(button.closest('form')));
      storePad(data);open('new');
      const f=dialog.querySelector('form[data-form="publish"]');
      for(const k of ['title','body','task'])f.elements[k].value=data[k];
      f.elements.media.value='url';
      f.elements.media.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    if(op==='practice8'){
      s.practice=button.dataset.unit==='speed'?'speed':'force';
      open('practice');return;
    }
    if(op==='answer8'){
      const ok=button.dataset.answer==='yes';
      for(const option of dialog.querySelectorAll('[data-do="answer8"]')) {
        option.setAttribute('aria-pressed',String(option===button));
      }
      id('hint8').hidden=ok;id('correct8').hidden=!ok;
      return;
    }
    if(op==='lab8'){
      id('preview8')?.pause();open('physics');labStop=cartLab(id('lab6'),t);return;
    }
    if(op==='template8' && s.me?.role==='teacher' && s.room){
      const unit=button.dataset.unit==='speed'?'speed':'force';
      open('new');
      const publish=dialog.querySelector('form[data-form="publish"]');
      publish.elements.media.value=unit;
      for(const field of ['title','body','task']) publish.elements[field].value=units[unit][field][s.lang==='ar'?1:0];
      return;
    }
    if(op==='field'){
      if(s.me) apply(await request('state',{code:s.room?.code}));
      s.page='field';s.lesson='';s.filter=false;close();draw();return;
    }
    if (op === 'register' || op === 'login' || op === 'settings') {
      if (op === 'settings' && s.me?.role === 'teacher')
        apply(await request('state', { code: s.room?.code }));
      s.page = op;
      s.lesson = '';
      s.filter = false;
      close();
      draw();
      return;
    }
    if (op === 'reveal') {
      const input = id('pass');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? t('Hide', 'إخفاء') : t('Show', 'إظهار');
      return;
    }
    if (op === 'chooseRoom') {
      apply(await request('state', { code: button.dataset.code }));
      s.page = '';
      s.lesson = '';
      s.filter = false;
      draw();
      return;
    }
    if (['help', 'roster', 'identity', 'report', 'attendance'].includes(op)) {
      if (op === 'identity') s.member = button.dataset.member || s.me.id;
      if (op === 'roster' || op === 'report' || op === 'attendance')
        apply(await request('state', { code: s.room.code }));
      open(op);
      return;
    }
    if (op === 'gate') {
      apply(await request('enrollment', { code: s.room.code, locked: !s.room.locked }));
      draw('keep');
      open('roster');
      return;
    }
    if (op === 'allHere') {
      for (const field of dialog.querySelectorAll('.rollRow select')) field.value = 'present';
      return;
    }
    if (op === 'csv') {
      saveFile(
        new Blob([csvTable(screens(s, assets, qr).reportData())], { type: 'text/csv;charset=utf-8' }),
        'PocketLesson-report.csv',
      );
      return;
    }
    if (['createRoom', 'editRoom', 'join', 'share', 'new'].includes(op)) {
      s.selected = button.dataset.code ? s.rooms.find((r) => r.code === button.dataset.code) : s.room;
      open(op);
      return;
    }
    if (op === 'lang') {
      const previous = id('authForm');
      const saved = previous?.elements ? ['name','school','kind','username'].map(k=>[k,previous.elements.namedItem(k)?.value]) : [];
      s.lang = s.lang === 'ar' ? 'en' : 'ar';
      try {
        memory?.setItem('pl.language', s.lang);
      } catch {}
      draw('keep');
      for(const [k,v] of saved) if(v && id('authForm')?.elements?.namedItem(k)) id('authForm').elements.namedItem(k).value=v;
      return;
    }
    if (op === 'clearInvite') {
      s.pending = '';
      cleanLocation();
      draw();
      return;
    }
    if (op === 'home') {
      s.page = s.me ? '' : s.pending?'login':'welcome';s.afterLogin='';s.roleChoice='';
      s.filter = false;
      s.lesson = '';
      draw();
      return;
    }
    if (op === 'close') {
      close();
      return;
    }
    if (op === 'logout') {
      id('printStage')?.remove();
      s.selected = null;
      s.member = '';
      s.pending = '';
      cleanLocation();
      await signed(await request('logout'));
      return;
    }
    if (op === 'retry') {
      const result = await request('state');
      if (result.me) await signed(result);
      else {
        apply(result);
        draw();
      }
      return;
    }
    if (op === 'refresh') {
      apply(await request('state', { code: s.room?.code }));
      draw('keep');
      toast(t('Up to date', 'تم التحديث'));
      return;
    }
    if (op === 'filter') {
      s.filter = !s.filter;
      draw('keep');
      return;
    }
    if (op === 'lesson') {
      s.page='';
      s.lesson = button.dataset.id;
      draw();
      return;
    }
    if (['print', 'printMine', 'printAll', 'sheet', 'printClass'].includes(op)) {
      if (op === 'printMine') s.member = button.dataset.member || s.me.id;
      if (op === 'printClass')
        s.selected = button.dataset.code ? s.rooms.find((r) => r.code === button.dataset.code) : s.room;
      await printDocument(op);
      return;
    }
    if (op === 'backToCard') {
      open(s.modal === 'identity' ? 'identity' : 'share');
      return;
    }
    if (op === 'download' || op === 'saveCard' || op === 'pdf') {
      const own = s.modal === 'identity';
      const chosen = own ? s.room : s.selected || s.room;
      const full = op !== 'download';
      const member = own
        ? s.me.role === 'teacher'
          ? { name: chosen.members[s.member], id: chosen.passes[s.member] }
          : { name: s.me.name, id: chosen.pass }
        : null;
      const serial = own ? member.id : chosen.code;
      const code = window.qrcode(0, 'M');
      code.addData(payload(own ? 'PLID:' + member.id : chosen.code));
      code.make();
      const n = code.getModuleCount();
      const matrix = document.createElement('canvas');
      matrix.width = matrix.height = (n + 8) * 24;
      const pen = matrix.getContext('2d');
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, matrix.width, matrix.height);
      pen.fillStyle = '#000';
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
          if (code.isDark(y, x)) pen.fillRect((x + 4) * 24, (y + 4) * 24, 24, 24);
      const canvas = full ? await renderCard(chosen, matrix, member) : matrix;
      if (op === 'pdf') {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.98));
        if (!blob) throw Error('JPEG');
        const pdf = cardPDF(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height);
        saveFile(pdf, 'PocketLesson-' + (own ? 'ID-' : 'Card-') + serial + '.pdf');
        return;
      }
      const file = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!file) throw Error('PNG');
      if (!dialog.open) return;
      clearExport();
      imageURL = URL.createObjectURL(file);
      const preview = document.createElement('section');
      preview.className = 'cardPreview';
      const image = new Image();
      image.src = imageURL;
      image.alt =
        (own ? t('Student ID ', 'هوية الطالب ') : full ? t('Class card ', 'بطاقة الصف ') : 'QR ') +
        serial;
      const note = document.createElement('p');
      note.className = 'soft';
      note.textContent = t(
        'On a phone you can also press and hold the image to save it.',
        'بالموبايل تگدر هم تحفظ الصورة بالضغط المطوّل عليها.',
      );
      const link = document.createElement('a');
      link.download = 'PocketLesson-' + (own ? 'ID-' : full ? 'Card-' : 'QR-') + serial + '.png';
      link.href = imageURL;
      link.textContent = t('Download PNG', 'تنزيل الصورة');
      link.className = 'btn main';
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn outline';
      back.dataset.do = 'backToCard';
      back.textContent = t('Back to card', 'رجوع للبطاقة');
      preview.append(image, note, link, back);
      dialog.append(preview);
      dialog.classList.add('exporting');
      dialog.scrollTop = 0;
      link.focus({ preventScroll: true });
      return;
    }
    if (op === 'copy') {
      const code = (s.selected || s.room).code;
      const target = shared ? inviteTarget(location.href, code) : code;
      try {
        await navigator.clipboard.writeText(target);
        toast(t('Copied', 'تم النسخ'));
      } catch {
        const box = id('copyval');
        box.hidden = false;
        box.value = target;
        box.focus();
        box.select();
        toast(t('Select and copy this text', 'حدّد النص وانسخه'));
      }
      return;
    }
    const video = id('video');
    if (op === 'jump') {
      video.pause();
      video.currentTime = Number(button.dataset.sec);
      video.scrollIntoView({ block: 'center' });
      try {
        await video.play();
      } catch {}
      return;
    }
    if (op === 'pin') {
      video.pause();
      const ask = id('ask');
      const second = Math.floor(video.currentTime || 0);
      ask.dataset.second = String(second);
      ask.hidden = false;
      id('time').textContent = t('Question at ', 'سؤالك عند ') + stamp(second);
      ask.querySelector('textarea').focus();
      ask.scrollIntoView({ block: 'center' });
      return;
    }
  }
  function saveFile(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    const url = link.href;
    (dialog.open ? dialog : document.body).append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function printDocument(op) {
    id('printStage')?.remove();
    const sheet = document.createElement('section');
    sheet.id = 'printStage';
    sheet.innerHTML = screens(s, assets, qr).printBody(op);
    document.body.append(sheet);
    try {
      await Promise.all([...sheet.querySelectorAll('img')].map((im) => im.decode().catch(() => {})));
      await document.fonts.ready;
      if (typeof window.print !== 'function') throw Error('print');
      const cleanup = () => {
        sheet.remove();
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      setTimeout(cleanup, 90000);
      window.print();
    } catch (err) {
      sheet.remove();
      toast(
        t(
          'Open this page in a browser to print, or save the card as a PDF.',
          'افتح الصفحة بالمتصفّح للطباعة، أو نزّل البطاقة بصيغة PDF.',
        ),
        true,
      );
    }
  }
  async function renderCard(x, matrix, member) {
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1660;
    const g = canvas.getContext('2d');
    const ar = s.lang === 'ar',
      local = (v) => (Array.isArray(v) ? v[ar ? 1 : 0] : v);
    const rect = (color, x, y, w, h, r = 0) => {
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fill();
    };
    const text = (value, y, size, color = '#005953', weight = 700, max = 1020) => {
      g.textAlign = 'center';
      g.direction = ar ? 'rtl' : 'ltr';
      g.fillStyle = color;
      g.font = weight + ' ' + size + 'px Manrope,Noto,sans-serif';
      g.fillText(value, 600, y, max);
    };
    rect('#005953', 0, 0, 1200, 1660);
    rect('#CEF478', 0, 0, 1200, 27);
    rect('#FFFFFF', 48, 55, 1104, 1548, 56);
    const logo = new Image();
    logo.src = assets.logo;
    await logo.decode();
    g.drawImage(logo, 282, 109, 636, (636 * logo.naturalHeight) / logo.naturalWidth);
    const type =
      x.kind === 'public' ? t('Public', 'حكومية') : x.kind === 'private' ? t('Private', 'أهلية') : '';
    text([local(x.school), type].filter(Boolean).join(' · '), 354, 49, '#365f59', 600);
    text(
      [local(x.grade), x.section ? t('Section ', 'شعبة ') + local(x.section) : '']
        .filter(Boolean)
        .join(' · '),
      458,
      64,
    );
    text(local(x.subject) + ' · ' + (member ? member.name : x.teacher), 544, 43);
    const modules = matrix.width / 24,
      side = Math.floor(800 / modules) * modules;
    g.imageSmoothingEnabled = false;
    g.drawImage(matrix, Math.floor((1200 - side) / 2), Math.floor(950 - side / 2), side, side);
    rect('#CEF478', 231, 1350, 738, 110, 51);
    text(member ? member.id : x.code, 1428, 60);
    text(
      member
        ? t('Student ID · ' + x.teacher, 'هوية الطالب · ' + x.teacher)
        : privateSite
          ? t('Private preview · ChatGPT', 'معاينة خاصة · ChatGPT')
          : shared
            ? t('Scan to join the class', 'امسح الرمز للانضمام إلى الصف')
            : t('Local card · use the same browser', 'بطاقة محلية · استخدم نفس المتصفّح'),
      1542,
      39,
      '#365f59',
      600,
    );
    return canvas;
  }
  async function onSubmit(form) {
    const op = form.dataset.form,
      d = Object.fromEntries(new FormData(form));
    if (['register', 'login'].includes(op)) {
      const expected = s.pending ? 'student' : s.roleChoice;
      if (op==='register' && (!['student','teacher'].includes(d.role) || (expected && expected!==d.role))) throw {code:'pickRole'};
      if(op==='login' && expected) d.expectedRole=expected;
      const result=await request(op,d);
      const wanted=op==='register'?d.role:expected;
      if(wanted && result.me?.role!==wanted){
        await request('logout');
        throw {code:'wrongRole'};
      }
      await signed(result);
      return;
    }
    if(op==='notes8'){
      storePad(d);close();toast(t('Notes saved on this device','انحفظت الملاحظات على جهازك'));return;
    }
    if (op === 'profile') {
      const previous=s.room?.code;
      const result=await request('profile',d);
      const changed=s.me.role!==result.me.role;
      apply(result);
      s.selected=null;s.lesson='';s.member='';s.filter=false;s.workFilter='all';
      s.page=changed?'':'profile';
      if(previous && s.room?.code!==previous && s.rooms.some(c=>c.code===previous)){
        try{apply(await request('state',{code:previous}))}catch{draw();toast(t('Profile saved. Refresh your class.','تم حفظ الحساب. حدث صفك.'),true);return}
      }
      draw();
      toast(t('Profile saved. Sign in with @','حفظنا حسابك. معرف الدخول ')+s.me.username);
      return;
    }
    if (op === 'issue') {
      await downloadLesson(d.student, true, d.measure === 'on');
      return;
    }
    if (op === 'returnWork') {
      if (!s.incoming) throw { code: 'expired' };
      const a = s.incoming;
      const data = await request('returnWork', {
        ...a,
        helped: d.support === 'yes',
        code: s.room.code,
        lesson: s.lesson,
      });
      s.incoming = null;
      close();
      updateLesson(data);
      toast(t('Received. Review the answer below.', 'استلمت الحل، راجعه بالأسفل.'));
      root
        .querySelector('form[data-form="review"]')
        ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (op === 'attendance') {
      apply(
        await request(op, {
          code: s.room.code,
          lesson: s.lesson,
          records: d,
          version: Number(form.dataset.version),
        }),
      );
      close();
      draw('keep');
      toast(t('Attendance saved', 'تم حفظ الحضور'));
      return;
    }
    if (op === 'join') {
      const code = inviteCode(d.join);
      if (!code) throw { code: 'code' };
      if (!s.me) {
        s.pending = code;
        s.page = 'login';
        close();
        draw();
        return;
      }
      apply(await request('join', { code }));
      s.pending = '';s.page='';
      s.filter = false;
      s.lesson = '';
      cleanLocation();
      close();
      draw();
      toast(t('Class opened', 'انفتح الصف'));
      return;
    }
    if (['createRoom', 'editRoom'].includes(op)) {
      const edit = op === 'editRoom';
      apply(await request(op, { ...d, ...(edit ? { code: s.selected.code } : {}) }));
      close();
      s.page = '';
      s.lesson = '';
      s.filter = false;
      s.selected = s.room;
      draw();
      open('share');
      return;
    }
    let clip = null;
    if (op === 'publish') {
      d.shelves = new FormData(form).getAll('shelf');
      delete d.shelf;
      if (!d.shelves.length) {
        toast(t('Choose at least one collection.', 'اختار قسم واحد على الأقل.'));
        form.querySelector('[name=shelf]').focus();
        return;
      }
      if (d.media === 'url') d.media = d.url;
      if (d.media === 'file') {
        clip = d.recording;
        if (!clip?.size || clip.size > clipLimit) throw { code: 'clip' };
        clipType(new Uint8Array(await clip.slice(0, 16).arrayBuffer()));
        const source = URL.createObjectURL(clip);
        try {
          await new Promise((resolve, reject) => {
            const test = document.createElement('video');
            const timer = setTimeout(() => reject({ code: 'clip' }), 12000);
            test.onloadedmetadata = () => {
              clearTimeout(timer);
              if (test.videoWidth) resolve();
              else reject({ code: 'clip' });
            };
            test.onerror = () => {
              clearTimeout(timer);
              reject({ code: 'clip' });
            };
            test.preload = 'metadata';
            test.src = source;
          });
        } finally {
          URL.revokeObjectURL(source);
        }
      }
      delete d.recording;
      delete d.url;
    }
    if (op === 'ask') d.second = Number(form.dataset.second);
    if (op === 'review') {
      d.attempt = Number(form.dataset.attempt);
      d.student = form.dataset.student;
    }
    if (op === 'reply') d.question = form.dataset.question;
    // A reply should not discard an unsent assignment, or a draft for a different student.
    const draftKey = (f) =>
      [f.dataset.form, f.dataset.student, f.dataset.question, f.dataset.attempt].join(':');
    const drafts = new Map();
    for (const other of root.querySelectorAll('form[data-form]')) {
      if (other === form) continue;
      const box = other.querySelector('textarea');
      if (box && box.value !== box.defaultValue)
        drafts.set(draftKey(other), {
          text: box.value,
          decision: other.querySelector('select')?.value,
          second: other.dataset.second,
        });
    }
    apply(await request(op, { ...d, code: s.room.code, lesson: s.lesson }, clip));
    close();
    if (op === 'publish') {
      s.page='';s.filter = false;
      s.lesson = s.room.lessons[0].id;
    }
    draw(op === 'publish' ? 0 : 'keep');
    for (const other of root.querySelectorAll('form[data-form]')) {
      const draft = drafts.get(draftKey(other));
      if (!draft) continue;
      other.querySelector('textarea').value = draft.text;
      if (draft.decision) other.querySelector('select').value = draft.decision;
      if (draft.second !== undefined) {
        other.hidden = false;
        other.dataset.second = draft.second;
        id('time').textContent = t('Question at ', 'سؤالك عند ') + stamp(Number(draft.second));
      }
    }
    const notices = {
      publish: ['Published on the same class card', 'نُشرت الحصة على نفس البطاقة'],
      submit: ['Homework submitted', 'تم تسليم الواجب'],
      review: ['Feedback sent', 'وصل التصحيح للطالب'],
      ask: ['Question sent with its timestamp', 'وصل سؤالك ويّا وقت المقطع'],
      reply: ['Reply sent', 'تم إرسال الرد'],
    };
    toast(t(...notices[op]));
  }
  async function readPhoto(input) {
    const f = input.files[0];
    if (!f) return;
    input.value = '';
    try {
      if (input.id === 'scanReturn' && /\.json$/i.test(f.name)) {
        if (f.size > 24000) throw { code: 'wrongReturn' };
        let raw;
        try {
          raw = JSON.parse(await f.text()).pocketlesson;
        } catch {
          throw { code: 'wrongReturn' };
        }
        s.incoming = readReturn(raw, current());
        open('incoming');
        return;
      }
      if (!/^image\/(png|jpe?g|webp|bmp)$/i.test(f.type) || f.size > 12e6) throw Error();
      const im = await createImageBitmap(f);
      const c = document.createElement('canvas'),
        k = Math.min(1, 1800 / Math.max(im.width, im.height));
      c.width = Math.floor(im.width * k);
      c.height = Math.floor(im.height * k);
      const ctx = c.getContext('2d');
      ctx.drawImage(im, 0, 0, c.width, c.height);
      im.close();
      const found = window.jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (input.id === 'scanReturn') {
        s.incoming = readReturn(found?.data, current());
        open('incoming');
        return;
      }
      if (input.id === 'scanID') {
        const serial = /^PLID:([A-F0-9]{12})$/.exec(found?.data || '')?.[1];
        const match =
          serial && Object.keys(s.room.passes || {}).find((id) => s.room.passes[id] === serial);
        const box =
          match &&
          Array.from(dialog.querySelectorAll('.rollRow select')).find((el) => el.name === match);
        if (!box) throw { code: 'wrongID' };
        box.value = 'present';
        box.focus();
        toast(t('Present · ', 'حاضر · ') + s.room.members[match]);
        return;
      }
      const code = inviteCode(found?.data || '');
      if (!/^[A-Z2-9]{8}$/.test(code)) throw Error();
      id('join').value = code;
      toast(t('Code ready. Choose Join.', 'انقرا الرمز. اضغط انضم.'));
    } catch (error) {
      if (['expired', 'wrongReturn', 'wrongID'].includes(error?.code)) throw error;
      throw { code: 'qr' };
    }
  }
  document.addEventListener('keydown', (ev) => {
    if(ev.key==='Escape')id('more8')?.removeAttribute('open');
    if(ev.key==='Escape' && id('links7')?.classList.contains('is-open')){
      id('links7').classList.remove('is-open');
      const toggle=root.querySelector('.pl7-menu');toggle.setAttribute('aria-expanded','false');toggle.focus();
    }
  });
  document.addEventListener('click', (ev) => {
    if(!ev.target.closest('.utility8'))id('more8')?.removeAttribute('open');
    if(id('links7')?.classList.contains('is-open') && !ev.target.closest('.pl7-nav')){
      id('links7').classList.remove('is-open');
      root.querySelector('.pl7-menu').setAttribute('aria-expanded','false');
    }
    const b = ev.target.closest('button[data-do]');
    if (b) guarded(() => act(b));
    else filterShelf(ev);
  });
  document.addEventListener('submit', (ev) => {
    ev.preventDefault();
    guarded(() => onSubmit(ev.target));
  });
  function filterShelf(ev) {
    const shelf = ev.target.closest('[data-shelf]');
    if (!shelf) return;
    const selected = shelf.getAttribute('aria-pressed') !== 'true';
    for (const el of root.querySelectorAll('[data-shelf]'))
      el.setAttribute('aria-pressed', String(el===shelf && selected));
    id('lookup4').dispatchEvent(new Event('input', {bubbles:true}));
  }
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'lookup4') {
      const words = ev.target.value.toLocaleLowerCase().trim().split(/\s+/);
      const rows = [...root.querySelectorAll('.lessonRow')];
      const shelf = root.querySelector('[data-shelf][aria-pressed=true]')?.dataset.shelf;
      for (const el of rows)
        el.hidden = (shelf && !el.dataset.collections.split(' ').includes(shelf)) || !words.every((w) => el.textContent.toLocaleLowerCase().includes(w));
      const count = root.querySelector('.sectionHead h2 small');
      if (count) count.textContent = rows.filter(x=>!x.hidden).length;
      id('none4').hidden = !rows.length || rows.some((el) => !el.hidden);
    }
    if (ev.target.id === 'rosterSearch') {
      const term = ev.target.value.toLowerCase().trim();
      const items = Array.from(dialog.querySelectorAll('.memberRow'));
      for (const item of items)
        item.hidden = !item.querySelector('div').textContent.toLowerCase().includes(term);
      id('noMatch').hidden = items.some((item) => !item.hidden);
    }
  });
  document.addEventListener('change', (ev) => {
    const a = ev.target;
    if (a.name === 'role') {
      if (!s.me) {
        s.roleChoice = s.pending ? 'student' : a.value;
        const action = id('signup8');
        if (action) {
          action.disabled=false;
          action.querySelector('span').textContent = s.roleChoice==='student' ? t('Create student account','إنشاء حساب طالب') : t('Create teacher account','إنشاء حساب مدرس');
        }
      }
      const needed = a.value === 'teacher';
      id('teacherFields').hidden = !needed;
      id('studentHint').hidden = needed;
      id('teacherFields')
        .querySelectorAll('input,select')
        .forEach((el) => {
          el.disabled = !needed;
          el.required = needed;
        });
    }
    if (a.id === 'source') {
      id('clipbox').hidden = a.value !== 'file';
      id('clipbox').querySelector('input').required = a.value === 'file';
      id('urlbox').querySelector('input').disabled = a.value !== 'url';
      id('urlbox').hidden = a.value !== 'url';
      id('urlbox').querySelector('input').required = a.value === 'url';
    }
    if(a.id==='trialClass'&&s.me?.role==='teacher')guarded(async()=>{apply(await request('state',{code:a.value}));s.page='field';s.lesson='';draw()});
    if (a.id === 'roomselect')
      guarded(async () => {
        apply(await request('state', { code: a.value }));
        s.filter = false;
        s.lesson = '';
        draw();
      });
    if (a.id === 'readQR' || a.id === 'scanID' || a.id === 'scanReturn') guarded(() => readPhoto(a));
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  // Reload roster and homework lists when a learner returns to an idle dashboard.
  let refreshing = false;
  async function syncDashboard() {
    const idle = () =>
      shared &&
      !!s.me &&
      !!s.room &&
      !s.lesson &&
      !showing && !busy &&
      !dialog.open &&
      !document.hidden &&
      !['settings','profile','classes8'].includes(s.page) &&
      !root.querySelector('input:focus,select:focus,textarea:focus');
    if (refreshing || !idle()) return;
    const generation = actionId;
    refreshing = true;
    try {
      // Background reads must never eat a click or overwrite a later sign-in.
      const next = await request('state', { code: s.room.code }, null, true);
      if (generation !== actionId || !idle()) return;
      const reconnect = !s.ready;
      s.ready = true;
      if (
        reconnect ||
        next.me?.id !== s.me.id ||
        JSON.stringify(next.room) !== JSON.stringify(s.room) ||
        JSON.stringify(next.rooms) !== JSON.stringify(s.rooms)
      ) {
        apply(next);
        draw('keep');
        if (next.me) toast(t('Class updated', 'تحدّث الصف'));
      }
    } catch {
      if (generation !== actionId || !idle()) return;
      s.ready = false;
      const status = id('dbstatus');
      if (status) {
        status.classList.add('notReady');
        status.textContent = t(
          'Could not refresh. Try again.',
          'تعذّر تحديث الصف. اضغط للمحاولة مجدداً.',
        );
      }
    } finally {
      refreshing = false;
    }
  }
  if (shared && typeof window.setInterval === 'function') {
    window.setInterval(syncDashboard, 30000);
    document.addEventListener('visibilitychange', syncDashboard);
  }
  draw();
  if(showFirst&&!s.pending)present();
  return guarded(async () => {
    const result = await request('state');
    if (result.me) await signed(result);
    else {
      apply(result);
      draw();
    }
  });
}
