import { request } from './client';
import {
  Competition,
  StandingItem,
  PlayerStat,
  GroupStandings,
  KnockoutBracketResponse,
  StandingsZoneRule,
  StandingsQualificationMeta,
  CompetitionFixturesResponse,
  CompetitionHistoryResponse,
} from '../types';

export interface CompetitionCountry {
  id: string;
  name: string;
  code: string;
  flag_url?: string | null;
  confederation?: {
    code: string;
    name: string;
  } | null;
}

export interface CompetitionTeam {
  id: string;
  name: string;
  short_name?: string;
  logo_url?: string;
  city?: string;
  country?: string;
  stadium?: {
    name: string;
    capacity: number;
  } | null;
  reputation: number;
  manager?: {
    id: string;
    username: string;
  } | null;
}

export interface CompetitionsMenuResponse {
  country: {
    id: string;
    name: string;
    code: string;
    flag_url: string | null;
  } | null;
  confederation: {
    id: string;
    name: string;
    code: string;
  } | null;
  domestic: {
    league: {
      currentCompId: string;
      name: string;
      tiers: Array<{
        id: string;
        tier: number;
        name: string;
        code: string;
      }>;
    };
    nationalCup: {
      id: string;
      name: string;
      type: string;
    } | null;
    superCup: {
      id: string;
      name: string;
      type: string;
    } | null;
    youthCup: {
      id: string;
      name: string;
      type: string;
    } | null;
  };
  continental: Array<{
    id: string;
    name: string;
    code: string;
    competition_type: string;
    confederation_code: string;
  }>;
  international: Array<{
    id: string;
    name: string;
    code: string;
    competition_type: string;
  }>;
}

export interface ConfederationSummary {
  id: string;
  code: string;
  name: string;
  short_name: string;
  continent: string;
  countryCount: number;
  representativeCountryId: string;
}

export interface ConfederationCountryRankingItem {
  confedRank: number;
  worldRank: number | null;
  previousRank: number | null;
  country: {
    id: string;
    code: string;
    name: string;
    flag_url?: string | null;
  };
  points: number;
  slots: {
    c1: number;
    c2: number;
    c3: number;
    total: number;
  };
}

export interface ConfederationRankingsResponse {
  confederation: ConfederationSummary | null;
  confederations: ConfederationSummary[];
  rankings: ConfederationCountryRankingItem[];
}

export interface CompetitionTransferClubBrief {
  id: string;
  name: string;
  short_name?: string | null;
  logo_url?: string | null;
}

export interface CompetitionTransferItem {
  id: string;
  seasonDay: number;
  transferDate?: string | null;
  isLoan: boolean;
  isFree: boolean;
  transferFee: number;
  direction: 'IN' | 'OUT' | 'INTERNAL';
  player: {
    id: string;
    name: string;
    age: number;
    ovr: number;
    position?: string | null;
    photo_url?: string | null;
  } | null;
  fromClub: CompetitionTransferClubBrief | null;
  toClub: CompetitionTransferClubBrief | null;
}

export interface CompetitionPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CompetitionTransfersResponse {
  competitionId: string;
  seasonId?: string | null;
  seasonNumber: number;
  totalFee: number;
  count: number;
  pagination?: CompetitionPagination;
  items: CompetitionTransferItem[];
}

export interface CompetitionManagerEvent {
  id: string;
  eventType: 'APPOINTED' | 'SACKED' | 'DEPARTED';
  seasonDay: number;
  status: string;
  salary: number;
  compensationFee: number;
  staff: {
    id: string;
    name: string;
    age: number;
    reputation: number;
    coachingLicense?: string | null;
    tacticalStyle?: string | null;
    photo_url?: string | null;
    country?: { name: string; code: string; flag_url?: string | null } | null;
  } | null;
  club: CompetitionTransferClubBrief | null;
  fromClub: CompetitionTransferClubBrief | null;
}

export interface CompetitionManagersResponse {
  competitionId: string;
  seasonId?: string | null;
  seasonNumber: number;
  summary: { appointed: number; sacked: number; departed: number };
  pagination?: CompetitionPagination;
  events: CompetitionManagerEvent[];
}

