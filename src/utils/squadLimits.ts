import type { Club, Player } from '../types';

export const FIRST_TEAM_SQUAD_LIMIT = 28;
export const YOUTH_SQUAD_BASE_LIMIT = 20;
export const MIN_ACADEMY_LEVEL = 1;
export const MAX_ACADEMY_LEVEL = 10;

export interface SquadLimitsStatus {
  academyLevel: number;
  firstTeamCount: number;
  firstTeamLimit: number;
  firstTeamOverBy: number;
  isFirstTeamFull: boolean;
  isFirstTeamOverLimit: boolean;
  youthCount: number;
  youthLimit: number;
  youthOverBy: number;
  isYouthFull: boolean;
  isYouthOverLimit: boolean;
  hasAnyOverLimit: boolean;
}

export function clampAcademyLevel(level?: number | null): number {
  const parsed = Math.trunc(Number(level));
  if (!Number.isFinite(parsed) || parsed < MIN_ACADEMY_LEVEL) return MIN_ACADEMY_LEVEL;
  return Math.min(MAX_ACADEMY_LEVEL, parsed);
}

export function getYouthSquadLimit(academyLevel?: number | null): number {
  return YOUTH_SQUAD_BASE_LIMIT + clampAcademyLevel(academyLevel);
}

export function getClubAcademyLevel(club?: Pick<Club, 'facilities'> | null): number {
  const academy = club?.facilities?.find(
    (facility) => facility.code === 'YOUTH_ACADEMY',
  );
  return clampAcademyLevel(academy?.current_level);
}

export function isYouthSquadPlayer(player: Pick<Player, 'squad_type'>): boolean {
  return player.squad_type === 'YOUTH_U21' || player.squad_type === 'YOUTH_U19';
}

export function isFirstTeamSquadPlayer(player: Pick<Player, 'squad_type'>): boolean {
  return !player.squad_type || player.squad_type === 'FIRST_TEAM';
}

export function evaluateSquadLimits(
  players: Array<Pick<Player, 'squad_type'>>,
  clubOrAcademyLevel?: Pick<Club, 'facilities'> | number | null,
): SquadLimitsStatus {
  const academyLevel = typeof clubOrAcademyLevel === 'number'
    ? clampAcademyLevel(clubOrAcademyLevel)
    : getClubAcademyLevel(clubOrAcademyLevel);

  let firstTeamCount = 0;
  let youthCount = 0;
  for (const player of players) {
    if (isYouthSquadPlayer(player)) {
      youthCount++;
    } else if (isFirstTeamSquadPlayer(player)) {
      firstTeamCount++;
    }
  }

  const firstTeamLimit = FIRST_TEAM_SQUAD_LIMIT;
  const youthLimit = getYouthSquadLimit(academyLevel);
  const firstTeamOverBy = Math.max(0, firstTeamCount - firstTeamLimit);
  const youthOverBy = Math.max(0, youthCount - youthLimit);

  return {
    academyLevel,
    firstTeamCount,
    firstTeamLimit,
    firstTeamOverBy,
    isFirstTeamFull: firstTeamCount >= firstTeamLimit,
    isFirstTeamOverLimit: firstTeamCount > firstTeamLimit,
    youthCount,
    youthLimit,
    youthOverBy,
    isYouthFull: youthCount >= youthLimit,
    isYouthOverLimit: youthCount > youthLimit,
    hasAnyOverLimit: firstTeamCount > firstTeamLimit || youthCount > youthLimit,
  };
}

type TranslateFn = (key: string, paramsOrFallback?: Record<string, string | number> | string) => string;

