import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
// Executes the exact SQL and schema of the private worker using a throwaway local DB.
export function testSpace() {
  const database = new DatabaseSync(':memory:');
  database.exec(readFileSync(new URL('../drizzle/0000_pocketlesson.sql', import.meta.url), 'utf8'));
  const objects = new Map();
  const DB = {
    prepare(sql) {
      return {
        bind(...params) {
          const command = database.prepare(sql);
          return {
            first: () => command.get(...params),
            all: () => ({ results: command.all(...params) }),
            run: () => ({ meta: command.run(...params) }),
          };
        },
      };
    },
    batch(commands) {
      database.exec('BEGIN');
      try {
        const result = commands.map((c) => c.run());
        database.exec('COMMIT');
        return result;
      } catch (e) {
        database.exec('ROLLBACK');
        throw e;
      }
    },
  };
  const BUCKET = {
    put: (k, body, options) => objects.set(k, { body, ...options }),
    get: (k) => objects.get(k),
    delete: (k) => objects.delete(k),
  };
  return { DB, BUCKET, close: () => database.close() };
}
