import { clipType } from '../src/media.mjs';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import {
  check,
  ClassroomError,
  credentials,
  demoClass,
  account,
  classroom,
  randomCode,
} from '../src/core.mjs';
const derive = promisify(scrypt);
const digest = (value) => createHash('sha256').update(value).digest('hex');
const LIFE = 7 * 86400 * 1000;

export function createSchool(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;PRAGMA journal_mode=WAL;');
  db.exec(
    'CREATE TABLE IF NOT EXISTS accounts (login TEXT PRIMARY KEY,identity TEXT NOT NULL,salt BLOB NOT NULL,verifier BLOB NOT NULL);' +
      'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,body TEXT NOT NULL);' +
      'CREATE TABLE IF NOT EXISTS recordings(lesson TEXT PRIMARY KEY,room TEXT REFERENCES rooms(code),mime TEXT NOT NULL,bytes BLOB NOT NULL);' +
      'CREATE TABLE IF NOT EXISTS roster(userId TEXT,room TEXT REFERENCES rooms(code),PRIMARY KEY(userId,room));' +
      'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,identity TEXT NOT NULL,pair TEXT,expiry INTEGER NOT NULL);',
  );
  const sql = (s) => db.prepare(s);
  function tx(task) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = task();
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  const repo = {
    get(code) {
      const row = sql('SELECT body FROM rooms WHERE code=?').get(code ?? '');
      return row ? JSON.parse(row.body) : null;
    },
    list(id) {
      return sql(
        'SELECT r.body FROM rooms r JOIN roster m ON r.code=m.room WHERE userId=? ORDER BY m.rowid DESC',
      )
        .all(id)
        .map((r) => JSON.parse(r.body));
    },
    put(r) {
      sql(
        'INSERT INTO rooms(code,body) VALUES(?,?) ON CONFLICT(code) DO UPDATE SET body=excluded.body',
      ).run(r.code, JSON.stringify(r));
      const link = sql('INSERT OR IGNORE INTO roster(userId,room) VALUES(?,?)');
      for (const id of [r.owner, ...Object.keys(r.members)]) link.run(id, r.code);
    },
  };
  function unique() {
    let c;
    do {
      c = randomCode(randomBytes(8));
    } while (repo.get(c));
    return c;
  }
  async function act(op, p = {}, raw = '', clip = null) {
    const hash = digest(raw);
    function start(me, pair = null) {
      const token = randomBytes(32).toString('hex');
      sql('DELETE FROM sessions WHERE token=? OR expiry<=?').run(hash, Date.now());
      sql('INSERT INTO sessions VALUES (?,?,?,?)').run(
        digest(token),
        JSON.stringify(me),
        pair ? JSON.stringify(pair) : null,
        Date.now() + LIFE,
      );
      return { token, value: classroom(repo, me, 'state') };
    }
    if (op === 'register' || op === 'login') {
      const login = credentials(p);
      const old = sql('SELECT * FROM accounts WHERE login=?').get(login);
      const salt = op === 'login' && old ? old.salt : randomBytes(16);
      const key = await derive(p.password, salt, 64, {
        N: 32768,
        r: 8,
        p: 3,
        maxmem: 64 * 1024 * 1024,
      });
      if (op === 'login') {
        check(old && timingSafeEqual(old.verifier, key), 'login');
        return tx(() => start(JSON.parse(old.identity)));
      }
      return tx(() => {
        check(!sql('SELECT 1 FROM accounts WHERE login=?').get(login), 'taken');
        const { room, me } = account(p, randomUUID(), unique());
        sql('INSERT INTO accounts VALUES (?,?,?,?)').run(login, JSON.stringify(me), salt, key);
        if (room) repo.put(room);
        return start(me);
      });
    }
    return tx(() => {
      const s = sql('SELECT * FROM sessions WHERE token=? AND expiry>?').get(hash, Date.now());
      if (op === 'logout') {
        sql('DELETE FROM sessions WHERE token=?').run(hash);
        return { token: '', value: { me: null } };
      }
      if (op === 'demo') {
        check(['teacher', 'student'].includes(p.role));
        check(!s || s.pair, 'access');
        let pair;
        if (s?.pair) {
          pair = JSON.parse(s.pair);
        } else {
          const ex = demoClass(unique(), randomUUID, Date.now());
          repo.put(ex.room);
          pair = ex.pair;
        }
        return start(pair[p.role], pair);
      }
      if (!s && op === 'state') return { value: { me: null } };
      check(s, 'auth');
      if (clip) check(op === 'publish', 'invalid');
      const value = classroom(
        repo,
        JSON.parse(s.identity),
        op,
        p,
        randomUUID,
        Date.now(),
        Boolean(clip),
      );
      if (clip) {
        const { id } = value.room.lessons[0];
        sql('INSERT INTO recordings VALUES(?,?,?,?)').run(id, value.room.code, clipType(clip), clip);
      }
      return { value };
    });
  }
  function recording(lesson, raw = '') {
    const actor = sql('SELECT identity FROM sessions WHERE token=? AND expiry>?').get(
      digest(raw),
      Date.now(),
    );
    if (!actor) return null;
    return (
      sql(
        'SELECT v.mime,v.bytes FROM recordings v JOIN roster u ON v.room=u.room WHERE v.lesson=? AND u.userId=?',
      ).get(lesson, JSON.parse(actor.identity).id) || null
    );
  }
  return {
    act,
    recording,
    close() {
      db.close();
    },
  };
}
