const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(relative, requireMock = require, globals = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', ...Object.keys(globals), source)(requireMock, mod, mod.exports, ...Object.values(globals));
  return mod.exports;
}

function authFixture(response, failure) {
  const storage = new Map([['fc_club', 'stale-club']]);
  const calls = [];
  const { authApi } = load('services/auth.service.ts', spec => {
    assert.equal(spec, './client');
    return { request: async (url, options) => { calls.push({ url, options }); if (failure) throw failure; return response; } };
  }, { localStorage: { setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key), removeItem: key => storage.delete(key) } });
  return { authApi, storage, calls };
}

test('Google API submits only credential, nonce and optional game password; stores the verified app session', async () => {
  const response = { accessToken: 'server-jwt', user: { id: '1', email: 'verified@gmail.com', club: null } };
  const f = authFixture(response);
  await f.authApi.googleLogin('google-id-token', 'server-nonce');
  assert.deepEqual(JSON.parse(f.calls[0].options.body), { credential: 'google-id-token', nonce: 'server-nonce' });
  assert.equal(f.calls[0].url, '/auth/google');
  assert.equal(f.storage.get('fc_token'), 'server-jwt');
  assert.equal(JSON.parse(f.storage.get('fc_user')).email, 'verified@gmail.com');
  assert.equal(f.storage.has('fc_club'), false);
  await f.authApi.googleLogin('google-id-token', 'server-nonce', 'existing-game-password');
  assert.equal(JSON.parse(f.calls[1].options.body).localPassword, 'existing-game-password');
  await f.authApi.googleConfig();
  assert.equal(f.calls[2].url, '/auth/google/config');
});

test('Google account with a club restores its club; failed linking never stores a session', async () => {
  const f = authFixture({ accessToken: 'session', user: { id: '1', club: { id: '55', name: 'Club' } } });
  await f.authApi.googleLogin('token', 'nonce');
  assert.equal(JSON.parse(f.storage.get('fc_club')).id, '55');
  const failure = { response: { data: { code: 'GOOGLE_ACCOUNT_LINK_REQUIRED' } } };
  const g = authFixture(null, failure);
  await assert.rejects(g.authApi.googleLogin('token', 'nonce'), error => error === failure);
  assert.equal(g.storage.has('fc_token'), false);
  const h = authFixture({ user: { email: 'untrusted' } });
  await assert.rejects(h.authApi.googleLogin('token', 'nonce'), /Invalid authentication response/);
  assert.equal(h.storage.has('fc_user'), false);
});

test('Google SDK loads exactly once, supports retry after network failure, and uses the official origin', async () => {
  const scripts = [];
  const timers = new Map();
  const window = { setTimeout: callback => { timers.set(timers.size + 1, callback); return timers.size; }, clearTimeout: key => timers.delete(key) };
  const document = { createElement: () => ({ remove() { this.removed = true; } }), head: { appendChild: script => scripts.push(script) } };
  const { loadGoogleIdentity } = load('services/googleIdentity.ts', require, { window, document });
  const first = loadGoogleIdentity(); const second = loadGoogleIdentity();
  assert.equal(first, second); assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, 'https://accounts.google.com/gsi/client');
  scripts[0].onerror();
  await assert.rejects(first, /unavailable/);
  assert.equal(scripts[0].removed, true);
  const retry = loadGoogleIdentity();
  assert.equal(scripts.length, 2);
  const id = { initialize() {}, renderButton() {} };
  window.google = { accounts: { id } }; scripts[1].onload();
  assert.equal(await retry, id);
  assert.equal(await loadGoogleIdentity(), id);
});

test('Google SDK timeout can be retried without leaving duplicate live scripts', async () => {
  const scripts = []; let timeout;
  const window = { setTimeout: callback => { timeout = callback; return 1; }, clearTimeout() {} };
  const document = { createElement: () => ({ remove() { this.removed = true; } }), head: { appendChild: script => scripts.push(script) } };
  const { loadGoogleIdentity } = load('services/googleIdentity.ts', require, { window, document });
  const pending = loadGoogleIdentity(); timeout();
  await assert.rejects(pending, /unavailable/);
  assert.equal(scripts[0].removed, true);
  const retry = loadGoogleIdentity(); scripts[1].onerror();
  await assert.rejects(retry, /unavailable/);
});

test('Google auth messages and error states have matching Vietnamese and English translations', () => {
  const { googleAuthVi, googleAuthEn } = load('i18n/google-auth.ts');
  assert.deepEqual(Object.keys(googleAuthVi).sort(), Object.keys(googleAuthEn).sort());
  for (const dictionary of [googleAuthVi, googleAuthEn]) {
    for (const value of Object.values(dictionary)) assert.ok(value.length > 0);
  }
});
