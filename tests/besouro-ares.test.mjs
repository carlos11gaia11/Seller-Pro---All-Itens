import test from 'node:test';
import assert from 'node:assert/strict';
import { createBesouroServer } from '../services/besouro-ares/server.mjs';
import { effects, validateState } from '../assets/js/besouro-catalog.mjs';

test('20 unique effects; invalid or expired states fail closed', () => {
  assert.equal(effects.length, 20);
  assert.equal(new Set(effects.map(e => e.id)).size, 20);
  assert.equal(validateState({ effects: ['unknown'], expiresAt: 100 }, 0), null);
  assert.equal(validateState({ effects: ['glitch'], expiresAt: 10 }, 10), null);
  assert.equal(validateState({ effects: ['glitch'], expiresAt: 900001 }, 0), null);
});

test('global state: ADM authorization, read-only identity checks, expiry and shutdown', async t => {
  let clock = 10000;
  const calls = [];
  const server = createBesouroServer({ origin: 'https://seller.test', supabaseUrl: 'https://identity.test', publishableKey: 'public-key', now: () => clock,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      const token = options.headers.authorization;
      if (url.includes('/rest/')) return Response.json([{ cargo: 'admin' }]);
      if (token === 'Bearer invalid') return new Response('', { status: 401 });
      return Response.json({ id: 'user-123', app_metadata: token === 'Bearer fallback' ? {} : { cargo: token === 'Bearer admin' ? 'admin' : 'suporte' }, user_metadata: { cargo: 'admin' } });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const put = (token, body, origin = 'https://seller.test') => fetch(base + '/state', { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: origin, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  const payload = { effects: ['glitch', 'mouse'], durationSeconds: 30 };
  assert.equal((await put(null, payload)).status, 403);
  assert.equal((await put('invalid', payload)).status, 403);
  assert.equal((await put('support', payload)).status, 403);
  assert.equal((await put('admin', payload, 'https://evil.test')).status, 403);
  assert.equal((await put('admin', { ...payload, effects: ['delete'] })).status, 400);
  assert.equal((await put('admin', { ...payload, durationSeconds: 901 })).status, 400);
  assert.equal((await put('admin', payload)).status, 200);
  // Two independently connected clients see the same state.
  for (let i = 0; i < 2; i++) assert.deepEqual((await (await fetch(base + '/state')).json()).effects, payload.effects);
  clock += 31000;
  assert.deepEqual((await (await fetch(base + '/state')).json()).effects, []);
  assert.equal((await put('fallback', payload)).status, 200);
  assert.equal((await put('admin', { ...payload, effects: [] })).status, 200);
  assert.deepEqual((await (await fetch(base + '/state')).json()).effects, []);
  assert.ok(calls.length > 0);
  assert.ok(calls.every(call => !call.options.method || call.options.method === 'GET'));
  assert.ok(calls.every(call => /\/auth\/v1\/user|\/rest\/v1\/support_profiles/.test(call.url)));
});

test('identity outage fails closed', async t => {
  const server = createBesouroServer({ origin: 'https://seller.test', supabaseUrl: 'https://identity.test', publishableKey: 'public', fetchImpl: async () => { throw new Error('offline'); } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/admin`, { headers: { Authorization: 'Bearer admin' } });
  assert.equal(response.status, 503);
});