export const competitionsApi = {
  getMenu: (countryId?: string) => {
    let url = '/competitions/menu';
    if (countryId) url += `?countryId=${encodeURIComponent(countryId)}`;
    return request<CompetitionsMenuResponse>(url);
  },

  getTransfers: (
    competitionId: string,
    countryId?: string,
    groupId?: string,
    options?: { page?: number; limit?: number; type?: string; sort?: string },
  ) => {
    let url = `/competitions/${competitionId}/transfers`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (options?.page) params.push(`page=${encodeURIComponent(String(options.page))}`);
    if (options?.limit) params.push(`limit=${encodeURIComponent(String(options.limit))}`);
    if (options?.type && options.type !== 'ALL') params.push(`type=${encodeURIComponent(options.type)}`);
    if (options?.sort && options.sort !== 'LATEST') params.push(`sort=${encodeURIComponent(options.sort)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<CompetitionTransfersResponse>(url);
  },

  getManagers: (
    competitionId: string,
    countryId?: string,
    groupId?: string,
    options?: { page?: number; limit?: number; eventType?: string },
  ) => {
    let url = `/competitions/${competitionId}/managers`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (options?.page) params.push(`page=${encodeURIComponent(String(options.page))}`);
    if (options?.limit) params.push(`limit=${encodeURIComponent(String(options.limit))}`);
    if (options?.eventType && options.eventType !== 'ALL') {
      params.push(`eventType=${encodeURIComponent(options.eventType)}`);
    }
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<CompetitionManagersResponse>(url);
  },

  getConfederationRankings: (countryId?: string, confederationId?: string) => {
    let url = '/competitions/confederation-rankings';
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (confederationId) params.push(`confederationId=${encodeURIComponent(confederationId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<ConfederationRankingsResponse>(url);
  },

  getCountries: (search?: string) => {
    let url = '/competitions/countries';
    if (search) url += `?search=${encodeURIComponent(search)}`;
    return request<CompetitionCountry[]>(url);
  },

  getAll: (countryId?: string) => {
    let url = '/competitions';
    if (countryId) url += `?countryId=${encodeURIComponent(countryId)}`;
    return request<Competition[]>(url);
  },

  getStandings: (competitionId: string, countryId?: string, seasonId?: string, groupId?: string) => {
    let url = `/competitions/${competitionId}/standings`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (seasonId) params.push(`seasonId=${encodeURIComponent(seasonId)}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<{
      competitionId: string;
      seasonId?: string | null;
      stageName: string;
      formatType?: 'LEAGUE' | 'KNOCKOUT' | 'GROUP_KNOCKOUT';
      formatLabel?: string;
      qualificationRules?: StandingsZoneRule[];
      qualificationMeta?: StandingsQualificationMeta;
      groups?: GroupStandings[];
      standings: StandingItem[];
    } | StandingItem[]>(url);
  },

  getKnockoutBracket: (competitionId: string, countryId?: string, seasonId?: string) => {
    let url = `/competitions/${competitionId}/knockout-bracket`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (seasonId) params.push(`seasonId=${encodeURIComponent(seasonId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<KnockoutBracketResponse>(url);
  },

  getTopScorers: (competitionId: string, countryId?: string, limit?: number, groupId?: string) => {
    let url = `/competitions/${competitionId}/top-scorers`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (limit) params.push(`limit=${limit}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<PlayerStat[]>(url);
  },

  getTopAssists: (competitionId: string, countryId?: string, limit?: number, groupId?: string) => {
    let url = `/competitions/${competitionId}/top-assists`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (limit) params.push(`limit=${limit}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<PlayerStat[]>(url);
  },

  getTopPlayers: (competitionId: string, countryId?: string, limit?: number, groupId?: string) => {
    let url = `/competitions/${competitionId}/top-players`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (limit) params.push(`limit=${limit}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<PlayerStat[]>(url);
  },

  getTeams: (competitionId: string, countryId?: string, groupId?: string) => {
    let url = `/competitions/${competitionId}/teams`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<CompetitionTeam[]>(url);
  },

  getFixtures: (
    competitionId: string,
    countryId?: string,
    seasonId?: string,
    groupId?: string,
    roundNo?: number,
  ) => {
    let url = `/competitions/${competitionId}/fixtures`;
    const params: string[] = [];
    if (countryId) params.push(`countryId=${encodeURIComponent(countryId)}`);
    if (seasonId) params.push(`seasonId=${encodeURIComponent(seasonId)}`);
    if (groupId) params.push(`groupId=${encodeURIComponent(groupId)}`);
    if (roundNo != null) params.push(`roundNo=${encodeURIComponent(String(roundNo))}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return request<CompetitionFixturesResponse>(url);
  },

  getHistory: (competitionId: string, countryId?: string) => {
    let url = `/competitions/${competitionId}/history`;
    if (countryId) url += `?countryId=${encodeURIComponent(countryId)}`;
    return request<CompetitionHistoryResponse>(url);
  },
};
