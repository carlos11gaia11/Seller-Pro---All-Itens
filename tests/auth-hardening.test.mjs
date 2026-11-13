import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('login does not contain embedded temporary credentials', async () => {
  const html = await read('index.html');
  assert.equal(html.includes('suporte99@'), false);
  assert.equal(html.includes('ACESSO TEMPORÁRIO'), false);
});

test('public signup entry points redirect to login and expose no registration form', async () => {
  const login = await read('index.html');
  const signup = await read('signup.html');
  const cadastro = await read('paginas/cadastro.html');
  const handler = await read('assets/js/signup.js');
  assert.doesNotMatch(login, /href=["']paginas\/cadastro\.html["']/);
  assert.doesNotMatch(cadastro, /<form[^>]*id=["']signupForm["']/i);
  assert.doesNotMatch(handler, /\.auth\.signUp\s*\(/i);
  assert.match(signup, /location\.replace\(["']index\.html["']\)/);
  assert.match(cadastro, /location\.replace\(["']\.\.\/index\.html["']\)/);
});

test('administrative onboarding uses a server-only privileged key and validates the caller', async () => {
  const edgeFunction = await read('supabase/functions/leader-admin/index.ts');
  const config = await read('assets/js/config.js');
  assert.match(edgeFunction, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(edgeFunction, /auth\.admin\.createUser/);
  assert.match(edgeFunction, /callerLeader\(req,admin\)/);
  assert.doesNotMatch(config, /supabaseKey:\s*['"](?:sb_secret_|eyJ)/);
  assert.match(config, /supabaseKey:\s*['"]sb_publishable_/);
});

test('auth pages use local lightweight assets instead of Tailwind CDN', async () => {
  const login = await read('index.html');
  const signup = await read('paginas/cadastro.html');
  assert.equal(login.includes('cdn.tailwindcss.com'), false);
  assert.equal(signup.includes('cdn.tailwindcss.com'), false);
  assert.match(login, /assets\/css\/auth\.css/);
  assert.match(signup, /assets\/css\/auth\.css/);
});
