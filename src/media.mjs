import { check } from './core.mjs';
export const clipLimit = 12 * 1024 * 1024;
export function clipType(bytes) {
  check(bytes.length >= 12 && bytes.length <= clipLimit, 'clip');
  if (bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112) return 'video/mp4';
  if (bytes[0] === 26 && bytes[1] === 69 && bytes[2] === 223 && bytes[3] === 163) return 'video/webm';
  check(false, 'clip');
}
// Only the standalone build uses this store. The SQLite service never accepts
// a path from the browser; it binds a file to a server-issued lesson ID.
export function clipStore(factory) {
  let ready;
  function connect() {
    if (!ready)
      ready = new Promise((resolve, reject) => {
        const task = factory.open('pocketlessonClips', 1);
        task.onupgradeneeded = () => task.result.createObjectStore('recordings');
        task.onsuccess = () => resolve(task.result);
        task.onerror = () => reject(task.error);
        task.onblocked = () => reject(new Error('blocked'));
      });
    return ready;
  }
  async function run(op, id, value) {
    try {
      const db = await connect();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('recordings', op === 'get' ? 'readonly' : 'readwrite');
        const store = tx.objectStore('recordings');
        const req = op === 'put' ? store.put(value, id) : store[op](id);
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } catch {
      check(false, 'space');
    }
  }
  return {
    get: (id) => run('get', id),
    put: (id, file) => run('put', id, file),
    remove: (id) => run('delete', id),
  };
}
