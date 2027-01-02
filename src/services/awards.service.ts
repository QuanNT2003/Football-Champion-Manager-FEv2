import { request } from './client';

export interface AwardCatalogItem {
  code: string;
  name: string;
  category: string;
  frequency: string;
  trophyUrl?: string | null;
  metricLabel?: string;
}

export interface AwardCatalogResponse {
  global: AwardCatalogItem[];
  team: AwardCatalogItem & { formation: string };
}

export interface AwardPlayerEntry {
  rank: number;
  playerId: string;
  playerName: string;
  photoUrl: string | null;
  clubId: string | null;
  clubName: string;
  clubLogoUrl: string | null;
  score: number;
  primaryStatText: string;
}

export interface AwardHistorySeasonRow {
  seasonId: string;
  seasonNumber: number;
  top1: AwardPlayerEntry | null;
  top2: AwardPlayerEntry | null;
  top3: AwardPlayerEntry | null;
}

export interface AwardOverviewResponse {
  award: {
    code: string;
    name: string;
    category: string;
    trophyUrl?: string | null;
    metricLabel: string;
  };
  currentSeason: {
    seasonId: string;
    seasonNumber: number;
    isFinalized: boolean;
    top3: AwardPlayerEntry[];
  } | null;
  history: AwardHistorySeasonRow[];
}

export interface WorldXiSlot {
  slotRank: number;
  slotCode: string;
  line: 'GK' | 'DEF' | 'MID' | 'FWD';
  x: number;
  y: number;
  player: AwardPlayerEntry | null;
}

export interface WorldXiResponse {
  formation: string;
  seasons: Array<{ seasonId: string; seasonNumber: number; isCurrent: boolean }>;
  selectedSeason: { seasonId: string; seasonNumber: number; isCurrent: boolean } | null;
  slots: WorldXiSlot[];
}

export interface CompetitionAwardSeasonRow {
  seasonId: string;
  seasonNumber: number;
  topScorer: AwardPlayerEntry | null;
  topAssists: AwardPlayerEntry | null;
  bestPlayer: AwardPlayerEntry | null;
}

export interface CompetitionAwardsHistoryResponse {
  competitionName: string;
  seasons: CompetitionAwardSeasonRow[];
}

export const awardsApi = {
  getCatalog: () => request<AwardCatalogResponse>('/awards/catalog'),

  getOverview: (code: string) =>
    request<AwardOverviewResponse>(`/awards/${encodeURIComponent(code)}/overview`),

  getWorldXi: (seasonId?: string) => {
    const qs = seasonId ? `?seasonId=${encodeURIComponent(seasonId)}` : '';
    return request<WorldXiResponse>(`/awards/world-xi${qs}`);
  },

  getCompetitionHistory: (params: {
    competitionId?: string;
    countryId?: string;
    competitionName?: string;
  }) => {
    const query = new URLSearchParams();
    if (params.competitionId) query.set('competitionId', params.competitionId);
    if (params.countryId) query.set('countryId', params.countryId);
    if (params.competitionName) query.set('competitionName', params.competitionName);
    return request<CompetitionAwardsHistoryResponse>(`/awards/competition-history?${query.toString()}`);
  },
};
