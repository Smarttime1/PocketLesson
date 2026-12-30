// Account and class views. Only consume the role-filtered state provided by the classroom.
import {units} from './core.mjs';
export function workspace(s,assets,{e,t,bi,btn,icon,school,inp,area,submit,date,joinForm,counts,stamp}) {
  const {me,room:r,rooms=[]}=s, teacher=me?.role==='teacher';
  const role=teacher?t('Teacher','مدرس'):t('Student','طالب');
  const handle=()=>'<bdi dir="ltr">@'+e(me.username||'')+'</bdi>';
  const person=()=>`<span class="avatar8">${e(Array.from(me.name.trim())[0])}</span><span class="person8"><strong>${bi(me.name)}</strong>${handle()}</span>`;
  const title=(ico,text)=>`<h2 class="hd8">${icon(ico)}${text}</h2>`;
  const sub=(head,text)=>`<div><h2>${head}</h2><p>${text}</p></div>`;
  const pageHead=(head,text,actions='')=>`<div class="top8"><div><h1>${head}</h1><p>${text}</p></div>${actions}</div>`;
  const classAction=()=>teacher?btn('createRoom',t('New class','إضافة صف'),'main','plus'):btn('join',t('Join class','انضم لصف'),'main','qr');
  const classLabel=()=>bi(r.subject)+' · '+school.title(r);
  const noteName=teacher?t('Lesson planner','تحضير حصة'):t('Study notes','دفتر المراجعة');
  const action=(op,ico,label,extra='',a='')=>`<button type="button" class="action8" data-do="${op}" ${a}><i>${icon(ico)}</i><span><strong>${label}</strong>${extra?'<small>'+extra+'</small>':''}</span></button>`;
  function bar(){
    const tabs=[['home','home8',t('Home','الرئيسية')],[teacher?'settings':'classes8','book',t('Classes','صفوفي')],['queue','homework',teacher?t('Inbox','المتابعة'):t('My work','واجباتي')],['profile','user',t('Profile','حسابي')]];
    return `<section class="workspace8">
      <div class="row8"><button type="button" class="user8" data-do="profile">${person()}<b>${icon(me.role)}${role}</b></button>
      <div class="utility8">${btn('refresh','<span>'+t('Refresh','تحديث')+'</span>','lite','refresh','aria-label="'+t('Refresh','تحديث')+'"')}
      <details id="more8"><summary aria-label="${t('Tools','أدوات')}">${icon('menu8')}<span>${t('More','المزيد')}</span></summary>
      <div>${btn('notes8',noteName,'lite','edit')}${btn('field',t('Field trial','التجربة الميدانية'),'lite','homework')}${btn('tour',t('Interactive tour','العرض التفاعلي'),'lite','play')}${btn('help',t('Guide','دليل الاستخدام'),'lite','book')}</div></details></div></div>
      <nav aria-label="${t('My workspace','مساحتي')}">${tabs.map(([op,i,text])=>btn(op,'<span>'+text+'</span>','nav8',i,(s.page||'home')===op?'aria-current="page"':'')).join('')}</nav>
    </section>`;
  }
  function start(){
    const lead=teacher
      ? [t('Teacher workspace','مساحة المدرس'),t('Get your class ready','جهز صفك الأول'),t('Create a class for each section. One printed card keeps working as you add lessons and assignments.','حدد المدرسة والشعبة والمادة. تطلع لك بطاقة QR واحدة توصل طلابك لكل حصة وواجب تضيفه.'),btn('createRoom',t('Create class & card','إنشاء صف وبطاقة'),'lime','plus')]
      : [t('Student workspace','مساحة الطالب'),t('Open your classroom','افتح صفك'),t('Use the code on your teacher’s card. Your lessons, deadlines and replies will appear here.','اكتب رمز بطاقة المدرس أو ارفع صورتها حتى تشوف حصصك وواجباتك وردود المدرس.'),''];
    return `<div class="start8 ${teacher?'educator8':'learner8'}">
      <section class="intro8"><div><b>${icon(me.role)}${lead[0]}</b><h1>${lead[1]}</h1><p>${lead[2]}</p>${lead[3]}</div><img src="${(teacher?assets.hero6:assets.study)||assets.logo}" alt=""></section>
      ${teacher?`<aside class="paper steps8">${title('check',t('First lesson checklist','خطوات أول حصة'))}
       ${action('notes8','edit',noteName,t('Draft your notes and assignment now','اكتب الشرح والواجب قبل إنشاء الصف'))}
       ${action('practice8','play',t('See the student view','جرب الحصة كطالب'),t('Watch a clip and solve a question','شاهد الفيديو وحل السؤال بنفسك'),'data-unit="force"')}
       ${action('field','qr',t('Plan an offline hand-in','جرب التسليم بدون نت'),t('How to use a file and a return code','شلون تستلم حل الطالب برمز QR'))}</aside>`:
       `<aside class="paper join8">${title('qr',t('Class card','بطاقة الصف'))}${joinForm()}<small>${t('No card yet? Try the practice lessons below.','ما عندك بطاقة بعد؟ جرب حصص التدريب بالأسفل.')}</small></aside>`}
      </div>${library()}${extras()}`;
  }
  function extras(){
    return `<div class="extras8">${action('notes8','edit',noteName,teacher?t('Keep a draft on this device','احفظ مسودة على هذا الجهاز'):t('Write your own reminders','اكتب الأسئلة اللي تريد تراجعها'))}
      ${action('lab8','spark',t('Physics lab','مختبر الفيزياء'),t('Change the mass and compare','غير الكتلة وقارن النتائج'))}
      ${action('tour','play',t('Interactive tour','العرض التفاعلي'),t('Explore both roles','شوف تجربة الطالب والمدرس'))}</div>`;
  }
  function library(){
    return `<section class="library8">${sub(teacher?t('Lesson templates','حصص جاهزة للتحضير'):t('Practice room','ساحة التدريب'),teacher?t('Preview the student experience. Only publish after reviewing the draft.','عاين الحصة كطالب. تقدر تعدلها قبل نشرها بصفك.'):t('Practice here without adding a grade or changing attendance.','جرب براحتك. التدريب ما يغير درجاتك ولا حضورك.'))}
      <div class="units8">${['force','speed'].map((k,i)=>`<article class="paper unit8">
      <button class="cover8" data-do="practice8" data-unit="${k}" type="button" aria-label="${e(school.local(units[k].title))}"><img alt="" src="${assets[k+'Poster']||assets.logo}"><i>${icon('play')}</i></button>
      <div><small>${t('Physics','فيزياء')} &nbsp; / &nbsp; 0${i+1}</small><h3>${bi(units[k].title)}</h3>
      <div>${btn('practice8',teacher?t('Preview','معاينة'):t('Start','ابدأ التدريب'),'outline','play','data-unit="'+k+'"')}
      ${teacher&&r?btn('template8',t('Use','استخدمها'),'main','edit','data-unit="'+k+'"'):''}</div></div></article>`).join('')}</div></section>`;
  }
  function practice(){
    const k=s.practice==='speed'?'speed':'force', f=k==='force';
    const question=f?t('A 4 N force pushes a 2 kg cart. What is the acceleration?','قوة محصلة ٤ نيوتن تدفع عربة كتلتها ٢ كغم. شكد تسارعها؟'):t('The cart covers 12 m in 4 seconds. How far does it go in 6 seconds at the same speed?','عربة تقطع ١٢ متر خلال ٤ ثواني. شكد تقطع خلال ٦ ثواني بنفس السرعة؟');
    const options=f?['8 m/s²','2 m/s²','4 m/s²']:['18 m','12 m','24 m'];
    return `<div class="preview8"><p>${t('Practice only · No records saved','تدريب فقط · ما ينحفظ بسجلات الصف')}</p>
      <video id="preview8" preload="metadata" controls playsinline poster="${assets[k+'Poster']}" src="${assets[k]}"></video>
      <h3>${question}</h3><div class="choices8">${options.map((o,i)=>btn('answer8','<bdi dir="ltr">'+o+'</bdi>','outline','','aria-pressed="false" data-answer="'+(i===(f?1:0)?'yes':'no')+'"')).join('')}</div>
      <div aria-live="polite"><p hidden id="correct8">${t('Correct!','جواب صحيح!')} <bdi dir="ltr">${f?'a = F ÷ m = 4 ÷ 2 = 2 m/s²':'v = 12 ÷ 4 = 3 m/s · d = 3 × 6 = 18 m'}</bdi></p>
      <p hidden id="hint8">${f?t('Try again. Divide the force by the mass.','حاول مرة ثانية. اقسم القوة على الكتلة.'):t('Calculate speed first, then multiply by 6.','احسب السرعة أولا وبعدها اضربها في ٦.')}</p></div>
      <div class="actions">${teacher&&r?btn('template8',t('Edit for my class','تعديل لصفي'),'main','edit','data-unit="'+k+'"'):''}${btn('practice8',t('Next lesson','الحصة التالية'),'outline','play','data-unit="'+(f?'speed':'force')+'"')}${f?btn('lab8',t('Try the lab','افتح المختبر'),'outline','spark'):''}</div></div>`;
  }
  function profile(){
    const canEdit=s.profileEdit&&!me.demo;
    return `<div class="account8"><section><div class="id8"><div>${person()}</div>
      <dl><div><dt>${t('Account type','نوع الحساب')}</dt><dd>${role}</dd></div><div><dt>${t('Classes','الصفوف')}</dt><dd>${rooms.length}</dd></div>
      ${teacher?'<div><dt>'+t('School','المدرسة')+'</dt><dd>'+school.place(me)+'</dd></div>':r?'<div><dt>'+t('Current class','الصف الحالي')+'</dt><dd>'+classLabel()+'</dd></div><div><dt>'+t('Student number','رقم العضوية')+'</dt><dd><bdi>'+e(r.pass)+'</bdi></dd></div>':''}</dl>
      ${r?btn(teacher?'roster':'identity',teacher?t('Student IDs','هويات الطلاب'):t('My student ID','بطاقة هويتي'),'lime','code'):classAction()}</div>
      ${action(teacher?'settings':'classes8','book',t('My classes','إدارة صفوفي'))}
      ${r?action('report','homework',t('Progress report','تقرير المتابعة'),classLabel()):''}
      ${action('help','chat',t('Help','دليل الاستخدام'))}</section>
      <section class="paper edit8">${title('user',t('My profile','ملفي الشخصي'))}
      ${!canEdit?`<p>${t('Your profile is read only until the account service is updated. Refresh after the update.','حسابك حاليا للعرض فقط. بعد تحديث خدمة الحسابات اضغط تحديث لتعديل الاسم والمعرف ونوع الحساب.')}</p>${btn('refresh',t('Check again','تحقق من التحديث'),'outline','refresh')}`:
      `<form data-form="profile">
      ${inp('name',t('Full name','الاسم الكامل'),'required maxlength="48" autocomplete="nickname" value="'+e(me.name)+'"')}
      ${inp('username',t('Login username','معرف تسجيل الدخول'),'required minlength="3" maxlength="32" autocapitalize="none" autocomplete="username" spellcheck="false" value="'+e(me.username)+'"')}
      <small>${t('3–32 English letters, digits, dots, underscores or hyphens. Start with a letter or digit.','من ٣ إلى ٣٢ حرف إنكليزي أو رقم. ممكن تضيف نقطة أو شرطة بعد أول حرف أو رقم. اكتب المعرف بدون @.')}</small>
      ${rooms.length?'<small>'+t('Your role is fixed because you have a class.','نوع حسابك ثابت لوجود ارتباط بصف.')+'</small>':
      `<label class="field">${t('Correct account type','تصحيح نوع الحساب')}<select name="role"><option value="student" ${teacher?'':'selected'}>${t('Student','طالب')}</option><option value="teacher" ${teacher?'selected':''}>${t('Teacher','مدرس')}</option></select></label>`}
      <div id="teacherFields" ${teacher?'':'hidden'}>${school.schoolFields(me,!teacher)}<small>${t('Default for new classes. Edit existing schools under Classes.','هاي المدرسة للصفوف الجديدة. تقدر تعدل المدرسة لكل صف من «صفوفي».')}</small></div>
      <small id="studentHint" ${teacher?'hidden':''}>${t('Your school is set by the class you join.','تظهر مدرستك حسب الصف اللي تنضم له.')}</small>
      ${inp('password',t('Confirm with current password','كلمة المرور الحالية للتأكيد'),'required minlength="8" maxlength="128" autocomplete="current-password"','','password')}
      <small>${s.shared?t('Saving signs out other sessions. Use your updated username next time.','الحفظ يغلق الجلسات الأخرى. استخدم معرفك الجديد بالدخول القادم.'):t('Use your updated username next time.','استخدم معرفك الجديد بالدخول القادم.')}</small>
      <p role="alert" id="authError" class="inlineError" hidden></p>${submit(t('Save profile','حفظ التعديلات'),'save')}</form>`}</section></div>`;
  }
  function directory(){
    return pageHead(t('My classes','صفوفي'),t('Your teacher and section for each subject.','مدرس كل مادة وشعبتك ورمز الصف.'),classAction())+
      (rooms.length?'<div class="classTiles">'+rooms.map(x=>`<article class="paper classTile">
      <div class="tileTop"><span>${icon('book')}${bi(x.subject)}</span><bdi class="miniCode">${e(x.code)}</bdi></div>
      <h2>${school.title(x)}</h2><p>${school.place(x)}</p><p>${icon('teacher')} ${bi(x.teacher)}</p>
      ${btn('chooseRoom',t('Open class','فتح الصف'),'main','book','data-code="'+e(x.code)+'"')}</article>`).join('')+'</div>':
      `<section class="paper join8">${joinForm()}</section>${library()}`);
  }
  function bookmark(l){
    const saved=s.marks?.[l.id];
    const marked=Number.isInteger(saved);
    return `<div class="bookmark8">
      ${btn('mark8',t('Save this moment','احفظ هاللحظة'),'outline','flag8')}
      <span id="saved8" aria-live="polite" ${marked?'':'hidden'}>
      ${btn('recall8',t('Review','راجع')+' <bdi dir="ltr" id="second8">'+stamp(saved||0)+'</bdi>','lite','play')}
      ${btn('unmark8',t('Remove','إزالة'),'lite')}</span>
      <small>${t('One marker per lesson on this device. Find it under Saved.','علامة واحدة لكل حصة على هذا الجهاز. تلكاها ضمن «المحفوظات».')}</small></div>`;
  }
  function work(){
    if(!r)return [];
    // Keep return-for-revision, absence and question histories independently filterable.
    return r.lessons.map(l=>{
      const w=l.mine, n=counts(l), tags=[], lines=[];
      if(teacher){
        const names=Object.entries(l.work).filter(([,x])=>x.state==='sent').map(([id])=>bi(r.members[id]));
        const absent=Object.keys(r.members).filter(id=>l.attendance?.[id]==='absent' && l.work[id]?.state!=='done');
        const missing=Object.keys(r.members).filter(id=>!l.work[id]||l.work[id].state==='revise');
        if(names.length){tags.push('todo');lines.push(t('Review','للتصحيح')+' · '+names.join(t(', ','، ')))}
        if(n.questions){tags.push('ask');lines.push(t('Unanswered','ينتظر ردك')+' · '+bi(l.questions.find(q=>!q.reply).text)+(n.questions>1?' +'+(n.questions-1):''))}
        if(absent.length){tags.push('miss');lines.push(t('Missed, not caught up','غياب يحتاج تعويض')+' · '+absent.map(id=>bi(r.members[id])).join(t(', ','، ')))}
        if(missing.length){tags.push('await');lines.push(t('Awaiting hand-in','بانتظار التسليم')+' · '+missing.length)}
        if(!lines.length)lines.push(n.work?t('All received work reviewed','تمت مراجعة الحلول المستلمة'):t('Share your class card to invite students','شارك بطاقة صفك حتى ينضمون الطلاب'));
      }else{
        if(!w||w.state==='revise'){tags.push('todo');lines.push(w?t('Revise and resubmit','عدل الحل وسلمه من جديد'):bi(l.task))}
        if(l.attendance==='absent'){tags.push('miss');lines.push(w?.state==='done'?t('Missed lesson recovered','تم تعويض الغياب'):t('You missed this lesson','غبت عن هالحصة'))}
        if(w?.state==='sent'){tags.push('await');lines.push(t('Submitted · Waiting for review','تم التسليم · بانتظار التصحيح'))}
        if(w?.state==='done'){tags.push('done');lines.push(t('Reviewed','تم التصحيح')+(Number.isInteger(w.score)?' · <bdi dir="ltr">'+w.score+' / 10</bdi>':''))}
        if(w?.feedback)lines.push(t('Feedback','ملاحظة المدرس')+' · '+bi(w.feedback));
        if(l.questions.length){
          tags.push('ask');
          for (const q of l.questions) lines.push(bi(q.text)+' · '+(q.reply?bi(q.reply):t('Awaiting reply','بانتظار الرد')));
        }
      }
      if(Number.isInteger(s.marks?.[l.id])){
        tags.push('saved');lines.push(icon('flag8')+' '+t('Saved at ','محفوظة عند ')+'<bdi>'+stamp(s.marks[l.id])+'</bdi>');
      }
      return {l,tags,lines,priority:tags.includes('todo')||teacher&&tags.includes('ask')?0:tags.includes('miss')&&w?.state!=='done'?1:2};
    }).sort((a,b)=>a.priority-b.priority||(a.l.due||'~').localeCompare(b.l.due||'~'));
  }
  const due=l=>l.due?' · '+t('Due ','التسليم ')+date(l.due):'';
  function queue(){
    const all=work();
    const filters={all:t('All','الكل'),todo:teacher?t('Review','للتصحيح'):t('To do','مطلوب'),ask:teacher?t('Open questions','أسئلة جديدة'):t('My questions','أسئلتي'),miss:teacher?t('Catch-up','تعويض الغياب'):t('Missed','ما فاتني'),await:teacher?t('Awaiting work','بانتظار التسليم'):t('Sent','سلمتها'),...(!teacher?{done:t('Results','نتائجي')}:{}),saved:t('Saved','المحفوظات')};
    const list=k=>all.filter(x=>k==='all'||x.tags.includes(k)), selected=Object.hasOwn(filters,s.workFilter)?s.workFilter:'all';
    const top=pageHead(teacher?t('Class inbox','مركز المتابعة'):t('My assignments','واجباتي ونتائجي'),r?classLabel():teacher?t('Publish your first assignment to start reviewing work.','أضف صف وانشر أول واجب حتى تتابع حلول الطلاب وأسئلتهم.'):t('Join your class to see assignments here.','انضم لصفك حتى تظهر واجباتك هنا.'),r?btn(teacher?'settings':'classes8',t('Classes','صفوفي'),'outline','book'):classAction());
    if(!all.length)return top+(r?next():'')+library()+extras();
    return top+`<div class="filters8">${Object.entries(filters).map(([k,v])=>btn('workFilter',v+' <b>'+list(k).length+'</b>','outline','','data-value="'+k+'" aria-pressed="'+(k===selected)+'"')).join('')}</div>
    <div class="queue8">${list(selected).map(({l,lines,priority})=>`<article class="paper">
     <i class="level8-${priority}">${icon(priority===0?'homework':priority===1?'clock':'book')}</i>
     <div><small>${bi(r.subject)}${due(l)}</small><h3>${bi(l.title)}</h3>${lines.map(x=>'<p>'+x+'</p>').join('')}</div>
     ${btn('lesson',t('Open lesson','فتح الحصة'),'outline','book','data-id="'+e(l.id)+'"')}</article>`).join('')||
     `<div class="paper empty8">${icon('check')} ${t('Nothing here for this class.','ماكو حصص ضمن هذا الفلتر.')} ${btn('workFilter',t('View all','عرض الكل'),'lite','','data-value="all"')}</div>`}</div>`;
  }
  function next(){
    const first=work()[0];
    if(!first)return `<div class="first8">${sub(teacher?t('Your card is ready','بطاقة صفك جاهزة'):t('You’re in!','انضميت للصف'),teacher?t('Add your own recording link or adapt a template below.','حضر أول واجب برابط فيديو خاص بيك أو استخدم حصة جاهزة من الأسفل.'):t('Your teacher hasn’t posted yet. Create your student ID or practice below.','المدرس بعده ما نشر حصة. جهز هويتك وجرب حصص التدريب.'))}${btn('notes8',noteName,'outline','edit')}</div>`;
    const {l,priority}=first;
    return `<div class="next8">
      ${action('lesson',priority<2?'clock':'book',(priority===0?(teacher?t('Needs your reply','يحتاج ردك'):t('Next assignment','واجبك التالي')):priority===1?t('Catch up','تعويض الغياب'):t('Review lesson','راجع الحصة'))+' · '+bi(l.title),bi(r.subject)+due(l),'data-id="'+e(l.id)+'"')}
      ${action('queue','homework',teacher?t('Class inbox','مركز المتابعة'):t('My results','واجباتي ونتائجي'),teacher?t('Questions, work and absences','الأسئلة والتصحيح والغياب'):t('Feedback and questions','الملاحظات وأسئلتي'))}
      ${action('notes8','edit',noteName,teacher?t('Draft an assignment','حضر واجب جديد'):t('Keep your own notes','احفظ ملاحظاتك'))}</div>`;
  }
  function pad(){
    const pad=s.pad||{};
    return `<form data-form="notes8"><p>${teacher?t('Plan a lesson before publishing. This private draft stays in this browser.','حضر الحصة قبل النشر. المسودة تنحفظ بهذا المتصفح لحسابك فقط.'):t('Save revision notes in this browser. They are not sent to your teacher.','احفظ ملاحظاتك بهذا المتصفح لحسابك فقط. ما تنرسل للمدرس.')}</p>
     ${inp('title',teacher?t('Lesson title','عنوان الحصة'):t('Topic','الموضوع'),'maxlength="88" value="'+e(pad.title)+'"')}
     ${area('body',teacher?t('Explanation','شرح الحصة'):t('What I learned','شنو فهمت؟'),1200,'',pad.body||'',false)}
     ${area('task',teacher?t('Assignment','سؤال الواجب'):t('What to revisit','شنو أراجع بعد؟'),650,'',pad.task||'',false)}
     ${submit(t('Save on this device','حفظ على الجهاز'),'save')}
     ${teacher&&r?btn('usePad8',t('Review for publication','راجع قبل النشر')+' · '+bi(r.subject),'outline','book'):''}
     ${s.pad?btn('clearPad8',t('Clear this draft','مسح المسودة'),'lite','close'):''}</form>`;
  }
  return {bookmark,bar,start,directory,queue,profile,library,next,practice,pad,noteName,extras};
}
