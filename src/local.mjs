import { credentials, account, correctedProfile, randomCode, check, classroom } from './core.mjs';

import { clipType } from './media.mjs';
// A local classroom is a sandbox. Its owner can inspect or change all browser data.
export function portable(storage, webCrypto = globalThis.crypto, clips = null, sessions = null) {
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
    if (sessions) {
      let session;
      try {
        session = sessions.getItem('pl.offline.user');
      } catch {}
      db.me = db.accounts.find((x) => x.me.id === session)?.me || null;
    }
    if (db.me?.demo) db.me = null;
    check(op !== 'demo', 'auth');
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
        check(!p.expectedRole || p.expectedRole===old.me.role, 'wrongRole');
        db.me = old.me;
      }
    }
    if(op==='profile'){
      const old=db.accounts.find(a=>a.me.id===db.me?.id);
      check(old,'auth');
      const rooms=repo.list(old.me.id);
      const next=correctedProfile(old.me,p,rooms.length>0);
      check(old.proof===await digest(p.password,old.salt),'login');
      check(!db.accounts.some(a=>a!==old&&a.login===next.username),'taken');
      old.login=next.username;
      db.me=old.me=next;
      for(const room of rooms){
        if(next.role==='teacher')room.teacher=next.name;
        else room.members[next.id]=next.name;
      }
    }
    const action = ['login', 'register', 'logout', 'profile'].includes(op) ? 'state' : op;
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
    const currentAccount = db.me;
    if (sessions) db.me = null;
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
    if (sessions && ['register', 'login', 'logout'].includes(op)) {
      if (currentAccount) sessions.setItem('pl.offline.user', currentAccount.id);
      else sessions.removeItem('pl.offline.user');
    }
    return { ...result, volatile, profileEdit:true };
  }
  return run;
}
