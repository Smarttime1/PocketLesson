// PocketLesson | Cloudflare module Worker | D1 binding: DB | optional R2 binding: BUCKET
// The same classroom rules run inside the portable preview and behind the SQLite API.
const units = {
  force: {
    title: ['Newton’s second law', 'قانون نيوتن الثاني'],
    body: [
      'Both carts start at rest. The same 4 N net force acts on 1 kg and 2 kg. The heavier cart accelerates half as much. Watch the simulation clock during slow motion.',
      'تبدأ العربتان من السكون. تؤثر قوة محصلة مقدارها ٤ نيوتن في كتلتين ١ و٢ كغم. تتسارع الأثقل بنصف تسارع الأخف. راقب زمن المحاكاة أثناء العرض البطيء.',
    ],
    task: [
      'What is the acceleration of each cart? Explain why they travel different distances.',
      'احسب تسارع كل عربة. ليش قطعن مسافتين مختلفتين؟',
    ],
  },
  speed: {
    title: ['Distance and speed', 'المسافة والسرعة'],
    body: [
      'A cart moves 12 metres along a straight track in 4 seconds. Average speed equals total distance divided by time.',
      'تقطع العربة ١٢ متراً بخط مستقيم خلال ٤ ثوانٍ. السرعة المتوسطة تساوي المسافة الكلية مقسومة على الزمن.',
    ],
    task: [
      'Calculate the average speed. At that speed, how far would it travel in 6 seconds?',
      'احسب السرعة المتوسطة. شكد تقطع العربة خلال ٦ ثوانٍ إذا بقيت سرعتها نفسها؟',
    ],
  },
};
class ClassroomError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
function check(value, code = 'invalid') {
  if (!value) throw new ClassroomError(code);
}
function field(value, max, required = true) {
  check(typeof value === 'string');
  const s = value.trim();
  check(s.length <= max && (!required || s.length > 0));
  return s;
}
function credentials(p) {
  const login = field(p.username, 32).toLowerCase();
  check(/^[a-z0-9][a-z0-9._-]{2,31}$/.test(login), 'username');
  check(
    typeof p.password === 'string' && p.password.length >= 8 && p.password.length <= 128,
    'password',
  );
  return login;
}
function cleanCode(value) {
  const code = field(value, 32).replace(/[\s-]/g, '').toUpperCase();
  check(/^[A-Z2-9]{8}$/.test(code), 'code');
  return code;
}
function randomCode(bytes) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(bytes, (v) => chars[v % 32]).join('');
}
function schoolDetails(p) {
  const school = field(p.school, 80).replace(/\s+/g, ' ');
  check(['public', 'private'].includes(p.kind), 'school');
  return { school, kind: p.kind };
}
function account(p, uid) {
  check(['student', 'teacher'].includes(p.role));
  const me = { id: uid, name: field(p.name, 48), role: p.role, demo: false };
  if (p.username) me.username = field(p.username, 32).toLowerCase();
  if (me.role === 'teacher') Object.assign(me, schoolDetails(p));
  return { me };
}
// A correction keeps the same account ID. No role changes after enrollment or class creation.
function correctedProfile(old, p, joined) {
  check(old && !old.demo, 'auth');
  const role = p.role ?? old.role;
  check(role === old.role || !joined, 'roleLocked');
  const username = credentials(p);
  const me = account({ ...p, role, username }, old.id).me;
  check(!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(me.name), 'invalid');
  return me;
}
function roomKey(r) {
  return JSON.stringify(
    [r.school, r.kind, r.grade, r.section, r.subject].map((x) =>
      String(x ?? '')
        .normalize('NFKC')
        .trim()
        .toLowerCase()
        .replace(/[\u0640\u064B-\u065F]/gu, '')
        .replace(/\s+/gu, ' '),
    ),
  );
}
function classDetails(p) {
  return {
    ...schoolDetails(p),
    grade: field(p.grade, 42),
    section: field(p.section, 24),
    subject: field(p.subject, 54),
  };
}
function videoSource(input) {
  if (input === 'force' || input === 'speed') return input;
  const src = field(input, 1600);
  let u;
  try {
    u = new URL(src);
  } catch {
    throw new ClassroomError('video');
  }
  check(
    u.protocol === 'https:' && !u.username && !u.password && /\.(mp4|webm)$/i.test(u.pathname),
    'video',
  );
  return u.href;
}
function validateDate(day) {
  if (!day) return '';
  check(
    /^\d{4}-\d\d-\d\d$/.test(day) &&
      Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0, 10) === day,
    'date',
  );
  return day;
}
function summary(r, report = false) {
  const basic = {
    code: r.code,
    teacher: r.teacher,
    school: r.school || '',
    kind: r.kind || '',
    grade: r.grade,
    section: r.section || '',
    subject: r.subject,
    locked: !!r.locked,
  };
  if (report) {
    basic.size = Object.keys(r.members).length;
    basic.total = r.lessons.length;
    basic.waiting = r.lessons.reduce(
      (n, l) =>
        n +
        l.questions.filter((q) => !q.reply).length +
        Object.values(l.work).filter((w) => w.state === 'sent').length,
      0,
    );
  }
  return basic;
}
function view(me, room, rooms) {
  if (!room) return { me, room: null, rooms };
  const owner = room.owner === me.id && me.role === 'teacher';
  check(owner || (me.role === 'student' && Object.hasOwn(room.members, me.id)), 'access');
  const lessons = room.lessons.map((l) => {
    const { work, questions, attendance = {}, tickets = {}, trials = {}, ...info } = l;
    if (owner) return { ...info, work, questions, attendance, tickets, trials };
    return {
      ...info,
      attendance: attendance[me.id] || '',
      mine: work[me.id] || null,
      questions: questions.filter((q) => q.from === me.id),
    };
  });
  return {
    me,
    rooms,
    room: {
      ...summary(room),
      lessons,
      ...(owner
        ? { members: room.members, passes: room.passes || {} }
        : { pass: room.passes?.[me.id] || '' }),
    },
  };
}
// Call inside a database transaction. Never accept the acting identity from a request body.
function classroom(
  repo,
  me,
  op,
  p = {},
  uid = () => crypto.randomUUID(),
  now = Date.now(),
  hasClip = false,
) {
  check(me, 'auth');
  const teacher = me.role === 'teacher';
  if (
    [
      'publish',
      'review',
      'reply',
      'editRoom',
      'createRoom',
      'attendance',
      'enrollment',
      'issue',
      'returnWork',
      'revoke',
    ].includes(op)
  )
    check(teacher, 'access');
  if (['join', 'submit', 'ask'].includes(op)) check(!teacher, 'access');
  const assigned = repo.list(me.id);
  const rooms = assigned.map((item) => summary(item, teacher));
  if (op === 'createRoom' || op === 'editRoom') {
    check(teacher, 'access');
    const fresh = op === 'createRoom';
    const old = fresh ? null : repo.get(cleanCode(p.code));
    if (!fresh) check(old && old.owner === me.id, 'access');
    check(!fresh || assigned.length < 40, 'limit');
    const details = classDetails(p);
    check(
      !assigned.some((item) => item.code !== old?.code && roomKey(item) === roomKey(details)),
      'duplicate',
    );
    const r = old || {
      code: repo.unique(),
      owner: me.id,
      teacher: me.name,
      members: {},
      passes: {},
      locked: false,
      lessons: [],
    };
    Object.assign(r, details);
    repo.put(r);
    return view(me, r, [summary(r, true), ...rooms.filter((i) => i.code !== r.code)]);
  }
  const target = p.code ? cleanCode(p.code) : rooms[0]?.code;
  if (!target && op === 'state') return view(me, null, rooms);
  if (!target) check(false, 'classFirst');
  if (op !== 'state' && op !== 'join' && rooms.length > 1) check(p.code, 'classFirst');
  const r = repo.get(target);
  check(r, 'code');
  if (op === 'join') {
    check(!teacher, 'access');
    check(!r.demo, 'code');
    if (!Object.hasOwn(r.members, me.id)) {
      check(!r.locked, 'locked');
      check(Object.keys(r.members).length < 120 && rooms.length < 60, 'limit');
      r.members[me.id] = me.name;
      r.passes ??= {};
      r.passes[me.id] = uid().replace(/-/g, '').slice(0, 12).toUpperCase();
      repo.put(r);
      rooms.unshift(summary(r));
    }
    return view(me, r, rooms);
  }
  check(teacher ? r.owner === me.id : Object.hasOwn(r.members, me.id), 'access');
  if (op === 'state') {
    // Older classes retain their original enrolment and get stable card numbers.
    const needs = Object.keys(r.members).filter((k) => !r.passes?.[k]);
    if (needs.length) {
      r.passes ??= {};
      for (const id of needs) r.passes[id] = uid().replace(/-/g, '').slice(0, 12).toUpperCase();
      repo.put(r);
    }
    return view(me, r, rooms);
  }
  const lesson = r.lessons.find((l) => l.id === p.lesson);
  if (op === 'enrollment') {
    check(typeof p.locked === 'boolean');
    r.locked = p.locked;
  } else if (op === 'publish') {
    check(teacher, 'access');
    check(r.lessons.length < 120, 'limit');
    const media = hasClip ? 'file' : videoSource(p.media);
    const shelves = p.shelves === undefined ? ['work', 'full'] : p.shelves;
    check(Array.isArray(shelves) && shelves.length >= 1 && shelves.length <= 3 &&
      shelves.every((v) => ['work','full','exam'].includes(v)) && new Set(shelves).size === shelves.length);
    const fresh = {
      shelves: [...shelves],
      id: uid(),
      media,
      title: field(p.title, 88),
      body: field(p.body ?? '', 1200, false),
      task: field(p.task, 650),
      due: validateDate(p.due),
      published: now,
      work: {},
      attendance: {},
      questions: [],
    };
    r.lessons.unshift(fresh);
  } else {
    check(lesson, 'lesson');
    if (op === 'issue' || op === 'revoke' || op === 'returnWork') {
      check(teacher, 'access');
      const id = p.student;
      check(typeof id === 'string' && Object.hasOwn(r.members, id), 'missing');
      const old = lesson.work[id];
      lesson.tickets ??= {};
      lesson.trials ??= {};
      const current = lesson.tickets[id];
      if (op === 'issue') {
        check(!old || old.state === 'revise', 'submitted');
        check(typeof p.measure === 'boolean');
        if (p.measure) check(!old, 'invalid');
        check((current?.serial ?? '') === p.previous, 'stale');
        if (p.measure) lesson.trials[id] ??= { issued: now };
        else if (!old) delete lesson.trials[id];
        lesson.tickets[id] = { serial: uid().replace(/-/g, ''), at: now, measure: p.measure };
      } else {
        check(current && current.serial === p.serial, 'expired');
        if (op === 'returnWork') {
          check(!old || old.state === 'revise', 'submitted');
          const answer = field(p.answer, 1800);
          const asked = field(p.question ?? '', 260, false);
          const second = p.second;
          check(
            Number.isInteger(second) &&
              second >= 0 &&
              second <= (Object.hasOwn(units, lesson.media) ? 14 : 43200),
          );
          if (asked) {
            check(lesson.questions.filter((q) => q.from === id).length < 10, 'limit');
            lesson.questions.push({
              id: uid(),
              from: id,
              second,
              text: asked,
              at: now,
              reply: '',
              source: 'handoff',
            });
          }
          if (current.measure) {
            check(
              typeof p.helped === 'boolean' &&
                (p.elapsed === null ||
                  (Number.isInteger(p.elapsed) && p.elapsed >= 0 && p.elapsed <= 86400)),
            );
            if (p.elapsed === null) delete lesson.trials[id];
            else
              lesson.trials[id] = {
                issued: current.at,
                received: now,
                elapsed: p.elapsed,
                helped: p.helped,
              };
          }
          lesson.work[id] = {
            answer,
            source: 'handoff',
            at: now,
            attempt: (old?.attempt || 0) + 1,
            state: 'sent',
            previous: old?.feedback || '',
          };
        } else if (!old) delete lesson.trials[id];
        delete lesson.tickets[id];
      }
    } else if (op === 'attendance') {
      check(teacher, 'access');
      check(p.records && typeof p.records === 'object' && !Array.isArray(p.records));
      const rows = Object.entries(p.records);
      check(rows.length > 0 && rows.length <= 120);
      check((lesson.rollVersion || 0) === (p.version ?? 0), 'stale');
      for (const [id, value] of rows) {
        check(Object.hasOwn(r.members, id), 'missing');
        check(['present', 'absent', ''].includes(value));
      }
      lesson.attendance ??= {};
      for (const [id, value] of rows) {
        if (value) lesson.attendance[id] = value;
        else delete lesson.attendance[id];
      }
      lesson.rollVersion = (lesson.rollVersion || 0) + 1;
      lesson.rollAt = now;
    } else if (op === 'submit') {
      check(!teacher, 'access');
      const old = lesson.work[me.id];
      check(!old || old.state === 'revise', 'submitted');
      if (lesson.tickets) delete lesson.tickets[me.id];
      if (!old && lesson.trials) delete lesson.trials[me.id];
      lesson.work[me.id] = {
        answer: field(p.answer, 1800),
        at: now,
        attempt: (old?.attempt || 0) + 1,
        state: 'sent',
        previous: old?.feedback || '',
      };
    } else if (op === 'review') {
      check(teacher, 'access');
      check(typeof p.student === 'string' && Object.hasOwn(lesson.work, p.student), 'missing');
      const w = lesson.work[p.student];
      check(w.state === 'sent' && w.attempt === p.attempt, 'stale');
      check(['revise', 'done'].includes(p.decision));
      const raw = String(p.score ?? '').trim();
      check(!raw || /^(?:[0-9]|10)$/.test(raw), 'score');
      const feedback = field(p.feedback, 900);
      w.score = p.decision === 'done' && raw !== '' ? Number(raw) : null;
      w.feedback = feedback;
      w.reviewed = now;
      w.state = p.decision;
    } else if (op === 'ask') {
      check(!teacher, 'access');
      const second = p.second;
      check(
        Number.isInteger(second) &&
          second >= 0 &&
          second <= (Object.hasOwn(units, lesson.media) ? 14 : 43200),
      );
      check(lesson.questions.filter((q) => q.from === me.id).length < 10, 'limit');
      lesson.questions.push({
        id: uid(),
        from: me.id,
        second,
        text: field(p.text, 500),
        at: now,
        reply: '',
      });
    } else if (op === 'reply') {
      check(teacher, 'access');
      const q = lesson.questions.find((q) => q.id === p.question);
      check(q && !q.reply, 'stale');
      q.reply = field(p.text, 900);
      q.replied = now;
    } else throw new ClassroomError('invalid');
  }
  repo.put(r);
  return view(
    me,
    r,
    rooms.map((item) => (item.code === r.code ? summary(r, teacher) : item)),
  );
}


