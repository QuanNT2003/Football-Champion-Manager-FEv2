import type { FormationPosition, Player } from '../types';

export type PositionFitLevel = 'natural' | 'secondary' | 'out';

export interface SlotSuitability {
  slotCode: string;
  naturalCode: string;
  ability: number;
  fitMultiplier: number;
  baseOvr: number;
  effectiveOvr: number;
  ovrDelta: number;
  level: PositionFitLevel;
}

/** Matches backend player-suitability.ts categories 1:1. */
export const POSITION_CATEGORIES: Readonly<Record<string, string>> = {
  GK: 'GK',
  CB: 'DEF', SW: 'DEF', LB: 'DEF', RB: 'DEF', LWB: 'DEF', RWB: 'DEF',
  DM: 'MID', CM: 'MID', LM: 'MID', RM: 'MID', AM: 'MID', LAM: 'MID', RAM: 'MID',
  LW: 'FWD', RW: 'FWD', SS: 'FWD', ST: 'FWD',
};

const POSITION_ALIASES: Readonly<Record<string, string>> = {
  LCB: 'CB', RCB: 'CB',
  LDM: 'DM', RDM: 'DM', CDM: 'DM',
  LCM: 'CM', RCM: 'CM',
  CAM: 'AM',
  LST: 'ST', RST: 'ST', CF: 'SS',
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

export function canonicalPositionCode(slotOrCode: FormationPosition | string | null | undefined): string {
  const raw = typeof slotOrCode === 'string'
    ? slotOrCode
    : (slotOrCode?.positions?.code || slotOrCode?.slot_code || '');
  const cleaned = raw.toUpperCase().replace(/[0-9_\s]/g, '');
  return POSITION_ALIASES[cleaned] || cleaned;
}

function getBaseOvr(player: Player): number {
  const raw = player.overall_rating ?? player.ovr ?? 50;
  return Number.isFinite(Number(raw)) ? Number(raw) : 50;
}

function getNaturalPositionCode(player: Player): string {
  if (typeof player.position === 'string' && player.position) {
    return canonicalPositionCode(player.position);
  }
  if (player.position && typeof player.position === 'object' && player.position.code) {
    return canonicalPositionCode(player.position.code);
  }
  const preferred = player.player_positions?.find(pp => pp.is_preferred) || player.player_positions?.[0];
  const code = preferred?.position_code || preferred?.position?.code || preferred?.positions?.code || '';
  return canonicalPositionCode(code);
}

/** Matches backend positionAbilityAt() in player-suitability.ts. */
export function getPlayerPositionAbility(player: Player, slotCode: string): number {
  const target = canonicalPositionCode(slotCode);
  if (!target) return 100;

  const abilities: Record<string, number> = {};
  if (Array.isArray(player.player_positions) && player.player_positions.length > 0) {
    for (const pp of player.player_positions) {
      const code = canonicalPositionCode(pp.position_code || pp.position?.code || pp.positions?.code);
      if (!code) continue;
      const val = pp.ability != null ? clamp(Number(pp.ability), 0, 100) : (pp.is_preferred ? 100 : 75);
      abilities[code] = abilities[code] != null ? Math.max(abilities[code], val) : val;
    }
  }

  const natural = getNaturalPositionCode(player);
  if (natural && abilities[natural] == null) {
    abilities[natural] = 100;
  }

  if (Object.prototype.hasOwnProperty.call(abilities, target)) {
    return clamp(abilities[target], 0, 100);
  }

  const known = Object.keys(abilities);
  if (known.length === 0) return 100;

  const category = POSITION_CATEGORIES[target];
  return category && known.some(code => POSITION_CATEGORIES[code] === category) ? 65 : 35;
}

/** Matches backend match-engine.ts fit formula: 0.72 + ability / 100 * 0.28. */
export function positionFitMultiplier(ability: number): number {
  return 0.72 + (clamp(ability, 0, 100) / 100) * 0.28;
}

export function evaluateSlotSuitability(player: Player, slot: FormationPosition | string): SlotSuitability {
  const slotCode = canonicalPositionCode(slot);
  const naturalCode = getNaturalPositionCode(player);
  const baseOvr = getBaseOvr(player);
  const ability = getPlayerPositionAbility(player, slotCode);
  const fitMultiplier = positionFitMultiplier(ability);

  let effectiveOvr = baseOvr;
  if (ability < 85) {
    const rawPosOvr = player.position_ovr_map?.[slotCode];
    const sourceOvr = typeof rawPosOvr === 'number' && Number.isFinite(rawPosOvr) && rawPosOvr > 0
      ? rawPosOvr
      : baseOvr;
    effectiveOvr = Math.min(baseOvr, clamp(Math.round(sourceOvr * fitMultiplier), 1, 99));
  }

  const ovrDelta = effectiveOvr - baseOvr;
  let level: PositionFitLevel = 'natural';
  if (ability < 55 || ovrDelta <= -15) {
    level = 'out';
  } else if (ability < 85) {
    level = 'secondary';
  }

  return {
    slotCode,
    naturalCode,
    ability,
    fitMultiplier,
    baseOvr,
    effectiveOvr,
    ovrDelta,
    level,
  };
}
