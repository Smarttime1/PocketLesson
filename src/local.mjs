import { credentials, account, demoClass, randomCode, check, classroom } from './core.mjs';

import { clipType } from './media.mjs';
// A local classroom is a sandbox. Its owner can inspect or change all browser data.
export function portable(storage, webCrypto = globalThis.crypto, clips = null) {
  const key = 'pocketlesson.v1';
  let saved = '',
    volatile = false;
  try {
    storage.setItem(key + '.test', '1');
    storage.removeItem(key + '.test');
    saved = storage.getItem(key) || '';
  } catch {
    volatile = true;
  }
  const random = (n) => webCrypto.getRandomValues(new Uint8Array(n));
  const hex = (a) => Array.from(a, (n) => n.toString(16).padStart(2, '0')).join('');
  const uid = () => hex(random(16));
  async function digest(pw, salt) {
    check(webCrypto?.subtle, 'crypto');
    const enc = new TextEncoder();
    const k = await webCrypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    return hex(
      new Uint8Array(
        await webCrypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: enc.encode(salt) },
          k,
          256,
        ),
      ),
    );
  }
  async function run(op, p = {}, clip = null) {
    if (!volatile) saved = storage.getItem(key) || '';
    const db = saved ? JSON.parse(saved) : { accounts: [], rooms: [], me: null, pair: null };
    // Preserve the student's original membership when upgrading a v1 demo.
    if (db.pair && !db.pair.teacher.peer) {
      const t = db.pair.teacher;
      t.peer = db.pair.student.id;
      t.school ??= 'مدرسة الأفق';
      t.kind ??= 'public';
      const original = db.rooms.find((x) => x.code === 'PL8K4M72' && x.owner === t.id);
      if (original) {
        original.school ??= ['Horizon School', 'مدرسة الأفق'];
        original.kind ??= 'public';
        original.section ??= ['A', 'أ'];
      }
      if (db.me?.id === t.id) db.me = t;
    }
    const repo = {
      unique: () => unique(),
      list(id) {
        return db.rooms.filter((r) => r.owner === id || Object.hasOwn(r.members, id));
      },
      get(code) {
        return db.rooms.find((r) => r.code === code);
      },
      put(r) {
        if (!this.get(r.code)) db.rooms.unshift(r);
      },
    };
    const unique = () => {
      let code;
      do {
        code = randomCode(random(8));
      } while (code === 'PL8K4M72' || repo.get(code));
      return code;
    };
    if (op === 'logout') db.me = null;
    if (op === 'demo') {
      check(['teacher', 'student'].includes(p.role) && (!db.me || db.me.demo), 'access');
      if (!db.pair) {
        const ex = demoClass('PL8K4M72', uid, Date.now());
        repo.put(ex.room);
        db.pair = ex.pair;
      }
      db.me = db.pair[p.role];
    }
    if (op === 'register' || op === 'login') {
      const login = credentials(p);
      const old = db.accounts.find((a) => a.login === login);
      if (op === 'register') {
        check(!old, 'taken');
        const { me } = account(p, uid());
        const salt = hex(random(16));
        const proof = await digest(p.password, salt);
        db.accounts.push({ login, me, salt, proof });
        db.me = me;
      } else {
        check(old && old.proof === (await digest(p.password, old.salt)), 'login');
        db.me = old.me;
      }
    }
    const action = ['login', 'register', 'demo', 'logout'].includes(op) ? 'state' : op;
    if (!db.me) check(action === 'state', 'auth');
    const result = db.me
      ? classroom(repo, db.me, action, action === op ? p : {}, uid, Date.now(), Boolean(clip))
      : { me: null };
    let fileId;
    if (clip) {
      check(op === 'publish' && clips && !volatile, 'space');
      const mime = clipType(new Uint8Array(await clip.arrayBuffer()));
      fileId = result.room.lessons[0].id;
      await clips.put(fileId, new Blob([clip], { type: mime }));
    }
    if (op !== 'state') {
      if (!volatile) {
        if ((storage.getItem(key) || '') !== saved) {
          if (fileId) await clips.remove(fileId);
          check(false, 'stale');
        }
        const next = JSON.stringify(db);
        try {
          storage.setItem(key, next);
        } catch {
          if (fileId) await clips.remove(fileId);
          check(false, 'space');
        }
        saved = next;
      } else saved = JSON.stringify(db);
    }
    return { ...result, volatile };
  }
  return run;
}
