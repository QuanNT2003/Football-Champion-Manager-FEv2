const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function compile(relative, baseDir = __dirname) {
  const resolved = relative.endsWith('.ts')
    ? path.resolve(baseDir, relative)
    : path.resolve(baseDir, `${relative}.ts`);
  const mod = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 },
  }).outputText;
  const localRequire = (spec) => {
    if (spec.startsWith('.')) return compile(spec, path.dirname(resolved));
    return require(spec);
  };
  new Function('require', 'module', 'exports', source)(localRequire, mod, mod.exports);
  return mod.exports;
}

test('squad limits compute 28 for first team and 20 + academyLevel for youth team', () => {
  const { FIRST_TEAM_SQUAD_LIMIT, getYouthSquadLimit, evaluateSquadLimits } = compile('../src/utils/squadLimits.ts');
  assert.equal(FIRST_TEAM_SQUAD_LIMIT, 28);
  assert.equal(getYouthSquadLimit(1), 21);
  assert.equal(getYouthSquadLimit(5), 25);
  assert.equal(getYouthSquadLimit(10), 30);
  assert.equal(getYouthSquadLimit(0), 21);
  assert.equal(getYouthSquadLimit(99), 30);

  const players = [
    ...Array.from({ length: 30 }, () => ({ squad_type: 'FIRST_TEAM' })),
    ...Array.from({ length: 24 }, () => ({ squad_type: 'YOUTH_U21' })),
    { squad_type: 'YOUTH_U19' },
  ];
  const status = evaluateSquadLimits(players, {
    facilities: [{ code: 'YOUTH_ACADEMY', current_level: 3 }],
  });
  assert.equal(status.academyLevel, 3);
  assert.equal(status.firstTeamCount, 30);
  assert.equal(status.firstTeamLimit, 28);
  assert.equal(status.firstTeamOverBy, 2);
  assert.equal(status.isFirstTeamFull, true);
  assert.equal(status.isFirstTeamOverLimit, true);
  assert.equal(status.youthCount, 25);
  assert.equal(status.youthLimit, 23);
  assert.equal(status.youthOverBy, 2);
  assert.equal(status.isYouthFull, true);
  assert.equal(status.isYouthOverLimit, true);
  assert.equal(status.hasAnyOverLimit, true);
});

test('squad limit status reports no overflow at exact capacity and defaults missing academy to level 1', () => {
  const { evaluateSquadLimits } = compile('../src/utils/squadLimits.ts');
  const players = [
    ...Array.from({ length: 28 }, () => ({ squad_type: 'FIRST_TEAM' })),
    ...Array.from({ length: 21 }, () => ({ squad_type: 'YOUTH_U21' })),
  ];
  const status = evaluateSquadLimits(players, null);
  assert.equal(status.academyLevel, 1);
  assert.equal(status.isFirstTeamFull, true);
  assert.equal(status.isFirstTeamOverLimit, false);
  assert.equal(status.isYouthFull, true);
  assert.equal(status.isYouthOverLimit, false);
  assert.equal(status.hasAnyOverLimit, false);
});

test('vi and en dictionaries have matching squad-limit and academy-limit keys and placeholders', () => {
  const { vi } = compile('../src/i18n/vi.ts');
  const { en } = compile('../src/i18n/en.ts');
  const keys = [
    'squad.limit_first_team',
    'squad.limit_youth_team',
    'squad.over_limit_title',
    'squad.over_limit_first_team',
    'squad.over_limit_youth_team',
    'squad.over_limit_both',
    'squad.tactics_over_limit_first',
    'squad.tactics_over_limit_youth',
    'squad.error_first_team_limit',
    'squad.error_youth_limit',
    'squad.error_first_team_overflow',
    'squad.error_first_team_overflow_other',
    'squad.error_youth_overflow',
    'squad.error_youth_overflow_other',
    'squad.error_first_team_full_transfer',
    'squad.error_first_team_full_transfer_other',
    'squad.error_club_full_transfer',
    'squad.error_club_full_transfer_other',
    'squad.error_pending_note',
    'squad.error_buyer_club',
    'transfers.error_invalid_id',
    'staff.free_agent_notice',
    'staff.employed_compensation_notice',
    'staff.compensation_fee_label',
    'staff.compensation_fee_item',
    'staff.compensation_fee_hint',
    'staff.error_insufficient_budget',
    'staff.error_insufficient_budget_other',
    'staff.offer_role_occupied_other',
    'staff.error_not_at_club',
    'club_transfers.confirm_accept_staff',
    'club_transfers.confirm_reject_staff',
    'academy.youthFull',
    'academy.youthOverLimit',
    'academy.signDisabledFull',
  ];
  const placeholders = text => [...text.matchAll(/\{([^}]+)\}/g)].map(m => m[1]).sort();
  for (const key of keys) {
    assert.ok(vi[key] && vi[key].trim(), `Missing vi key ${key}`);
    assert.ok(en[key] && en[key].trim(), `Missing en key ${key}`);
    assert.deepEqual(placeholders(vi[key]), placeholders(en[key]), `Placeholder mismatch for ${key}`);
  }
});

test('formatSquadLimitError localizes structured backend error codes in both Vietnamese and English', () => {
  const { formatSquadLimitError } = compile('../src/utils/squadLimits.ts');
  const { vi } = compile('../src/i18n/vi.ts');
  const { en } = compile('../src/i18n/en.ts');
  const makeT = (dict) => (key, params) => {
    let text = dict[key] || key;
    if (params && typeof params === 'object') {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  };
  const tVi = makeT(vi);
  const tEn = makeT(en);

  const errOwnFull = {
    response: { data: { code: 'SQUAD_FIRST_TEAM_FULL_TRANSFER', params: { count: 28, limit: 28, pendingCount: 1, otherClub: 0 } } },
  };
  assert.match(formatSquadLimitError(errOwnFull, tVi), /28\/28.*đã tính 1 đề nghị đang chờ/);
  assert.match(formatSquadLimitError(errOwnFull, tEn), /28\/28.*including 1 pending offers/);

  const errOtherClub = {
    response: { data: { code: 'SQUAD_CLUB_FULL_TRANSFER', params: { firstCount: 28, firstLimit: 28, youthCount: 21, youthLimit: 21, otherClub: 1, club: 'FC Alpha' } } },
  };
  assert.match(formatSquadLimitError(errOtherClub, tVi), /FC Alpha.*28\/28.*21\/21/);
  assert.match(formatSquadLimitError(errOtherClub, tEn), /FC Alpha's squad is full.*28\/28.*21\/21/);

  const errYouthLimit = {
    response: { data: { code: 'SQUAD_YOUTH_LIMIT', params: { count: 22, limit: 22, level: 2 } } },
  };
  assert.match(formatSquadLimitError(errYouthLimit, tVi), /Học viện cấp 2.*22\/22/);
  assert.match(formatSquadLimitError(errYouthLimit, tEn), /Academy Lv\.2.*22\/22/);

  assert.equal(formatSquadLimitError({ response: { data: { message: 'other' } } }, tEn), null);
});
