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
let language = 'vi';
let dictionaries;

function load(file) {
  if (file.endsWith('.css')) return {};
  if (!fs.existsSync(file)) file = ['.ts', '.tsx', '/index.ts'].map(extension => file + extension).find(fs.existsSync);
  if (!file) throw new Error('Module not found');
  if (cache.has(file)) return cache.get(file);
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText;
  const localRequire = spec => {
    const resolved = spec.startsWith('.') ? path.resolve(path.dirname(file), spec) : spec;
    if (resolved === path.join(root, 'i18n')) return { useTranslation: () => ({ language, t }) };
    if (resolved === path.join(root, 'services/finances.service')) return { financesApi: {} };
    if (resolved === path.join(root, 'services/player-edit.service')) return { PLAYER_PROFILE_UPDATED: 'test-profile-update' };
    if (resolved === path.join(root, 'utils/image')) return { getFacepackUrl: value => value };
    return spec.startsWith('.') ? load(resolved) : require(spec);
  };
  new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
  cache.set(file, mod.exports); return mod.exports;
}
function t(key, values = {}) {
  let value = dictionaries[language][key];
  assert.equal(typeof value, 'string', `Missing ${language} translation: ${key}`);
  for (const [name, replacement] of Object.entries(values)) value = value.replaceAll(`{${name}}`, String(replacement));
  return value;
}
dictionaries = { vi: load(path.join(root, 'i18n/vi.ts')).vi, en: load(path.join(root, 'i18n/en.ts')).en };

test('finance amounts show exact small payments and locale grouping, without rounding them to zero millions', () => {
  const { formatFinanceCash } = load(path.join(root, 'utils/financeMoney.ts'));
  assert.equal(formatFinanceCash(50000, 'vi'), '€50.000');
  assert.equal(formatFinanceCash(50000, 'en'), '€50,000');
  assert.equal(formatFinanceCash(0.25, 'vi'), '€0,25');
  assert.equal(formatFinanceCash(-150000, 'en'), '€-150,000');
});

test('finance timestamps use UTC calendar dates even when the browser has another timezone', () => {
  const { formatFinanceDate, formatFinanceTimestamp } = load(path.join(root, 'utils/financeMoney.ts'));
  const originalZone = process.env.TZ;
  try {
    for (const zone of ['UTC', 'Asia/Ho_Chi_Minh', 'America/New_York', 'Asia/Tokyo']) {
      process.env.TZ = zone;
      assert.equal(formatFinanceDate('2026-12-06T23:59:59Z', 'vi'), '6/12/2026');
      assert.equal(formatFinanceDate('2026-12-07T00:00:00Z', 'vi'), '7/12/2026');
      assert.match(formatFinanceTimestamp('2026-12-06T17:00:00Z', 'en'), /06\/12\/2026/);
      assert.match(formatFinanceTimestamp('2026-12-06T17:00:00Z', 'en'), /17:00/);
    }
  } finally {
    if (originalZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalZone;
  }
});

test('weekly ledger renders separate income/expense lists, all rows and a balance equation using only selected currency', () => {
  const { FinanceLedger } = load(path.join(root, 'components/finance/FinanceLedger.tsx'));
  language = 'vi';
  const entries = Array.from({ length: 20 }, (_, i) => ({ id: String(i), amount: 100, type: 'INCOME', category: 'MATCHDAY', currency: 'CASH', description: `income-marker-${i}`, day: 8, date: '2026-12-09' }));
  entries.push({ id: 'expense', amount: -50000, type: 'STADIUM_MAINTENANCE', category: 'STADIUM_MAINTENANCE', currency: 'CASH', description: 'fee', day: 14, date: '2026-12-09' });
  entries.push({ id: 'gold', amount: -50, type: 'EXPENSE', category: 'PLAYER_EDIT', currency: 'GOLD', description: 'hidden-gold-row', day: 8, date: '2026-12-09' });
  const html = renderToStaticMarkup(React.createElement(FinanceLedger, { report: {
    season: { id: '20', number: 2, totalDays: 36 }, currentWeek: '2026-12-07', timeZone: 'UTC', balance: { cash: 52000, gold: 20 },
    weeks: [{ id: '2026-12-07', startDate: '2026-12-07', endDate: '2026-12-13', opening: { cash: 100000, gold: 70 }, income: { cash: 2000, gold: 0 }, expense: { cash: 50000, gold: 50 }, closing: { cash: 52000, gold: 20 }, entries }],
  } }));
  assert.match(html, /7\/12\/2026/); assert.match(html, /13\/12\/2026/);
  assert.match(html, /Tiền vào/); assert.match(html, /Tiền ra/);
  assert.match(html, /Bảo trì sân vận động/);
  assert.match(html, /Số dư chuyển vào/); assert.match(html, /Số dư cuối tuần/);
  assert.match(html, /€50\.000/); assert.match(html, /€52\.000/);
  assert.equal([...html.matchAll(/income-marker-\d+/g)].length, 20);
  assert.ok(!html.includes('hidden-gold-row'));
});

test('wallet shortcut preserves the finance link and exposes an independent plus link', () => {
  const { WalletShortcut } = load(path.join(root, 'components/shell/WalletShortcut.tsx'));
  language = 'vi';
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(WalletShortcut, { cash: 1000000, gold: 200 })));
  assert.match(html, /href="\/finances"/); assert.match(html, /href="\/wallet"/);
  assert.match(html, /aria-label="Mở cổng Tiền &amp; Gold"/);
});

test('future top-up actions are actually disabled in both languages', () => {
  const { WalletView } = load(path.join(root, 'components/WalletView.tsx'));
  for (const lang of ['vi', 'en']) {
    language = lang;
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(WalletView, { currentClubId: '1', onRefreshBalance: () => {} })));
    const disabled = [...html.matchAll(/<button[^>]*disabled=""[^>]*>([^<]+)<\/button>/g)].map(match => match[1]);
    assert.ok(disabled.includes(t('wallet.topup_cash')));
    assert.ok(disabled.includes(t('wallet.topup_gold')));
    assert.ok(html.includes(t('wallet.topup_disabled')));
  }
});

test('new financial labels have matching translated keys and placeholders', () => {
  const keys = lang => Object.keys(dictionaries[lang]).filter(key => key.startsWith('finance.') || key.startsWith('wallet.')).sort();
  assert.deepEqual(keys('vi'), keys('en'));
  for (const key of keys('vi')) {
    const placeholders = value => [...value.matchAll(/\{([^}]+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(placeholders(dictionaries.vi[key]), placeholders(dictionaries.en[key]));
  }
});
