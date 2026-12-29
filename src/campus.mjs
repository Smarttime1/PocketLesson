// UI shared by the two roles. Every calculation uses the server-filtered view.
export function followUp(room, id) {
  const own = !!room.members;
  const rows = room.lessons.map((l) => ({
    l,
    work: own ? l.work[id] : l.mine,
    mark: own ? l.attendance?.[id] : l.attendance,
  }));
  const absent = rows.filter((x) => x.mark === 'absent');
  const finished = absent.filter((x) => x.work?.state === 'done');
  const submitted = rows.filter((x) => x.work && x.work.state !== 'revise');
  const graded = rows.filter((x) => x.work?.state === 'done' && Number.isInteger(x.work.score));
  return {
    rows,
    absent: absent.length,
    recovered: finished.length,
    missing: rows.length - submitted.length,
    approved: rows.filter((x) => x.work?.state === 'done').length,
    average: graded.length
      ? (graded.reduce((a, x) => a + x.work.score, 0) / graded.length).toFixed(1)
      : '—',
  };
}
export function csvTable(rows) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell ?? '');
            return (
              '"' +
              (/^[\s\u0000-\u001f]*[=\-+@]/u.test(value) ? "'" : '') +
              value.replaceAll('"', '""') +
              '"'
            );
          })
          .join(','),
      )
      .join('\r\n')
  );
}
export function campusUI(s, assets, tools) {
  const { e, t, bi, btn, icon, qr, school, submit, date, tag } = tools;
  const { me, room: r } = s,
    teacher = me?.role === 'teacher';
  const who = (id) => (teacher ? r.members[id] : me.name);
  const passNo = (id) => (teacher ? r.passes?.[id] : r.pass);
  const markLabel = (m) =>
    m === 'present'
      ? t('Present', 'حاضر')
      : m === 'absent'
        ? t('Absent', 'غائب')
        : t('Unmarked', 'غير مسجّل');
  const workLabel = (w) =>
    !w
      ? t('Due', 'مطلوب')
      : w.state === 'revise'
        ? t('Revise', 'يحتاج تعديل')
        : w.state === 'sent'
          ? t('Submitted', 'مسلّم')
          : t('Approved', 'معتمد');
  const subhead = () =>
    `<div class="paperHeading"><img src="${assets.logo}" alt="PocketLesson"><div><strong>${school.title(r)} · ${bi(r.subject)}</strong><small>${school.place(r)} · ${bi(r.teacher)}</small></div></div>`;
  const ref = (id) => 'data-member="' + e(id || '') + '"';
  const identity = (
    id,
    small = false,
  ) => `<article class="studentPass ${small ? 'miniID' : ''}"><div class="idBanner"><img src="${assets.logo}" alt="PocketLesson"><b>${t('Student ID', 'هوية الطالب')}</b></div>
 <div class="idBody"><div><h3>${bi(who(id))}</h3><div>${school.place(r)}</div><strong>${school.title(r)}</strong><div>${bi(r.subject)} · ${bi(r.teacher)}</div></div>
 ${qr('PLID:' + passNo(id))}</div><div class="idFoot"><span>${t('Membership number', 'رقم العضوية')}</span><bdi dir="ltr">${e(passNo(id))}</bdi></div></article>`;
  const members = () =>
    Object.keys(r.members || {}).sort((a, b) => r.members[a].localeCompare(r.members[b], s.lang));
  function idPanel() {
    return (
      identity(s.member) +
      `<p class="cardHint soft">${t('Show this to your teacher for attendance. Its QR contains only a membership number. It cannot sign anyone in.', 'يستخدمها المدرّس لتسجيل حضورك. رمز الهوية يحتوي رقم العضوية فقط، وما يفتح حسابك أو صفّك.')}</p>
   <div class="actions cardButtons">${btn('print', t('Print ID', 'طباعة الهوية'), 'main', 'print')}${btn('saveCard', t('Save ID', 'حفظ الهوية'), 'outline', 'save')}${btn('pdf', t('Save PDF', 'حفظ PDF'), 'outline', 'book')}</div>`
    );
  }
  const quick = (op, label, ic, attr = '') => btn(op, label, 'outline', ic, attr);
  function toolsRow() {
    return `<nav class="toolbelt" aria-label="${t('Class tools', 'أدوات الصف')}">${
      teacher
        ? quick('share', t('Create class card', 'إنشاء بطاقة الصف'), 'qr') +
          quick('printClass', t('Print class card', 'طباعة بطاقة الصف'), 'print') +
          quick('roster', t('Student IDs', 'هويات الطلاب'), 'group')
        : quick('identity', t('Create my ID', 'إنشاء بطاقة هويتي'), 'user') +
          quick('printMine', t('Print my ID', 'طباعة هويتي'), 'print')
    }
   ${quick('report', t('Progress report', 'تقرير المتابعة'), 'homework')}</nav>`;
  }
  function roster() {
    const ids = members();
    return `<div class="sheetCover">${subhead()}<div class="gate"><div><strong>${r.locked ? t('Enrollment closed', 'الانضمام مغلق') : t('Enrollment open', 'الانضمام مفتوح')}</strong><small>${t('Current students keep access when new entries are paused.', 'إغلاق الانضمام يمنع الأعضاء الجدد فقط. الطلاب الحاليون يحتفظون بدروسهم.')}</small></div>${quick('gate', r.locked ? t('Reopen', 'فتح الانضمام') : t('Close enrollment', 'إغلاق الانضمام'), 'settings')}</div>
  ${
    ids.length
      ? `<div class="split"><strong>${t('Registered students', 'الطلاب المسجّلون')} · ${ids.length}</strong>${quick('printAll', t('Print all IDs', 'طباعة كل الهويات'), 'print')}</div>
  <input class="rosterSearch" id="rosterSearch" aria-label="${t('Find a student', 'بحث عن طالب')}" placeholder="${t('Search by name or number', 'ابحث بالاسم أو رقم العضوية')}">
  <div class="memberList">${ids.map((id) => `<div class="memberRow"><div><b>${bi(who(id))}</b><small dir="ltr">${e(passNo(id))}</small></div><div class="actions">${quick('identity', t('Create ID', 'إنشاء هوية'), 'user', ref(id))}${quick('printMine', t('Print', 'طباعة'), 'print', ref(id))}</div></div>`).join('')}</div>
  <p id="noMatch" hidden>${t('No matching student', 'ماكو طالب بهالاسم أو الرقم.')}</p>`
      : `<div class="firstStep"><h3>${t('Invite your first student', 'خلّي أول طالب ينضم')}</h3><p>${t('Share the class card. An ID becomes available after a student registers and joins.', 'اطبع بطاقة الصف أو انسخ رابطها. من ينضم الطالب بحسابه، راح تگدر تنشئ هويته وتطبعها هنا.')}</p>${btn('share', t('Class card', 'بطاقة الصف'), 'main', 'qr')}</div>`
  }</div>`;
  }
  function attendance(l) {
    const ids = members();
    if (!ids.length)
      return `<p>${t('No students enrolled yet. Give them the class card first.', 'ماكو طلاب مسجّلين بعد. وزّع بطاقة الصف حتى ينضمّون أولاً.')}</p>${btn('share', t('Class card', 'بطاقة الصف'), 'main', 'qr')}`;
    return `<div class="rollInfo"><strong>${bi(l.title)}</strong><small>${school.title(r)} · ${date(l.published)}</small></div>
   <div class="scanLine"><label class="btn outline file">${icon('qr')}${t('Read ID image', 'اقرأ صورة الهوية')}<input type="file" id="scanID" accept="image/png,image/webp,image/jpeg"></label>
   ${quick('allHere', t('Mark all present', 'الكل حاضر'), 'check')}</div>
   <p class="help">${t('Reading a matching ID selects Present. Save after checking the list.', 'قراءة الهوية تحدد الطالب كحاضر. راجع القائمة واحفظ حتى يثبت السجل.')}</p>
   <form data-form="attendance" data-version="${l.rollVersion || 0}">${ids.map((id) => `<label class="rollRow"><span>${bi(who(id))}<small dir="ltr">${e(passNo(id))}</small></span><select name="${e(id)}">${['', 'present', 'absent'].map((m) => `<option value="${m}" ${(l.attendance?.[id] || '') === m ? 'selected' : ''}>${markLabel(m)}</option>`).join('')}</select></label>`).join('')}
   ${submit(t('Save attendance', 'حفظ الحضور'))}</form>`;
  }
  function progress() {
    if (!r.lessons.length) return '';
    const review = teacher ? members().map((id) => followUp(r, id)) : [followUp(r)];
    const sum = (key) => review.reduce((n, x) => n + x[key], 0);
    const a = sum('absent'),
      k = sum('recovered');
    if (!teacher && !a) return '';
    if (!a)
      return `<div class="absentStrip quiet">${icon('group')}<div><strong>${t('Track missed lessons', 'متابعة الغياب')}</strong><p>${t('Open a lesson to mark attendance. An absence counts as caught up when you approve the work.', 'افتح الحصة وسجّل الحضور. ينحسب تعويض الغياب من تعتمد حل الطالب.')}</p></div></div>`;
    const first = teacher
      ? null
      : r.lessons.find(
          (l) => l.attendance === 'absent' && l.mine?.state !== 'done' && l.mine?.state !== 'sent',
        );
    return `<div class="absentStrip"><div class="fraction"><bdi>${k} / ${a}</bdi></div><div><strong>${teacher ? t('Missed lessons caught up', 'حالات غياب تم تعويضها') : t('Your missed lessons', 'حصص غبت عنها وعوّضتها')}</strong>
  <p>${t('Only work approved by the teacher counts.', 'ما ينحسب التعويض إلا بعد اعتماد الحل من المدرّس.')}</p>
  <progress max="${a}" value="${k}" aria-label="${t('Caught up', 'تعويض الغياب')}"></progress></div>
  ${first ? btn('lesson', t('Catch up', 'عوّض حصّتك'), 'main', 'book', 'data-id="' + first.id + '"') : quick('report', t('Details', 'التفاصيل'), 'homework')}</div>`;
  }
  function reportData() {
    const headers = teacher
      ? [
          t('Student', 'الطالب'),
          t('Member', 'العضوية'),
          t('Absent', 'غياب'),
          t('Recovered', 'تَعويض'),
          t('Missing', 'ناقص'),
          t('Approved', 'اعتماد'),
          t('Mean /10', 'معدل /١٠'),
        ]
      : [
          t('Lesson', 'الحصة'),
          t('Attendance', 'الحضور'),
          t('Work', 'الواجب'),
          t('Mark /10', 'الدرجة /١٠'),
        ];
    const rows = teacher
      ? members().map((id) => {
          const x = followUp(r, id);
          return [who(id), passNo(id), x.absent, x.recovered, x.missing, x.approved, x.average];
        })
      : followUp(r).rows.map(({ l, mark, work }) => [
          school.local(l.title),
          markLabel(mark),
          workLabel(work),
          work?.score ?? '—',
        ]);
    return [headers, ...rows];
  }
  function report() {
    const [heads, ...rows] = reportData();
    return `<article class="printReport">${subhead()}
   <h3>${teacher ? t('Class progress', 'متابعة الصف') : bi(me.name)} · ${r.lessons.length} ${t(r.lessons.length===1?'lesson':'lessons', 'حصة')}</h3>
   <div class="tableScroll"><table><thead><tr>${heads.map((h) => '<th>' + e(h) + '</th>').join('')}</tr></thead><tbody>
   ${rows.map((row) => '<tr>' + row.map((v) => '<td>' + bi(v) + '</td>').join('') + '</tr>').join('')}</tbody></table></div>
   ${!rows.length ? `<p>${teacher ? t('No students yet.', 'ما انضم أي طالب بعد.') : t('No lessons yet.', 'ماكو حصص بعد.')}</p>` : ''}
   <p class="soft">${t('Recovery means approved work for a recorded absence. The mean includes only marked and approved work. A dash means no mark.', 'التعويض يعني اعتماد واجب حصة مسجّل بيها غياب. المعدّل يشمل الواجبات المعتمدة بدرجة فقط. الشرطة تعني ماكو درجة.')}</p></article>
   <div class="actions">${quick('print', t('Print report', 'طباعة التقرير'), 'print')}${quick('csv', t('Download CSV', 'تنزيل CSV'), 'save')}</div>`;
  }
  function lessonTools(l) {
    const n = Object.values(teacher ? l.attendance || {} : {}).filter((x) => x === 'absent').length;
    return `<div class="lessonTools">${
      teacher
        ? btn('attendance', t('Take attendance', 'تسجيل الحضور'), 'main', 'group') +
          tag(t('Absent ', 'الغياب ') + n, 'amber')
        : tag(markLabel(l.attendance), l.attendance === 'absent' ? 'amber' : 'ok')
    }
  ${quick('sheet', t('Print lesson & homework', 'طباعة الحصة والواجب'), 'print')}</div>`;
  }
  function worksheet(l) {
    return `<article class="worksheet">${subhead()}<p>${date(l.published)} · ${teacher ? t('Name __________________________', 'الاسم __________________________') : bi(me.name)}</p><h1>${bi(l.title)}</h1>
   ${l.body ? '<p>' + bi(l.body) + '</p>' : ''}<h3>${t('Assignment', 'الواجب')} ${l.due ? ' · ' + date(l.due) : ''}</h3><p>${bi(l.task)}</p>
   <div class="ruleLines"></div><p>${t('Where did you need help? Write the video time and your question.', 'وين احتجت مساعدة؟ اكتب وقت المقطع وسؤالك.')}</p><div class="ruleLines short"></div>
   <div class="worksheetFoot">${qr(r.code)}<span>${t('Reopen the class', 'ارجع للصف')}<br><bdi>${e(r.code)}</bdi></span></div></article>`;
  }
  function printBody(type) {
    if (type === 'sheet') return worksheet(r.lessons.find((l) => l.id === s.lesson));
    if (type === 'printAll')
      return `<div class="batch">${members()
        .map((id) => identity(id, true))
        .join('')}</div>`;
    if (type === 'printMine' || (type === 'print' && s.modal === 'identity')) return identity(s.member);
    if (type === 'print' && s.modal === 'report') return report().split('</article>')[0] + '</article>';
    return school.pass(s.selected || r, true);
  }
  return {
    idPanel,
    roster,
    attendance,
    progress,
    report,
    reportData,
    toolsRow,
    lessonTools,
    printBody,
    markLabel,
  };
}
