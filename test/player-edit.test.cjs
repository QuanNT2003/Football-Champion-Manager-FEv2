const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function compile(relative, requireMock = require, windowMock = {}) {
  const mod = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(require.resolve(relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 },
  }).outputText;
  class TestEvent { constructor(type, options) { this.type = type; this.detail = options.detail; } }
  new Function('require', 'module', 'exports', 'window', 'CustomEvent', source)(requireMock, mod, mod.exports, windowMock, TestEvent);
  return mod.exports;
}

test('editing calls the authenticated player endpoints and publishes the server-confirmed Gold balance', async () => {
  const calls = [], events = [];
  const result = { player: { id: '7', club_id: '10' }, gold: 350, goldSpent: 150 };
  const { playerEditApi, PLAYER_PROFILE_UPDATED } = compile('../src/services/player-edit.service.ts', spec => {
    assert.equal(spec, './client');
    return { request: async (url, options) => { calls.push({ url, options }); return result; } };
  }, { dispatchEvent: event => events.push(event) });
  await playerEditApi.getOptions('7');
  const input = { squadNumber: 99, preferredFoot: 'BOTH', height: 182.5, weight: 80 };
  assert.equal(await playerEditApi.save('7', input), result);
  assert.deepEqual(calls, [
    { url: '/players/7/edit-options', options: undefined },
    { url: '/players/7/profile', options: { method: 'PUT', body: JSON.stringify(input) } },
  ]);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, PLAYER_PROFILE_UPDATED);
  assert.equal(events[0].detail, result);
});

test('a failed save never publishes a success or changes the global Gold balance', async () => {
  const events = [];
  const failure = new Error('Not enough Gold');
  const { playerEditApi } = compile('../src/services/player-edit.service.ts', () => ({ request: async () => { throw failure; } }), {
    dispatchEvent: event => events.push(event),
  });
  await assert.rejects(playerEditApi.save('7', { preferredFoot: 'LEFT' }), error => error === failure);
  assert.equal(events.length, 0);
});

test('both editing dictionaries include the same keys and matching pricing/swap placeholders', () => {
  const { playerEditVi, playerEditEn } = compile('../src/i18n/player-edit.ts');
  assert.deepEqual(Object.keys(playerEditVi).sort(), Object.keys(playerEditEn).sort());
  for (const key of Object.keys(playerEditVi)) {
    assert.ok(playerEditVi[key].trim());
    assert.ok(playerEditEn[key].trim());
    const placeholders = value => [...value.matchAll(/\{([^}]+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(playerEditVi[key]), placeholders(playerEditEn[key]));
  }
});