const clipLimit = 12 * 1024 * 1024;
function clipType(bytes) {
  check(bytes.length >= 12 && bytes.length <= clipLimit, 'clip');
  if (bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112) return 'video/mp4';
  if (bytes[0] === 26 && bytes[1] === 69 && bytes[2] === 223 && bytes[3] === 163) return 'video/webm';
  check(false, 'clip');
}

// Public classroom API. Use only with synthetic data during the competition.
// No ChatGPT identity headers or Cloudflare account credentials are used.


const defaultSite = 'https://pocetlesson.netlify.app';
const siteSpace = 'pocketlesson-public-v1';
const encoder = new TextEncoder();
const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (bytes) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2,'0')).join('');
const hash = async (s) => hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
const expiryMS = 12 * 3600 * 1000;
const statusFor = { auth:401, login:401, access:403, registered:403, missing:404,
  roleLocked:409, wrongRole:409, taken:409, duplicate:409, stale:409, submitted:409, rate:429, noUpload:400, limit:413 };
const attempts = new Map();
// A short best-effort burst guard per isolate. No raw client address in D1.
// For more sustained use add the Cloudflare rate-limiting binding AUTH_LIMIT.
async function guard(request,env) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return;
  const key = await hash(ip);
  if (env.AUTH_LIMIT) {
    check((await env.AUTH_LIMIT.limit({key})).success,'rate');
    return;
  }
  const now = Date.now();
  if (attempts.size >= 2048) {
    for (const [k,x] of attempts) if (x.end<=now) attempts.delete(k);
    if (attempts.size>=2048) attempts.delete(attempts.keys().next().value);
  }
  let item=attempts.get(key);
  if (!item || item.end<=now) attempts.set(key,item={n:0,end:now+60_000});
  check(++item.n <= 12,'rate');
}
async function proof(password,salt) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:100000,
    salt:encoder.encode(salt)},key,256);
  return hex(bits);
}
function same(a,b) {
  if(typeof b!=='string'||a.length!==b.length)return false;
  let different=0;
  for (let i=0;i<a.length;i++) different |= a.charCodeAt(i)^b.charCodeAt(i);
  return different===0;
}
const json = (body,status=200) => Response.json(body,{status});
async function checkTables(db) {
  if(!db) return false;
  // Check every required column without returning a single user record.
  await db.prepare('SELECT space,login,profile,salt,verifier FROM pl_account WHERE space=? LIMIT 0').bind(siteSpace).all();
  await db.prepare('SELECT space,ticket,profile,pair,expiry FROM pl_profile_session WHERE space=? LIMIT 0').bind(siteSpace).all();
  await db.prepare('SELECT space,code,teacher,label,body,version FROM pl_class WHERE space=? LIMIT 0').bind(siteSpace).all();
  return true;
}
async function dataRequest(req,env) {
  const type=req.headers.get('content-type')?.split(';')[0].trim();
  const multi=type==='multipart/form-data';
  check(type==='application/json'||multi);
  const max=multi ? clipLimit+24_000 : 28_000;
  check(Number(req.headers.get('content-length')||0)<=max,'limit');
  // A missing Content-Length must not allow unbounded buffering.
  const reader=req.body?.getReader();
  check(reader);
  const chunks=[];
  let total=0;
  for (;;) {
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>max){await reader.cancel();throw new ClassroomError('limit');}
    chunks.push(value);
  }
  const bytes=await new Blob(chunks).arrayBuffer();
  try {
    if (multi) {
      check(env.BUCKET,'noUpload');
      const form=await new Response(bytes,{headers:{'Content-Type':req.headers.get('content-type')}}).formData();
      const p=JSON.parse(form.get('data'));
      const file=form.get('clip');
      check(file?.size && file.size<=clipLimit,'clip');
      const clip=await file.arrayBuffer();
      return {op:'publish',p,clip,mime:clipType(new Uint8Array(clip))};
    }
    const {op,data}=JSON.parse(new TextDecoder().decode(bytes));
    return {op,p:data};
  } catch(e) {
    if(e instanceof ClassroomError)throw e;
    throw new ClassroomError('invalid');
  }
}
async function api(req,env,url) {
  const db=env.DB;
  if(req.method==='GET' && (url.pathname==='/'||url.pathname==='/health')) {
    let ok=false;
    try {ok=await checkTables(db)} catch {}
    return json({service:'PocketLesson',database:ok?'ready':db?'check_tables':'bind_DB',profileEdit:true,uploads:Boolean(env.BUCKET)},ok?200:503);
  }
  const origin = env.SITE_ORIGIN || defaultSite;
  check(req.headers.get('Origin')===origin,'access');
  const media=/^\/media\/([A-Z2-9]{8})\/([0-9a-f-]{36})$/.exec(url.pathname);
  check(url.pathname==='/api'||media,'missing');
  if (req.method==='OPTIONS')return new Response(null,{status:204});
  check(req.headers.get('X-PocketLesson')==='1','access');
  check(db,'server');
  const sql=(q,...params)=>db.prepare(q).bind(siteSpace,...params);
  const now=Date.now();
  const raw=req.headers.get('X-PL-Profile')||'';
  check(!raw||/^[0-9a-f]{64}$/.test(raw),'auth');
  const ticket=await hash(raw);
  const session=raw ? await sql(`SELECT a.profile FROM pl_profile_session s
    JOIN pl_account a ON a.space=s.space AND a.login=json_extract(s.profile,'$.username')
      AND json_extract(a.profile,'$.id')=json_extract(s.profile,'$.id')
    WHERE s.space=? AND s.ticket=? AND s.pair IS NULL AND s.expiry>?`,ticket,now).first():null;
  const actor=session?JSON.parse(session.profile):null;
  if(media && req.method==='GET'){
    check(actor,'auth');
    check(env.BUCKET,'missing');
    const row=await sql('SELECT body FROM pl_class WHERE space=? AND code=?',media[1]).first();
    const room=row&&JSON.parse(row.body);
    check(room&&(room.owner===actor.id||Object.hasOwn(room.members,actor.id))&&room.lessons.some(l=>l.id===media[2]&&l.media==='file'),'missing');
    const obj=await env.BUCKET.get(siteSpace+'/'+media[1]+'/'+media[2]);
    check(obj,'missing');
    return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'video/mp4'}});
  }
  check(req.method==='POST' && url.pathname==='/api','missing');
  if (req.headers.get('content-type')?.startsWith('multipart/form-data')){
    check(actor?.role==='teacher','access');
    check(env.BUCKET,'noUpload');
  }
  const {op,p,clip,mime}=await dataRequest(req,env);
  check(p&&typeof p==='object'&&!Array.isArray(p)&&typeof op==='string');
  check(op!=='demo','auth');
  if(op==='logout') {
    if(raw) await sql('DELETE FROM pl_profile_session WHERE space=? AND ticket=?',ticket).run();
    return json({me:null,profileTicket:''});
  }
  if(op==='state'&&!actor){
    check(await checkTables(db),'server');
    return json({me:null,profileTicket:'',profileEdit:true,uploads:Boolean(env.BUCKET)});
  }
  const uid=()=>crypto.randomUUID();
  const signing=op==='register'||op==='login';
  let me=actor, replacement='';
  if(op==='profile'){
    check(actor && !actor.demo,'auth');
    await guard(req,env);
    const current=await sql('SELECT salt,verifier,profile FROM pl_account WHERE space=? AND login=?',actor.username).first();
    check(current && JSON.parse(current.profile).id===actor.id,'auth');
    const memberPath='$.members."'+actor.id+'"';
    const belongs=await sql('SELECT 1 AS found FROM pl_class WHERE space=? AND (teacher=? OR json_type(body,?) IS NOT NULL) LIMIT 1',actor.id,memberPath).first();
    me=correctedProfile(actor,p,!!belongs);
    check(same(await proof(p.password,current.salt),current.verifier),'login');
    const collision=await sql('SELECT 1 AS used FROM pl_account WHERE space=? AND login=? AND login<>?',me.username,actor.username).first();
    check(!collision,'taken');
    // Correlate all writes with this exact reauthenticated update. A stale request cannot
    // change a different account or write a class after losing a race with an enrollment.
    const marker=crypto.randomUUID();
    const stored=JSON.stringify({...me,revision:marker});
    replacement=hex(randomBytes(32));
    const guardSQL='EXISTS (SELECT 1 FROM pl_account WHERE space=? AND login=? AND profile=?)';
    const guardArgs=[siteSpace,me.username,stored];
    const results=await db.batch([
      db.prepare(`UPDATE OR IGNORE pl_account SET login=?,profile=?
        WHERE space=? AND login=? AND profile=? AND EXISTS (
          SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)
        AND (?=1 OR NOT EXISTS (SELECT 1 FROM pl_class WHERE space=? AND
          (teacher=? OR json_type(body,?) IS NOT NULL)))`).bind(me.username,stored,siteSpace,actor.username,current.profile,
             siteSpace,ticket,now,actor.role===me.role?1:0,siteSpace,actor.id,memberPath),
      db.prepare(`UPDATE pl_class SET body=json_set(body,?,?),version=version+1 WHERE space=?
          AND (teacher=? OR json_type(body,?) IS NOT NULL) AND ?<>? AND ${guardSQL}`)
        .bind(me.role==='teacher'?'$.teacher':memberPath,me.name,siteSpace,actor.id,memberPath,me.name,actor.name,...guardArgs),
      sql("DELETE FROM pl_profile_session WHERE space=? AND json_extract(profile,'$.id')=? AND "+guardSQL,actor.id,...guardArgs),
      db.prepare('INSERT INTO pl_profile_session(space,ticket,profile,pair,expiry) SELECT ?,?,?,NULL,? WHERE '+guardSQL)
        .bind(siteSpace,await hash(replacement),JSON.stringify(me),now+expiryMS,...guardArgs),
    ]);
    check(results[0].meta.changes===1 && results[3].meta.changes===1,'stale');
  }
  if(signing){
    await guard(req,env);
    const login=credentials(p);
    const candidate=op==='register'?account(p,uid()).me:null;
    const old=await sql('SELECT salt,verifier,profile FROM pl_account WHERE space=? AND login=?',login).first();
    const salt=op==='login'&&old?old.salt:hex(randomBytes(16));
    const verifier=await proof(p.password,salt);
    if(op==='register'){
      check(!old,'taken');
      const saved=await sql('INSERT OR IGNORE INTO pl_account(space,login,profile,salt,verifier) VALUES(?,?,?,?,?)',login,JSON.stringify(candidate),salt,verifier).run();
      check(saved.meta.changes===1,'taken');
      me=candidate;
    }else{
      check(old&&same(verifier,old.verifier),'login');
      me=JSON.parse(old.profile);
      check(!p.expectedRole || p.expectedRole===me.role,'wrongRole');
    }
  }
  check(me&&!me.demo,'auth');
  delete me.revision;
  const wanted=op!=='profile' && typeof p.code==='string'?p.code.toUpperCase().replace(/[\s-]/g,''):'';
  const rows=(await sql('SELECT version,body FROM pl_class WHERE space=? AND (teacher=? OR json_type(body,?) IS NOT NULL OR code=?) ORDER BY rowid DESC LIMIT 61',me.id,'$.members."'+me.id+'"',wanted).all()).results;
  const all=rows.map(x=>({version:x.version,room:JSON.parse(x.body)}));
  let dirty=null;
  const repo={
    unique:()=>randomCode(randomBytes(8)),
    list:id=>all.map(x=>x.room).filter(r=>r.owner===id||Object.hasOwn(r.members,id)),
    get:code=>all.find(x=>x.room.code===code)?.room,
    put:r=>{dirty=r}
  };
  const value=classroom(repo,me,signing||replacement?'state':op,signing||replacement?{}:p,uid,now,!!clip);
  if(replacement)value.profileTicket=replacement;
  value.profileEdit=true;
  if(dirty){
    const old=all.find(x=>x.room===dirty);
    const body=JSON.stringify(dirty);
    check(encoder.encode(body).length<1_800_000,'limit');
    const label=roomKey(dirty);
    const object=clip?siteSpace+'/'+dirty.code+'/'+dirty.lessons[0].id:'';
    if(clip)await env.BUCKET.put(object,clip,{httpMetadata:{contentType:mime}});
    try {
      const saved=old?
        await db.prepare('UPDATE OR IGNORE pl_class SET label=?, body=?, version=version+1 WHERE space=? AND code=? AND version=? AND EXISTS (SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)').bind(label,body,siteSpace,dirty.code,old.version,siteSpace,ticket,now).run():
        await sql(`INSERT OR IGNORE INTO pl_class(space,code,teacher,label,body) SELECT ?,?,?,?,?
          WHERE EXISTS (SELECT 1 FROM pl_profile_session WHERE space=? AND ticket=? AND expiry>?)`,dirty.code,dirty.owner,label,body,siteSpace,ticket,now).run();
      check(saved.meta.changes===1,'stale');
    }catch(e){
      if(object)await env.BUCKET.delete(object);
      throw e;
    }
  }
  if(signing){
    const token=hex(randomBytes(32));
    await db.batch([
      sql('DELETE FROM pl_profile_session WHERE space=? AND (ticket=? OR expiry<=?)',ticket,now),
      sql('INSERT INTO pl_profile_session(space,ticket,profile,pair,expiry) VALUES (?,?,?,?,?)',await hash(token),JSON.stringify(me),null,now+expiryMS)
    ]);
    value.profileTicket=token;
  }
  value.uploads=Boolean(env.BUCKET);
  return json(value);
}

export default {
  async fetch(request,env) {
    let result;
    try {result=await api(request,env,new URL(request.url))}
    catch(e) {
      const code=e instanceof ClassroomError?e.code:'server';
      result=json({error:code},code==='server'?503:Object.hasOwn(statusFor,code)?statusFor[code]:400);
    }
    const h=new Headers(result.headers);
    h.set('Cache-Control','no-store');
    h.set('X-Content-Type-Options','nosniff');
    h.set('Referrer-Policy','no-referrer');
    h.set('Vary','Origin');
    const site=env.SITE_ORIGIN||defaultSite;
    if(request.headers.get('Origin')===site){
      h.set('Access-Control-Allow-Origin',site);
      h.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');
      h.set('Access-Control-Allow-Headers','Content-Type,X-PocketLesson,X-PL-Profile');
      h.set('Access-Control-Max-Age','600');
    }
    return new Response(result.body,{status:result.status,headers:h});
  }
};
