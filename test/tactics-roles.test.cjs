const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');

const shape = [
  ['GK', 50, 5], ['LB', 15, 25], ['CB', 38, 25], ['CB', 62, 25], ['RB', 85, 25],
  ['DM', 50, 42], ['CM', 30, 60], ['CM', 70, 60], ['LW', 15, 80], ['ST', 50, 87], ['RW', 85, 80],
];
const formation = (id, code = '4-3-3') => ({ id, code, name: code, formation_positions: shape.map(([code, x, y], index) => ({ id: String(Number(id) * 100 + index), slot_code: code, positions: { code }, x, y, order_no: index })) });
const squad = (offset, squad_type) => [...shape, ['GK'], ['ST'], ['CM']].map(([code], index) => ({ id: String(offset + index), name: `Player ${offset + index}`, first_name: 'Player', last_name: String(offset + index), age: 24, position: { code }, ovr: 70, squad_type }));

function harness(language = 'vi', { coachFormation = null } = {}) {
  let cursor = 0, effectCursor = 0;
  const states = [], effects = [], pendingEffects = [], cache = new Map(), saved = [];
  const formations = [formation('1'), formation('2', '4-3-3 alternate')];
  const players = [...squad(1, 'FIRST_TEAM'), ...squad(101, 'YOUTH_U21')];
  const preferred = formations.find(f => f.id === coachFormation);
  const preferredTactic = preferred && {
    formationId: preferred.id, mentality: 'ATTACKING', tempo: 63, passingStyle: 'SHORT', pressingIntensity: 67, defensiveLine: 61,
    positions: preferred.formation_positions.map(slot => ({ formationPositionId: slot.id,
      role: slot.slot_code === 'ST' ? 'FALSE_NINE' : slot.slot_code === 'GK' ? 'SWEEPER_KEEPER' : 'STANDARD',
      duty: slot.slot_code === 'GK' ? 'DEFEND' : 'SUPPORT' })),
  };
  const getTactic = squadType => {
    const roster = players.filter(player => player.squad_type === squadType);
    return { formation_id: '1', mentality: 'BALANCED', headCoach: { name: 'Coach', preferredFormation: preferred, preferredTactic, tacticalStyle: 'TIKI_TAKA' },
      club_tactic_positions: formations[0].formation_positions.map((slot, i) => ({ formation_position_id: slot.id, players: roster[i], role: slot.slot_code === 'ST' ? squadType === 'FIRST_TEAM' ? 'POACHER' : 'TARGET_MAN' : 'STANDARD', duty: slot.slot_code === 'ST' ? 'ATTACK' : 'SUPPORT' })),
      substitutes: roster.slice(11, 13).map((player, i) => ({ players: player, order_no: i + 1 })),
    };
  };
  const fakeReact = { ...React,
    useState: initial => {
      const i = cursor++;
      if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial;
      return [states[i], next => { states[i] = typeof next === 'function' ? next(states[i]) : next; }];
    },
    useMemo: fn => fn(),
    useRef: initial => { const i = cursor++; if (!(i in states)) states[i] = { current: initial }; return states[i]; },
    useEffect: (fn, deps) => {
      const i = effectCursor++;
      if (!effects[i] || deps.some((dep, index) => !Object.is(dep, effects[i][index]))) pendingEffects.push(fn);
      effects[i] = deps;
    },
  };
  let dictionaries;
  const overrides = {
    react: fakeReact,
    '../i18n': { useTranslation: () => ({ t: (key, fallback) => dictionaries[language][key] || (typeof fallback === 'string' ? fallback : key) }) },
    '../services/tactics.service': { tacticsApi: { getClubTactics: async (_, squadType) => getTactic(squadType), updateClubTactics: async (_, payload, squadType) => { saved.push({ payload, squadType }); return {}; } } },
    '../services/transfers.service': { transfersApi: { getClubStaff: async () => [] } },
  };
  overrides['../../i18n'] = overrides['../i18n'];
  function load(file) {
    if (file.endsWith('.css')) return {};
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = ['.ts', '.tsx', '/index.ts'].map(ext => file + ext).find(fs.existsSync);
    if (cache.has(file)) return cache.get(file);
    const mod = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021, jsx: ts.JsxEmit.ReactJSX } }).outputText.replaceAll('import.meta.env', '({})');
    const localRequire = name => name in overrides ? overrides[name] : name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name);
    new Function('require', 'module', 'exports', code)(localRequire, mod, mod.exports);
    cache.set(file, mod.exports); return mod.exports;
  }
  const root = path.resolve(__dirname, '../src');
  dictionaries = { vi: load(root + '/i18n/vi.ts').vi, en: load(root + '/i18n/en.ts').en };
  const { TacticsView } = load(root + '/components/TacticsView.tsx');
  return {
    saved, formations, utils: load(root + '/utils/tacticalRoles.ts'), moves: load(root + '/utils/lineupMove.ts'),
    render: () => { cursor = 0; effectCursor = 0; return TacticsView({ club: { id: '1' }, players, formations }); },
    flush: async () => { pendingEffects.splice(0).forEach(fn => fn()); await new Promise(setImmediate); },
  };
}
function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return [tree, ...nodes(tree.props?.children)];
}
const text = tree => typeof tree === 'string' || typeof tree === 'number' ? String(tree) : Array.isArray(tree) ? tree.map(text).join('') : text(tree?.props?.children || '');
const one = (tree, predicate) => { const found = nodes(tree).find(predicate); assert.ok(found, 'Expected element was not found'); return found; };
const hasClass = name => node => node.props?.className?.split(' ').includes(name);
const button = (tree, label) => one(tree, node => node.type === 'button' && text(node) === label);
const rail = tree => one(tree, hasClass('tactics-actions-bar'));
const pitchToken = (tree, code) => one(tree, node => hasClass('player-token')(node) && node.props['aria-label'].startsWith(`${code} ·`));
const keyboardPick = node => { const surface = {}; node.props.onKeyDown({ key: ' ', target: surface, currentTarget: surface, preventDefault() {}, stopPropagation() {} }); };
const clickControl = (tree, code, name) => one(pitchToken(tree, code), hasClass(name)).props.onClick({ stopPropagation() {} });

