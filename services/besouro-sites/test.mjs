import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from './worker/index.js';
test('private service authenticates readers, authorizes ADM and shares expiring R2 state', async () => {
  let stored, clock = 1000;
  const env = { SUPABASE_URL: 'https://identity.test', SUPABASE_PUBLISHABLE_KEY: 'public', BUCKET: { put: async (key, data) => { stored = data; }, get: async () => stored ? { json: async () => JSON.parse(stored) } : null } };
  const upstream = async (url, options) => {
    assert.equal(options.method, undefined);
    assert.ok(url.endsWith('/auth/v1/user'));
    return Response.json({ id: 'user', app_metadata: { cargo: options.headers.Authorization === 'Bearer adm' ? 'admin' : 'suporte' } });
  };
  const req = (token, method = 'GET', body) => new Request('https://service.test/state', { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const run = r => handle(r, env, upstream, () => clock);
  assert.equal((await run(req(null))).status, 401);
  assert.equal((await run(req('user', 'PUT', { effects: ['glitch'], durationSeconds: 30 }))).status, 403);
  assert.equal((await run(req('adm', 'PUT', { effects: ['bad'], durationSeconds: 30 }))).status, 400);
  assert.equal((await run(req('adm', 'PUT', { effects: ['glitch'], durationSeconds: 30 }))).status, 200);
  for (let i = 0; i < 2; i++) assert.deepEqual((await (await run(req('user'))).json()).effects, ['glitch']);
  clock += 31000;
  assert.deepEqual((await (await run(req('user'))).json()).effects, []);
  await run(req('adm', 'PUT', { effects: ['mouse'], durationSeconds: 30 }));
  await run(req('adm', 'PUT', { effects: [], durationSeconds: 30 }));
  assert.deepEqual((await (await run(req('user'))).json()).effects, []);
});