export function formatSquadLimitError(err: unknown, t: TranslateFn): string | null {
  const data = (err as { response?: { data?: { code?: string; params?: Record<string, string | number> } } })?.response?.data;
  const code = data?.code;
  if (!code) return null;
  const params = data?.params ?? {};
  const isOtherClub = Number(params.otherClub) === 1;
  const club = String(params.club || '').trim() || t('squad.error_buyer_club', 'CLB mua');
  const pendingCount = Number(params.pendingCount) || 0;
  const pendingNote = pendingCount > 0 ? t('squad.error_pending_note', { pendingCount }) : '';

  switch (code) {
    case 'SQUAD_FIRST_TEAM_LIMIT':
      return t('squad.error_first_team_limit', {
        count: params.count ?? 0,
        limit: params.limit ?? FIRST_TEAM_SQUAD_LIMIT,
      });
    case 'SQUAD_YOUTH_LIMIT':
      return t('squad.error_youth_limit', {
        count: params.count ?? 0,
        limit: params.limit ?? getYouthSquadLimit(Number(params.level)),
        level: params.level ?? 1,
      });
    case 'SQUAD_FIRST_TEAM_OVERFLOW':
      return isOtherClub
        ? t('squad.error_first_team_overflow_other', {
            club,
            count: params.count ?? 0,
            limit: params.limit ?? FIRST_TEAM_SQUAD_LIMIT,
          })
        : t('squad.error_first_team_overflow', {
            count: params.count ?? 0,
            limit: params.limit ?? FIRST_TEAM_SQUAD_LIMIT,
          });
    case 'SQUAD_YOUTH_OVERFLOW':
      return isOtherClub
        ? t('squad.error_youth_overflow_other', {
            club,
            count: params.count ?? 0,
            limit: params.limit ?? getYouthSquadLimit(Number(params.level)),
            level: params.level ?? 1,
          })
        : t('squad.error_youth_overflow', {
            count: params.count ?? 0,
            limit: params.limit ?? getYouthSquadLimit(Number(params.level)),
            level: params.level ?? 1,
          });
    case 'SQUAD_FIRST_TEAM_FULL_TRANSFER':
      return isOtherClub
        ? t('squad.error_first_team_full_transfer_other', {
            club,
            count: params.count ?? 0,
            limit: params.limit ?? FIRST_TEAM_SQUAD_LIMIT,
          })
        : t('squad.error_first_team_full_transfer', {
            count: params.count ?? 0,
            limit: params.limit ?? FIRST_TEAM_SQUAD_LIMIT,
            pendingNote,
          });
    case 'SQUAD_CLUB_FULL_TRANSFER':
      return isOtherClub
        ? t('squad.error_club_full_transfer_other', {
            club,
            firstCount: params.firstCount ?? 0,
            firstLimit: params.firstLimit ?? FIRST_TEAM_SQUAD_LIMIT,
            youthCount: params.youthCount ?? 0,
            youthLimit: params.youthLimit ?? YOUTH_SQUAD_BASE_LIMIT + 1,
          })
        : t('squad.error_club_full_transfer', {
            firstCount: params.firstCount ?? 0,
            firstLimit: params.firstLimit ?? FIRST_TEAM_SQUAD_LIMIT,
            youthCount: params.youthCount ?? 0,
            youthLimit: params.youthLimit ?? YOUTH_SQUAD_BASE_LIMIT + 1,
            pendingNote,
          });
    case 'INVALID_ENTITY_ID':
      return t('transfers.error_invalid_id');
    case 'STAFF_INSUFFICIENT_BUDGET': {
      const required = Number(params.required || 0).toLocaleString();
      const balance = Number(params.balance || 0).toLocaleString();
      return isOtherClub
        ? t('staff.error_insufficient_budget_other', { club, required, balance })
        : t('staff.error_insufficient_budget', { required, balance });
    }
    case 'STAFF_ROLE_SLOT_OCCUPIED':
      return isOtherClub
        ? t('staff.offer_role_occupied_other', { club })
        : t('staff.offer_role_occupied');
    case 'STAFF_ROLE_SLOT_RESERVED':
      return t('staff.offer_role_reserved');
    case 'STAFF_NOT_AT_CLUB':
      return t('staff.error_not_at_club');
    case 'PLAYER_WAGE_TOO_LOW':
      return t('player_offer.wage_too_low', {
        proposed: Number(params.proposed || 0).toLocaleString(),
        minWage: Number(params.minWage || 0).toLocaleString(),
        recommendedWage: Number(params.recommendedWage || 0).toLocaleString(),
      });
    case 'STAFF_WAGE_TOO_LOW':
      return t('staff.wage_too_low', {
        proposed: Number(params.proposed || 0).toLocaleString(),
        minWage: Number(params.minWage || 0).toLocaleString(),
        recommendedWage: Number(params.recommendedWage || 0).toLocaleString(),
      });
    default:
      return null;
  }
}
