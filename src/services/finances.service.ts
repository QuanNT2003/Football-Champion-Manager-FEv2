import { request } from './client';
import { FinancialAccount, LedgerTransaction, ShopItem } from '../types';

export interface FinanceAmounts { cash: number; gold: number }
export interface FinanceEntry {
  id: string; type: string; category: string; amount: number; currency: 'CASH' | 'GOLD';
  description: string | null; date: string;
}
export interface FinanceWeek {
  id: string; startDate: string; endDate: string; opening: FinanceAmounts;
  income: FinanceAmounts; expense: FinanceAmounts; closing: FinanceAmounts; entries: FinanceEntry[];
}
export interface FinanceSeasonReport {
  clubId: string; season: { id: string; number: number; currentDay: number; totalDays: number };
  currentWeek: string; timeZone: string; balance: FinanceAmounts; opening: FinanceAmounts;
  income: FinanceAmounts; expense: FinanceAmounts; weeks: FinanceWeek[];
  weeklyCosts: {
    playerWages: number; staffWages: number; maintenance: number; stadiumMaintenance: number; total: number; nextChargeAt: string;
    facilities: { id: string; code: string; name: string; level: number; weeklyCost: number }[];
  };
}
export interface ExchangeResult { remaining_gold: number; new_cash: number; gold_spent: number; cash_received: number }

export const financesApi = {
  getSeasonReport: (clubId: string) => request<FinanceSeasonReport>(`/finances/club/${clubId}/season-report`),
  getBalance: (clubId: string) =>
    request<{ clubId: string; cash: number; gold: number }>(`/finances/club/${clubId}/balance`).then(data => ({
      club_id: data.clubId, cash_balance: Number(data.cash), gold_balance: Number(data.gold),
    } satisfies FinancialAccount)),

  getTransactions: (clubId: string) =>
    request<{ id: string; club_id: string; type: string; amount: number; currency_type?: 'CASH' | 'GOLD'; description: string; transaction_date: string }[]>(`/finances/club/${clubId}/transactions`).then(rows => rows.map(row => ({
      id: row.id, club_id: row.club_id, transaction_type: row.type, amount: Number(row.amount),
      description: row.description, created_at: row.transaction_date,
      currency_type: row.currency_type ?? 'CASH',
    } satisfies LedgerTransaction))),

  getShop: () => request<ShopItem[]>('/finances/gold-shop'),

  buyShopItem: (data: { club_id: string; item_id: string }) =>
    request<ExchangeResult>(`/finances/club/${data.club_id}/exchange-gold/${data.item_id}`, {
      method: 'POST',
    }),
};
