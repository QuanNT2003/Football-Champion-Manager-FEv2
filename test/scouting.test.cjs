const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { MemoryRouter } = require('react-router-dom');
const root = path.resolve(__dirname, '../src');
const cache = new Map();
let viewData, stateIndex = 0, language = 'vi';
const overrides = {
  react: { ...React, useState: initial => React.useState(stateIndex++ === 0 ? viewData : initial) },
};
function load(file) {
  if (file.endsWith('.css')) return {};
  if (!fs.existsSync(file)) file = ['.ts', '.tsx', '/index.ts'].map(ext => file + ext).find(fs.existsSync);
  if (cache.has(file)) return cache.get(file);
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, jsx: ts.JsxEmit.ReactJSX } }).outputText.replaceAll('import.meta.env', '({})');
  const localRequire = spec => spec in overrides ? overrides[spec] : spec.startsWith('.') ? load(path.resolve(path.dirname(file), spec)) : require(spec);
  new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
  cache.set(file, mod.exports); return mod.exports;
}
const dictionaries = { vi: load(root + '/i18n/vi.ts').vi, en: load(root + '/i18n/en.ts').en };
overrides['../i18n'] = overrides['../../i18n'] = { useTranslation: () => ({ language, t: key => dictionaries[language][key] || key }) };
const { ScoutingView } = load(root + '/components/ScoutingView.tsx');
const { PlayerStatusTab } = load(root + '/components/player/PlayerStatusTab.tsx');
const base = {
  rules: { level: 1, durationHours: 120, playerCount: 3, maxOvr: 67, maxWage: 10000 },
  scouts: [], recommendation: { coach: null, formation: null, needs: [] }, active: null,
  reports: [], page: 1, total: 0, totalPages: 0, lastCompleted: null,
};
function render(data, locale = 'vi') {
  stateIndex = 0; viewData = data; language = locale;
  return renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(ScoutingView, { clubId: '3', onSelectPlayer: () => {} })));
}
test('scouting screen includes unlisted scope, advanced filters, centre rules and a clear empty state in both languages', () => {
  for (const locale of ['vi', 'en']) {
    const html = render(base, locale);
    assert.ok(html.includes(dictionaries[locale]['scouting.scope_UNLISTED']));
    assert.ok(html.includes(dictionaries[locale]['scouting.noScouts']));
    assert.ok(html.includes(dictionaries[locale]['scouting.empty']));
    assert.ok(html.includes('value="UNLISTED"'));
    assert.ok(!html.includes('scouting.title'));
  }
});
test('an active assignment shows saved scout, completion deadline and progress instead of a new start action', () => {
  const html = render({ ...base, active: { id: '1', staffName: 'Scout A', level: 4, playerCount: 6, suitabilityChance: 80, startedAt: new Date(Date.now() - 86400000).toISOString(), completesAt: new Date(Date.now() + 86400000).toISOString() } });
  assert.ok(html.includes('Scout A')); assert.ok(html.includes('<progress'));
  assert.ok(!html.includes(dictionaries.vi['scouting.start']));
});
test('results keep expired reports visible and distinguish unmatched players from successful reports', () => {
  const player = { id: '7', name: 'Player A', first_name: 'Player', last_name: 'A', age: 31, ovr: 60, nationality: 'Vietnam', position: { code: 'CB' }, market_value: 10000 };
  const report = { id: '1', suitable: false, completedAt: new Date().toISOString(), expiresAt: new Date(Date.now() - 1000).toISOString(), player };
  const html = render({ ...base, total: 1, reports: [report] });
  assert.ok(html.includes('Player A')); assert.ok(html.includes(dictionaries.vi['scouting.expired']));
  assert.ok(html.includes(dictionaries.vi['scouting.unmatched']));
  assert.ok(html.includes(dictionaries.vi['scouting.viewPlayer']));
});
test('scouting access reveals the status tab without requiring player ownership', () => {
  language = 'vi';
  const html = renderToStaticMarkup(React.createElement(PlayerStatusTab, { detail: { is_own_club: false, can_view_confidential: true, status: { fatigue: 45 } } }));
  assert.ok(html.includes('pm-status-view')); assert.ok(html.includes('45'));
  assert.equal(renderToStaticMarkup(React.createElement(PlayerStatusTab, { detail: { is_own_club: false, can_view_confidential: false } })), '');
});