test('load, edit and save use position roles; replacing a player keeps the assigned role and duty', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tiền đạo săn bàn · Tấn công/);
  assert.ok(nodes(pitchToken(tree, 'ST')).some(hasClass('duty-ATTACK')));
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  pitchToken(tree, 'ST').props.onClick(); tree = h.render();
  for (let i = 0; i < 3; i++) { clickControl(tree, 'ST', 'token-role-switch'); tree = h.render(); }
  clickControl(tree, 'ST', 'token-duty-switch'); tree = h.render();
  assert.ok(nodes(pitchToken(tree, 'ST')).some(hasClass('duty-DEFEND')));
  clickControl(tree, 'ST', 'token-duty-switch'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Số 9 ảo · Bình thường/);
  assert.ok(!nodes(pitchToken(tree, 'ST')).some(hasClass('token-duty-arrow')));
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  keyboardPick(one(tree, hasClass('bench-slot-row'))); tree = h.render();
  keyboardPick(pitchToken(tree, 'ST')); tree = h.render();
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  const saved = h.saved[0].payload.positions.find(row => row.formationPositionId === '109');
  assert.deepEqual(saved, { formationPositionId: '109', playerId: '12', role: 'FALSE_NINE', duty: 'SUPPORT' });
});

test('formation changes retain matched position duties and squad switches load independent settings', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  button(rail(tree), '4-3-3').props.onClick(); tree = h.render();
  one(tree, node => hasClass('formation-select-card')(node) && text(node).includes('4-3-3 alternate')).props.onClick(); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tiền đạo săn bàn · Tấn công/);
  const switchButton = one(tree, node => node.type === 'button' && text(node).includes('Đội Trẻ U21'));
  await switchButton.props.onClick(); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tiền đạo làm tường/);
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  assert.equal(h.saved[0].squadType, 'YOUTH_U21');
  assert.equal(h.saved[0].payload.positions.find(row => row.formationPositionId === '109').role, 'TARGET_MAN');
});

