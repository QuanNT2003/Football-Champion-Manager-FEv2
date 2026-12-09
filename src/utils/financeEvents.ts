export const CLUB_BALANCE_UPDATED = 'fc:club-balance-updated';
export interface ClubBalanceUpdate { clubId: string; cash: number; gold: number }
export function publishClubBalance(detail: ClubBalanceUpdate) {
  window.dispatchEvent(new CustomEvent<ClubBalanceUpdate>(CLUB_BALANCE_UPDATED, { detail }));
}
