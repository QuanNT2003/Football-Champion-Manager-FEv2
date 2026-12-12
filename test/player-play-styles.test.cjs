const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function render(detail, language = 'vi') {
  const file = path.join(__dirname, '../src/components/player/PlayerStatusTab.tsx');
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2021 } }).outputText;
  const loaded = { exports: {} };
  const localRequire = name => name === '../../i18n'
    ? { useTranslation: () => ({ language, t: key => key }) }
    : name.endsWith('.css') ? {} : require(name);
  new Function('require', 'module', 'exports', js)(localRequire, loaded, loaded.exports);
  return renderToStaticMarkup(React.createElement(loaded.exports.PlayerStatusTab, { detail }));
}

const keeper = { id: 35, code: 'SHOT_STOPPER', name: 'Catalog keeper', name_vi: 'Thủ môn từ danh mục', position_codes: ['GK'] };
const winger = { id: 10, code: 'TRADITIONAL_WINGER', name: 'Catalog winger', name_vi: 'Cầu thủ cánh từ danh mục', position_codes: ['LW', 'RW'] };
const detail = { is_own_club: true, tactics: { primary_style_id: keeper.id, secondary_style_id: null }, play_styles: [winger, keeper] };

test('profile resolves play style by ID regardless of catalog array order and uses database labels', () => {
  const vi = render(detail);
  assert.ok(vi.includes(keeper.name_vi)); assert.ok(!vi.includes(winger.name_vi)); assert.ok(!vi.includes('SHOT_STOPPER'));
  assert.ok(vi.includes('title="GK"'));
  const en = render(detail, 'en'); assert.ok(en.includes(keeper.name)); assert.ok(!en.includes(keeper.name_vi));
});

test('missing or null IDs never fall back to another catalog entry', () => {
  const html = render({ ...detail, tactics: { primary_style_id: 999, secondary_style_id: null } });
  assert.ok(!html.includes(keeper.name_vi)); assert.ok(!html.includes(winger.name_vi));
  assert.ok(html.includes('player_status.style_primary_empty')); assert.ok(html.includes('player_status.style_secondary_empty'));
});

test('play styles remain private when confidential access is denied', () => {
  assert.equal(render({ ...detail, can_view_confidential: false }), '');
});