test('applying the coach preset resets role/duty even for the same formation, only after an explicit action', async () => {
  const h = harness('vi', { coachFormation: '1' }); h.render(); await h.flush(); let tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tiền đạo săn bàn · Tấn công$/);
  const before = nodes(tree).filter(hasClass('player-token')).map(node => node.props['aria-label'].split(' · ')[1]);
  one(tree, hasClass('btn-apply-coach-tactic')).props.onClick(); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Số 9 ảo · Bình thường$/);
  assert.match(pitchToken(tree, 'GK').props['aria-label'], /Thủ môn quét · Phòng thủ$/);
  assert.deepEqual(nodes(tree).filter(hasClass('player-token')).map(node => node.props['aria-label'].split(' · ')[1]), before);
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  const saved = h.saved[0].payload;
  assert.equal(saved.formationId, '1'); assert.equal(saved.tempo, 63); assert.equal(saved.passingStyle, 'SHORT');
  assert.equal(saved.pressingIntensity, 67); assert.equal(saved.defensiveLine, 61); assert.equal(saved.mentality, 'ATTACKING');
  assert.equal(saved.positions.find(p => p.formationPositionId === '109').role, 'FALSE_NINE');
});

test('coach application from the formation dialog applies both the new formation and its role preset', async () => {
  const h = harness('vi', { coachFormation: '2' }); h.render(); await h.flush(); let tree = h.render();
  button(rail(tree), '4-3-3').props.onClick(); tree = h.render();
  const coachCard = one(tree, hasClass('coach-pref-card'));
  one(coachCard, node => node.type === 'button').props.onClick(); tree = h.render();
  assert.ok(!nodes(tree).some(hasClass('formations-grid')));
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Số 9 ảo · Bình thường$/);
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  assert.equal(h.saved[0].payload.formationId, '2');
  assert.equal(h.saved[0].payload.positions.find(p => p.formationPositionId === '209').role, 'FALSE_NINE');
});

test('the role picker uses engine-supported roles and remapping never duplicates settings', () => {
  const { utils } = harness();
  const source = fs.readFileSync(path.resolve(__dirname, '../../footballChampion_BE/src/modules/matches/tactical-rulebook.ts'), 'utf8');
  const supported = JSON.parse(source.match(/"roles":\s*(\[[^\]]+\])/)[1]);
  const offered = new Set(shape.flatMap(([code]) => utils.rolesForPosition({ slot_code: code })));
  assert.deepEqual([...offered].filter(role => role !== 'STANDARD').sort(), supported.sort());
  const previous = formation('1').formation_positions;
  const next = formation('2').formation_positions;
  const roles = utils.remapPositionRoles(previous, next, { '102': { role: 'BALL_PLAYING_DEFENDER', duty: 'DEFEND' }, '103': { role: 'NO_NONSENSE_CB', duty: 'SUPPORT' } });
  assert.equal(roles['202'].role, 'BALL_PLAYING_DEFENDER'); assert.equal(roles['203'].role, 'NO_NONSENSE_CB');
  assert.deepEqual(utils.readPositionRoles([{ formation_position_id: '1', role: 'POACHER', duty: 'ATTACK' }, { role: 'BENCH' }]), { '1': { role: 'POACHER', duty: 'ATTACK' } });
});

test('landscape presentation leaves GK at the left, preserves the two wings and handles zero coordinates', () => {
  const { utils } = harness();
  const coords = formation('1').formation_positions.map(utils.landscapeCoordinates);
  assert.ok(coords[0].left < coords[9].left);
  assert.ok(coords[8].top < coords[10].top);
  assert.deepEqual(utils.landscapeCoordinates({ x: 0, y: 0 }), { left: 7, top: 10 });
});

