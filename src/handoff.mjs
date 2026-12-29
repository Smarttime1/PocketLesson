// Files travel with the learner. They contain no login, school, roster or class invite.
export function encodeReturn(entry) {
  const bytes = new TextEncoder().encode(JSON.stringify(entry));
  return 'PLR1.' + btoa(String.fromCharCode(...bytes));
}
export function readReturn(raw, l) {
  try {
    if (typeof raw !== 'string' || raw.length > 17500 || !/^PLR1\.[a-z0-9+/]+=*$/i.test(raw))
      throw Error();
    const [serial, answer, question, second, elapsed] = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(atob(raw.slice(5)), (x) => x.charCodeAt(0)),
      ),
    );
    const student = Object.keys(l.tickets || {}).find((k) => l.tickets[k].serial === serial);
    if (!student || !serial) throw { code: 'expired' };
    if (
      typeof answer !== 'string' ||
      !answer.trim() ||
      answer.length > 1800 ||
      typeof question !== 'string' ||
      question.length > 260 ||
      !Number.isInteger(second) ||
      second < 0 ||
      second > 43200 ||
      !(elapsed === null || (Number.isInteger(elapsed) && elapsed >= 0 && elapsed <= 86400))
    )
      throw Error();
    return { student, serial, answer, question, second, elapsed };
  } catch (err) {
    throw { code: err?.code === 'expired' ? 'expired' : 'wrongReturn' };
  }
}
export function pilotSummary(l) {
  const ids = Object.keys(l.trials || {});
  const finished = ids.filter((k) => Number.isInteger(l.trials[k].elapsed));
  const secs = finished.map((k) => l.trials[k].elapsed).sort((a, b) => a - b),
    mid = Math.floor(secs.length / 2);
  const approved = finished.filter((k) => l.work[k]?.state === 'done');
  return {
    issued: ids.length,
    received: finished.length,
    unassisted: finished.filter((k) => !l.trials[k].helped).length,
    median: secs.length ? (secs[mid] + secs[secs.length - 1 - mid]) / 2 : null,
    approved: approved.length,
    absent: ids.filter((i) => l.attendance?.[i] === 'absent').length,
    recovered: approved.filter((i) => l.attendance?.[i] === 'absent').length,
  };
}
// Self-contained client also used by the offline film demonstration.
export function sheetClient(serial, measured, ar, encode) {
  const el = (id) => document.getElementById(id);
  const msg = (en, arabic) => (ar ? arabic : en);
  let source = '',
    start = null,
    elapsed = null;
  function chooseLang() {
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    for (const node of document.querySelectorAll('[data-en]'))
      node.textContent = ar ? node.dataset.ar : node.dataset.en;
  }
  chooseLang();
  el('swap').onclick = () => {
    ar = !ar;
    chooseLang();
  };
  function begin(time) {
    if (time) start = performance.now();
    el('start').hidden = true;
    el('work').hidden = false;
  }
  if (!measured) begin(false);
  el('begin').onclick = () => begin(true);
  el('decline').onclick = () => begin(false);
  const save = (url, name) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'PocketLesson-Return.' + name;
    document.body.append(a);
    a.click();
    a.remove();
  };
  const reset = () => {
    el('result').hidden = true;
    source = '';
  };
  el('answer').oninput = el('question').oninput = reset;
  el('make').onclick = () => {
    const text = el('answer').value.trim(),
      q = el('question').value.trim();
    if (!text) {
      el('answer').focus();
      el('answer').reportValidity();
      return;
    }
    if (start !== null && elapsed === null) {
      const seconds = Math.round((performance.now() - start) / 1000);
      elapsed = seconds <= 86400 ? seconds : null;
    }
    const at = q ? Math.floor(el('clip')?.currentTime || 0) : 0;
    source = encode([serial, text, q, at, elapsed]);
    el('result').hidden = false;
    const show = source.length <= 530;
    el('code').hidden = el('png').hidden = !show;
    el('long').hidden = show;
    if (show) {
      const o = window.qrcode(0, 'M');
      o.addData(source);
      o.make();
      const n = o.getModuleCount(),
        c = el('code'),
        pen = c.getContext('2d');
      c.width = c.height = (n + 8) * 12;
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, c.width, c.height);
      pen.fillStyle = '#001d1a';
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          if (o.isDark(i, j)) pen.fillRect((j + 4) * 12, (i + 4) * 12, 12, 12);
    }
    el('result').scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  el('png').onclick = () => {
    if (source) save(el('code').toDataURL('image/png'), 'png');
  };
  el('file').onclick = () => {
    if (!source) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ pocketlesson: source })], { type: 'application/json' }),
    );
    save(url, 'json');
    setTimeout(() => URL.revokeObjectURL(url), 20000);
  };
}
export function makeSheet(l, ticket, video, assets, ar = false) {
  const h = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const bi = (a, b) => 'data-en="' + h(a) + '" data-ar="' + h(b) + '"';
  const lib = assets.reader;
  const safeVideo = /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(video);
  const boot =
    '(' +
    sheetClient.toString() +
    ')(' +
    JSON.stringify(ticket.serial) +
    ',' +
    !!ticket.measure +
    ',' +
    !!ar +
    ',' +
    encodeReturn.toString() +
    ')';
  const code = ('\n' + lib + '\n;' + boot).replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline';img-src data:;media-src data:;connect-src 'none';base-uri 'none';form-action 'none'"><title>PocketLesson Offline</title>
<style>*{box-sizing:border-box}body{margin:0 auto;width:min(94%,690px);font:17px/1.65 system-ui;color:#093b37;background:#edf5ee;padding:16px 0 42px}header{display:flex;align-items:center;justify-content:space-between;margin:0 6px 16px}article,section{border-radius:23px;background:white;padding:clamp(16px,4vw,27px);margin-bottom:14px}h1{line-height:1.28;margin:10px 0 18px;font-size:clamp(24px,6vw,35px)}video,textarea,button{width:100%;border-radius:14px}video{background:#003e38}button{background:#005953;color:#fff;cursor:pointer;font:inherit;font-weight:700;padding:11px 15px;border:none;margin-top:8px}header button{width:auto;margin:0}button.alt{color:#005953;background:#cef478}label{display:block;font-weight:650;margin-top:15px}textarea{font:inherit;padding:12px;border:1px solid #9dbbb4;resize:vertical;min-height:84px}p,bdi{white-space:pre-wrap;overflow-wrap:anywhere}small{color:#32635b}#result{text-align:center}canvas{width:min(100%,450px)}[hidden]{display:none!important}.hint{border-inline-start:5px solid #a6db4c;padding-inline-start:12px}summary{cursor:pointer}</style>
<header><img alt="PocketLesson" width="158" src="${assets.logo}"><button id="swap" ${bi('العربية', 'English')}></button></header>
<section id="start"><h1 ${bi('Try this lesson offline', 'جرب الدرس بدون نت')}></h1><p ${bi('Optional timing measures seconds from Start to the first prepared answer. Your teacher sees this number only when you return the work. Neither option affects your grade.', 'التوقيت اختياري، يقيس الثواني من البداية لحد تجهيز أول جواب. مدرسك يشوف المدة عند استلام الجواب فقط. اختيارك ما يأثر على الدرجة.')}></p><button id="begin" ${bi('Start with timer', 'ابدأ مع التوقيت')}></button><button class="alt" id="decline" ${bi('Continue without timing', 'كمل بدون توقيت')}></button></section>
<main id="work" hidden><article><small ${bi('Offline lesson', 'حصة بدون نت')}></small><h1 dir="auto">${h(l.title)}</h1>${safeVideo ? ' <video id="clip" playsinline controls src="' + video + '"></video>' : '<p ' + bi('Notes only. The video stays online.', 'هذا الملف للشرح المكتوب فقط. الفيديو يحتاج نت.') + '></p>'}
<p dir="auto">${h(l.body)}</p>${ticket.feedback ? '<p class="hint" dir="auto">' + h(ticket.feedback) + '</p>' : ''}<strong ${bi('Your assignment', 'واجبك')}></strong><p dir="auto">${h(l.task)}</p>
<label for="answer" ${bi('Your answer', 'حل الواجب')}></label><textarea id="answer" required maxlength="1800" dir="auto" rows="4"></textarea><details><summary ${bi('Ask your teacher a question', 'اسأل المدرس')}></summary><p ${bi('Pause the video at the point you want to ask about before preparing your answer.', 'وقف الفيديو عند اللحظة اللي تريد تسأل عنها قبل تجهيز الحل.')}></p><textarea id="question" aria-label="Question" maxlength="260" dir="auto"></textarea></details>
<button id="make" ${bi('Prepare return', 'جهز الحل للتسليم')}></button><p><small ${bi('This file cannot send or save answers automatically. Save your return below before closing.', 'هذا الملف ما يرسل أو يحفظ تلقائيا. احفظ جوابك من الأسفل قبل الإغلاق.')}></small></p></article>
<section hidden id="result"><h1 ${bi('Ready for your teacher', 'جاهز للمدرس')}></h1><canvas id="code"></canvas><p id="long" ${bi('This answer needs a return file.', 'هذا الحل طويل. احفظ ملف التسليم.')}></p><button id="png" class="alt" ${bi('Save QR image', 'احفظ صورة الرمز')}></button><button id="file" ${bi('Save answer file', 'احفظ ملف الحل')}></button><p ${bi('Show the code or give the file to your teacher. It contains readable work. Keep it private. Your teacher still needs to accept it.', 'اعرض الرمز أو انط الملف للمدرس فقط. أي شخص عنده الرمز يكدر يقرأ الجواب. التسليم يكتمل من يأكده المدرس.')}></p></section></main>
<script>${code}</script></html>`;
}

export function fieldPanel(s, l, tools) {
  const { e, t, btn, icon, submit } = tools;
  const room = s.room,
    ids = Object.keys(room.members || {}),
    eligible = ids.filter((k) => !l.work[k] || l.work[k].state === 'revise');
  const note = (en, ar) => '<p class="note4">' + t(en, ar) + '</p>';
  const back = btn('handoff', t('Back to offline tools', 'رجوع للأدوات'), 'outline', 'book');
  if (s.modal === 'incoming') {
    const a = s.incoming;
    return `<article class="received4"><h3>${e(room.members[a.student])}</h3><span>${e(l.title)}</span><p dir="auto">${e(a.answer)}</p>
  ${a.question ? '<p dir="auto">' + e(a.question) + ' (' + a.second + ' s)</p>' : ''}</article>
  ${note('Verify the student in person before accepting. A copied QR cannot prove who wrote the answer. You will review the work separately.', 'تأكد من هوية الطالب بنفسك قبل الاستلام. ممكن نسخ الرمز. التصحيح خطوة مستقلة.')}
  <form data-form="returnWork">${l.tickets[a.student]?.measure && a.elapsed !== null ? ' <label class="field">' + t('Did this student need help?', 'الطالب احتاج مساعدة؟') + '<select required name="support"><option value="">' + t('Choose', 'اختار') + '</option><option value="no">' + t('No', 'لا') + '</option><option value="yes">' + t('Yes', 'نعم') + '</option></select></label>' : ''}${submit(t('Accept for review', 'استلم للتصحيح'))}</form>${back}`;
  }
  if (s.modal === 'pilot') {
    const m = pilotSummary(l);
    return `<h3>${e(l.title)}</h3>${note('Include only people who agreed to take part. Each student counts once per lesson.', 'سجل بس اللي وافقوا على المشاركة. كل طالب ينحسب مرة وحدة بالحصة.')}
   <dl class="meter4">${[
     [t('Invited to time this task', 'المشاركون بالقياس'), m.issued],
     [t('Timed answers returned', 'حلول رجعت مع التوقيت'), m.received],
     [t('Returned without help', 'تسليم بدون مساعدة'), m.unassisted],
     [t('Median seconds to prepare', 'الوقت الوسيط بالثواني'), m.median ?? '—'],
     [t('Approved work', 'حلول معتمدة'), m.approved],
     [t('Absences caught up', 'حالات الغياب المعوضة'), m.recovered + ' / ' + m.absent],
   ]
     .map(([k, v]) => '<div><dt>' + k + '</dt><dd dir="ltr">' + v + '</dd></div>')
     .join('')}</dl>
   ${note('The timer runs from Start to the first prepared answer. Reopening the file resets it. A declined timer removes this invitation on return. Unreturned invitations remain in the count. Time is device-reported and excludes delivery.', 'المدة من البداية لأول جواب جاهز. تنعاد من ينفتح الملف من جديد وتعتمد على جهاز الطالب. ما تشمل وقت النقل. رفض التوقيت يزيل الدعوة عند الاستلام، والدعوات اللي ما رجعت تبقى بالعدد.')}
   ${m.issued ? btn('pilotCSV', t('Download totals only', 'تنزيل الأعداد بدون أسماء'), 'main', 'save') : note('There are no timed invitations yet. Enable timing when you issue a packet.', 'بعد ماكو تجارب قياس. فعل الخيار لما تجهز الملف.')}${back}`;
  }
  if (!ids.length)
    return (
      note(
        'Enroll a student with the class card first. Return codes work only for enrolled students.',
        'خلي طالب ينضم ببطاقة الصف أولا. إرجاع الحل خاص بطلاب الصف.',
      ) + btn('share', t('Class card', 'بطاقة الصف'), 'main', 'qr')
    );
  const outstanding = Object.keys(l.tickets || {});
  return `<div class="handoff4"><h3>${e(l.title)}</h3>
 ${note('Give one student a lesson file in person. They open it in a browser without internet. When they return, read their QR photo or answer file here.', 'انط الطالب ملفه شخصيا. يفتحه بمتصفح بدون نت. من يرجع، اختار صورة الرمز أو ملف الجواب هنا.')}
 ${
   eligible.length
     ? `<form data-form="issue"><label class="field">${t('Student', 'الطالب')}<select name="student" required>${eligible.map((i) => '<option value="' + e(i) + '">' + e(room.members[i]) + ' · ' + e(room.passes?.[i]?.slice(-4)) + '</option>').join('')}</select></label>
 ${l.media.startsWith('https:') ? note('Online video link. Only written notes and homework travel with this lesson.', 'الفيديو رابط خارجي. راح ينحفظ الشرح المكتوب والواجب فقط.') : note('The recording travels with the file. Share only material you can distribute.', 'الفيديو ينحفظ داخل الملف. استخدم تسجيل مسموح بتوزيعه.')}
 <label class="opt4"><input type="checkbox" name="measure"><span>${t('Offer optional timing for a first attempt. I have permission to run this trial.', 'اعرض توقيت اختياري للمحاولة الأولى. عندي موافقة لإجراء التجربة.')}</span></label>
 ${submit(t('Download lesson file', 'تنزيل ملف الحصة'), 'save')}</form>`
     : note('All current submissions await review or have approval.', 'كل الحلول مستلمة أو معتمدة.')
 }
 <div class="returnArea"><strong>${t('Collect a return', 'استلام الحل')}</strong>
 <label class="btn outline file">${icon('qr')}${t('Read QR photo or answer file', 'قراءة صورة الرمز أو ملف الحل')}<input type="file" id="scanReturn" accept="image/png,image/jpeg,image/webp,.json,application/json"></label></div>
 ${outstanding.length ? '<p>' + t('Active files', 'ملفات فعالة') + '</p>' : ''}
 ${outstanding.map((i) => `<div class="live4"><bdi>${e(room.members[i])}</bdi>${btn('again', t('Save again', 'حفظ مجددا'), 'lite', 'save', 'data-member="' + e(i) + '"')}${btn('revoke', t('Cancel', 'إلغاء'), 'lite', '', 'data-member="' + e(i) + '"')}</div>`).join('')}
 ${btn('pilot', t('Trial results', 'قياس التجربة'), 'outline', 'homework')}</div>`;
}
