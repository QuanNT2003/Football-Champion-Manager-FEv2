import type { Player } from '../types';

export type LineupLocation =
  | { type: 'STARTER'; slotId: string }
  | { type: 'BENCH'; index: number }
  | { type: 'RESERVE'; playerId: string }
  | { type: 'RESERVES' };

export function locationKey(location: LineupLocation): string {
  return location.type === 'STARTER' ? `starter:${location.slotId}`
    : location.type === 'BENCH' ? `bench:${location.index}`
      : location.type === 'RESERVE' ? `reserve:${location.playerId}` : 'reserves';
}

export function parseLocation(key: string | null): LineupLocation | null {
  if (key === 'reserves') return { type: 'RESERVES' };
  const [type, id] = (key || '').split(':');
  if (!id) return null;
  if (type === 'starter') return { type: 'STARTER', slotId: id };
  if (type === 'reserve') return { type: 'RESERVE', playerId: id };
  if (type === 'bench' && /^[0-8]$/.test(id)) return { type: 'BENCH', index: Number(id) };
  return null;
}

/** Outside-list membership is derived from the XI and bench; roles belong to slots. */
export function moveLineupPlayer(
  lineup: Record<string, Player | null>, bench: (Player | null)[], squad: Player[], slots: string[],
  from: LineupLocation, to: LineupLocation,
): { lineup: Record<string, Player | null>; bench: (Player | null)[] } | null {
  if (from.type === 'RESERVES' || locationKey(from) === locationKey(to)) return null;
  const valid = (location: LineupLocation) => location.type === 'STARTER' ? slots.includes(location.slotId)
    : location.type === 'BENCH' ? Number.isInteger(location.index) && location.index >= 0 && location.index < bench.length : true;
  if (!valid(from) || !valid(to)) return null;
  const assigned = new Set([...Object.values(lineup), ...bench].filter(Boolean).map(player => String(player!.id)));
  const playerAt = (location: LineupLocation): Player | null => location.type === 'STARTER' ? lineup[location.slotId] || null
    : location.type === 'BENCH' ? bench[location.index] || null
      : location.type === 'RESERVE' && !assigned.has(location.playerId) ? squad.find(player => String(player.id) === location.playerId) || null : null;
  const moving = playerAt(from), displaced = playerAt(to);
  if (!moving || !squad.some(player => String(player.id) === String(moving.id))) return null;
  if ((to.type === 'RESERVE' && !displaced) || (from.type === 'RESERVE' && ['RESERVE', 'RESERVES'].includes(to.type))) return null;
  const nextLineup = { ...lineup }, nextBench = [...bench];
  const assign = (location: LineupLocation, player: Player | null) => {
    if (location.type === 'STARTER') nextLineup[location.slotId] = player;
    if (location.type === 'BENCH') nextBench[location.index] = player;
  };
  assign(from, displaced);
  assign(to, moving);
  return { lineup: nextLineup, bench: nextBench };
}