test('English mode keeps four actions, bench below the pitch and all existing instruction controls', async () => {
  const h = harness('en'); h.render(); await h.flush(); let tree = h.render();
  assert.equal(nodes(rail(tree)).filter(node => node.type === 'button').length, 4);
  button(rail(tree), 'Player roles').props.onClick(); tree = h.render();
  pitchToken(tree, 'ST').props.onClick(); tree = h.render();
  for (let i = 0; i < 3; i++) { clickControl(tree, 'ST', 'token-role-switch'); tree = h.render(); }
  assert.ok(text(tree).includes('False nine'));
  const panel = one(tree, hasClass('tactics-pitch-section'));
  assert.ok(nodes(panel).findIndex(hasClass('tactics-board-stage')) < nodes(panel).findIndex(hasClass('bench-section')));
  assert.ok(nodes(panel).some(hasClass('tactics-team-instructions')));
  assert.ok(!nodes(tree).some(hasClass('tactics-lineup-sidebar')));
  assert.ok(!nodes(tree).some(hasClass('lineup-slot-list')));
  const stage = one(tree, hasClass('tactics-board-stage'));
  assert.ok(nodes(stage).some(hasClass('bench-section')));
  assert.ok(nodes(stage).some(hasClass('tactics-reserve-rail')));
});

function pointer(clientX = 0, clientY = 0, pointerType = 'mouse', handle = true) {
  return { button: 0, pointerId: 1, isPrimary: true, pointerType, clientX, clientY,
    target: { closest: selector => selector === '[data-drag-handle]' && handle ? {} : null },
    currentTarget: { setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} },
    preventDefault() {},
  };
}
function withDropTarget(key, run) {
  const previous = global.document;
  global.document = { elementFromPoint: () => ({ closest: () => key ? { getAttribute: () => key } : null }) };
  try { return run(); } finally { if (previous === undefined) delete global.document; else global.document = previous; }
}
function dragTo(source, key, pointerType = 'mouse', handle = true) {
  withDropTarget(key, () => {
    source.props.onPointerDown(pointer(10, 10, pointerType, handle));
    source.props.onPointerMove(pointer(35, 35, pointerType, handle));
    source.props.onPointerUp(pointer(35, 35, pointerType, handle));
  });
}

test('pointer drops swap XI, bench and empty seats without changing position roles', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'bench:0'), 'starter:109'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 12.*Tiền đạo săn bàn · Tấn công/);
  dragTo(pitchToken(tree, 'ST'), 'starter:108'); tree = h.render();
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'starter:108'), 'bench:8'); tree = h.render();
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  const { positions, substitutes } = h.saved[0].payload;
  assert.equal(positions.find(row => row.formationPositionId === '108').playerId, null);
  assert.equal(positions.find(row => row.formationPositionId === '109').playerId, '9');
  assert.equal(positions.find(row => row.formationPositionId === '109').role, 'POACHER');
  assert.equal(substitutes[0].playerId, '10'); assert.equal(substitutes[8].playerId, '12');
  const assigned = [...positions, ...substitutes].map(row => row.playerId).filter(Boolean);
  assert.equal(new Set(assigned).size, assigned.length);
});

test('outside-list cards and drop zone work while the bench remains visible', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  assert.ok(nodes(one(tree, hasClass('tactics-reserve-rail'))).some(node => node.props?.['data-lineup-target'] === 'reserve:14'));
  assert.equal(nodes(tree).filter(hasClass('bench-slot-row')).length, 9);
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'reserve:14'), 'bench:2'); tree = h.render();
  dragTo(pitchToken(tree, 'ST'), 'reserves'); tree = h.render();
  assert.ok(nodes(tree).some(node => node.props?.['data-lineup-target'] === 'reserve:10'));
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'reserve:10'), 'starter:109'); tree = h.render();
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  assert.equal(h.saved[0].payload.substitutes[2].playerId, '14');
  assert.equal(h.saved[0].payload.positions.find(row => row.formationPositionId === '109').playerId, '10');
});

