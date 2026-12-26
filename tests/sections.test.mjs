import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSchool } from '../server/database.mjs';
import { portable } from '../src/local.mjs';
import { sections, group } from './scenarios.mjs';
test('Portable profiles • school validation, two sections, membership, review and privacy', () =>
  sections(portable(undefined)));
test('SQLite profiles • independent sections and shared class cards', async () => {
  const server = createSchool();
  let token;
  try {
    await sections(async (op, data) => {
      const r = await server.act(op, data, token);
      token = r.token ?? token;
      return r.value;
    });
  } finally {
    server.close();
  }
});
test('A demo student can try a new section straight after the teacher creates it', async () => {
  const call = portable(undefined);
  await call('demo', { role: 'teacher' });
  const added = await call('createRoom', group);
  const learner = await call('demo', { role: 'student' });
  assert.equal(learner.room.code, added.room.code);
  assert.equal(learner.rooms.length, 2);
});
