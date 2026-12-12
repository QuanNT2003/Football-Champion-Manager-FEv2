import type { FormationPosition, Player } from '../types';

export type PlayerDuty = 'ATTACK' | 'SUPPORT' | 'DEFEND';
export interface PositionRole { role: string; duty: PlayerDuty }
export type PositionRoles = Record<string, PositionRole>;
export const DEFAULT_POSITION_ROLE: PositionRole = { role: 'STANDARD', duty: 'SUPPORT' };

export function nextPlayerDuty(duty: PlayerDuty, direction: 1 | -1 = 1): { duty: PlayerDuty; direction: 1 | -1 } {
  const level = duty === 'DEFEND' ? 1 : duty === 'ATTACK' ? 3 : 2;
  const step = level === 1 ? 1 : level === 3 ? -1 : direction;
  return { duty: (['DEFEND', 'SUPPORT', 'ATTACK'] as const)[level + step - 1], direction: step };
}

export function tacticalPlayerName(player: Partial<Pick<Player, 'first_name' | 'last_name' | 'common_name' | 'name'>>): string {
  return player.name?.trim() || [player.first_name?.trim(), player.last_name?.trim()].filter(Boolean).join(' ') || player.common_name?.trim() || '—';
}

export function readPositionRoles(rows: { formation_position_id?: string | number | null; role?: string; duty?: string }[]): PositionRoles {
  return Object.fromEntries(rows.filter(row => row.formation_position_id != null).map(row => [
    String(row.formation_position_id), {
      role: row.role || 'STANDARD',
      duty: row.duty === 'ATTACK' || row.duty === 'DEFEND' ? row.duty : 'SUPPORT',
    },
  ]));
}

const positionCode = (slot: FormationPosition) => slot.positions?.code || slot.slot_code.replace(/[0-9_]/g, '');

export function remapPositionRoles(previous: FormationPosition[], next: FormationPosition[], settings: PositionRoles): PositionRoles {
  const remaining = [...previous];
  return Object.fromEntries(next.map(slot => {
    const index = remaining.findIndex(old => positionCode(old) === positionCode(slot));
    const old = index >= 0 ? remaining.splice(index, 1)[0] : undefined;
    return [String(slot.id), { ...(old ? settings[String(old.id)] || DEFAULT_POSITION_ROLE : DEFAULT_POSITION_ROLE) }];
  }));
}

// Only roles implemented by the current engine are offered for selection.
export function rolesForPosition(slot: FormationPosition): string[] {
  const code = positionCode(slot).toUpperCase();
  const roles = code === 'GK' ? ['SHOT_STOPPER', 'SWEEPER_KEEPER', 'COMMANDING_KEEPER']
    : /CB|^SW$/.test(code) ? ['NO_NONSENSE_CB', 'BALL_PLAYING_DEFENDER', 'SWEEPER_LIBERO']
    : /^(L|R)?WB$|^(L|R)B$/.test(code) ? ['ATTACKING_FULLBACK', 'COMPLETE_WINGBACK']
    : code === 'DM' ? ['ANCHOR_MAN', 'BALL_WINNING_MIDFIELDER', 'DEEP_LYING_PLAYMAKER', 'BOX_TO_BOX']
    : /^(L|R)?CM$|^CM$/.test(code) ? ['BOX_TO_BOX', 'DEEP_LYING_PLAYMAKER', 'ADVANCED_PLAYMAKER', 'BALL_WINNING_MIDFIELDER', 'MEZZALA']
    : /^(L|R)(W|M|AM)$/.test(code) ? ['TRADITIONAL_WINGER', 'INVERTED_WINGER', 'WIDE_PLAYMAKER', 'MEZZALA']
    : code === 'AM' || code === 'SS' ? ['ADVANCED_PLAYMAKER', 'SHADOW_STRIKER', 'FALSE_NINE']
    : ['POACHER', 'ADVANCED_FORWARD', 'TARGET_MAN', 'FALSE_NINE', 'PRESSING_FORWARD', 'SHADOW_STRIKER'];
  return ['STANDARD', ...roles];
}

export function nextPlayerRole(slot: FormationPosition, current: string): string {
  const roles = rolesForPosition(slot);
  return roles[(roles.indexOf(current) + 1) % roles.length];
}

/** Rotate only the presentation; engine coordinates remain unchanged. Leave room for player cards. */
export function landscapeCoordinates(slot: FormationPosition) {
  const coordinate = (value: number) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 50;
  return { left: 7 + coordinate(slot.y) * .86, top: 10 + coordinate(slot.x) * .8 };
}