test('direct player clicks and pitch duty badges follow the bouncing sequence independently per position', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  const seen = [];
  for (let i = 0; i < 6; i++) {
    pitchToken(tree, 'ST').props.onClick(); tree = h.render();
    seen.push(pitchToken(tree, 'ST').props['aria-label'].split(' · ').at(-1));
    if (i === 0) { pitchToken(tree, 'LB').props.onClick(); tree = h.render(); }
  }
  assert.deepEqual(seen, ['Bình thường', 'Phòng thủ', 'Bình thường', 'Tấn công', 'Bình thường', 'Phòng thủ']);
  assert.match(pitchToken(tree, 'LB').props['aria-label'], /Tấn công$/);
  assert.ok(!nodes(tree).some(hasClass('tactics-duty-picker')));
  clickControl(tree, 'ST', 'token-duty-switch'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Bình thường$/);
  await button(rail(tree), 'Lưu chiến thuật').props.onClick();
  const st = h.saved[0].payload.positions.find(row => row.formationPositionId === '109');
  assert.equal(st.duty, 'SUPPORT'); assert.equal(st.role, 'POACHER');
});

test('role icons cycle on the pitch without changing duty, and no separate editor is rendered', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  assert.ok(!nodes(tree).some(hasClass('token-role-switch')));
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  const expected = ['ADVANCED_FORWARD', 'TARGET_MAN', 'FALSE_NINE', 'PRESSING_FORWARD', 'SHADOW_STRIKER', 'STANDARD', 'POACHER'];
  for (const role of expected) {
    let stopped = 0;
    one(pitchToken(tree, 'ST'), hasClass('token-role-switch')).props.onClick({ stopPropagation() { stopped++; } });
    assert.equal(stopped, 1); tree = h.render();
    assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tấn công$/);
    await button(rail(tree), 'Lưu chiến thuật').props.onClick(); tree = h.render();
    const saved = h.saved.at(-1).payload.positions.find(row => row.formationPositionId === '109');
    assert.equal(saved.role, role); assert.equal(saved.duty, 'ATTACK');
  }
  clickControl(tree, 'ST', 'token-duty-switch'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Tiền đạo săn bàn · Bình thường$/);
  assert.ok(!nodes(tree).some(hasClass('tactics-role-editor')));
  assert.ok(!nodes(tree).some(hasClass('tactics-role-options')));
  const gkSlot = h.formations[0].formation_positions[0];
  const keeperRoles = h.utils.rolesForPosition(gkSlot);
  let current = 'STANDARD';
  for (const role of [...keeperRoles.slice(1), 'STANDARD']) { current = h.utils.nextPlayerRole(gkSlot, current); assert.equal(current, role); }
  assert.equal(h.utils.nextPlayerRole(gkSlot, 'UNKNOWN_LEGACY_ROLE'), 'STANDARD');
});

test('the duty cycle reverses at 1 and 3, and player labels preserve full names', () => {
  const { utils } = harness();
  let state = { duty: 'DEFEND', direction: 1 };
  const sequence = [state.duty];
  for (let i = 0; i < 8; i++) { state = utils.nextPlayerDuty(state.duty, state.direction); sequence.push(state.duty); }
  assert.deepEqual(sequence, ['DEFEND', 'SUPPORT', 'ATTACK', 'SUPPORT', 'DEFEND', 'SUPPORT', 'ATTACK', 'SUPPORT', 'DEFEND']);
  assert.equal(utils.tacticalPlayerName({ last_name: 'Tiến Linh', name: 'Nguyễn Tiến Linh' }), 'Nguyễn Tiến Linh');
  assert.equal(utils.tacticalPlayerName({ last_name: 'van Dijk', name: 'Virgil van Dijk' }), 'Virgil van Dijk');
  assert.equal(utils.tacticalPlayerName({ first_name: 'Nguyễn', last_name: 'Tiến Linh' }), 'Nguyễn Tiến Linh');
  assert.equal(utils.tacticalPlayerName({ last_name: ' ', common_name: 'Pelé' }), 'Pelé');
  assert.equal(utils.tacticalPlayerName({ name: 'Lionel Messi' }), 'Lionel Messi');
  assert.equal(utils.tacticalPlayerName({}), '—');
});

