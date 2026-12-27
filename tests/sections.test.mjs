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
test('A previous guest invite cannot create a session or change roles', async () => {
  const call = portable(undefined);
  await assert.rejects(call('demo', { role: 'teacher' }), { code: 'auth' });
  assert.equal((await call('state')).me, null);
});