test('pitch, bench and outside-list tokens all show full names', async () => {
  const h = harness(); h.render(); await h.flush(); const tree = h.render();
  const st = pitchToken(tree, 'ST');
  assert.equal(text(one(st, node => hasClass('token-player-name')(node))), 'Player 10');
  assert.equal(one(st, node => hasClass('token-player-name')(node)).props.title, 'Player 10');
  const bench = one(tree, node => node.props?.['data-lineup-target'] === 'bench:0');
  assert.equal(text(one(bench, hasClass('bench-player-name'))), 'Player 12');
  const reserve = one(tree, node => node.props?.['data-lineup-target'] === 'reserve:14');
  assert.equal(text(one(reserve, hasClass('bench-player-name'))), 'Player 14');
  assert.equal(reserve.props['aria-label'], 'Player 14');
});

test('touch drags start on the avatar handle, cancellation and invalid drops preserve the lineup', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  let source = one(tree, node => node.props?.['data-lineup-target'] === 'bench:0');
  dragTo(source, 'starter:109', 'touch', false); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 10/);
  source = one(tree, node => node.props?.['data-lineup-target'] === 'bench:0');
  withDropTarget('starter:109', () => { source.props.onPointerDown(pointer()); source.props.onPointerMove(pointer(30, 30)); source.props.onPointerCancel(); });
  tree = h.render();
  assert.ok(!nodes(tree).some(hasClass('tactics-drag-ghost')));
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'bench:0'), null); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 10/);
  dragTo(one(tree, node => node.props?.['data-lineup-target'] === 'bench:0'), 'starter:109', 'touch'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 12/);
});

test('normal clicks inspect a player, role mode blocks dragging and keyboard selection stays available', async () => {
  const h = harness(); h.render(); await h.flush(); let tree = h.render();
  one(tree, hasClass('bench-slot-row')).props.onClick(); tree = h.render();
  assert.ok(!nodes(tree).some(hasClass('active-selected')));
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  dragTo(pitchToken(tree, 'ST'), 'bench:0'); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 10/);
  button(rail(tree), 'Vai trò cầu thủ').props.onClick(); tree = h.render();
  keyboardPick(pitchToken(tree, 'ST')); tree = h.render();
  keyboardPick(one(tree, node => node.props?.['data-lineup-target'] === 'bench:0')); tree = h.render();
  assert.match(pitchToken(tree, 'ST').props['aria-label'], /Player 12/);
});

test('move validation rejects stale sources, foreign players and invalid destinations without mutating input', () => {
  const { moves } = harness(), players = squad(1, 'FIRST_TEAM');
  const lineup = { a: players[0], b: players[1] }, bench = [players[2], null];
  const before = structuredClone({ lineup, bench });
  for (const [from, to] of [
    [{ type: 'STARTER', slotId: 'a' }, { type: 'STARTER', slotId: 'a' }],
    [{ type: 'STARTER', slotId: 'a' }, { type: 'BENCH', index: 9 }],
    [{ type: 'STARTER', slotId: 'missing' }, { type: 'BENCH', index: 1 }],
    [{ type: 'BENCH', index: 1 }, { type: 'STARTER', slotId: 'a' }],
    [{ type: 'RESERVE', playerId: '1' }, { type: 'STARTER', slotId: 'b' }],
    [{ type: 'RESERVE', playerId: '101' }, { type: 'STARTER', slotId: 'a' }],
  ]) assert.equal(moves.moveLineupPlayer(lineup, bench, players, ['a', 'b'], from, to), null);
  assert.deepEqual({ lineup, bench }, before);
  const locations = [{ type: 'STARTER', slotId: 'a' }, { type: 'STARTER', slotId: 'b' }, { type: 'BENCH', index: 0 }, { type: 'BENCH', index: 1 }, { type: 'RESERVE', playerId: '4' }, { type: 'RESERVES' }];
  for (const from of locations) for (const to of locations) {
    const next = moves.moveLineupPlayer(lineup, bench, players, ['a', 'b'], from, to);
    if (!next) continue;
    const ids = [...Object.values(next.lineup), ...next.bench].filter(Boolean).map(player => player.id);
    assert.equal(new Set(ids).size, ids.length);
  }
});
