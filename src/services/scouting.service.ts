import { request } from './client';
import type { Player } from '../types';
import type { SkillFilterValues } from '../components/transfers/PlayerSkillFilterModal';

export type ScoutingScope = 'ALL' | 'FREE' | 'TRANSFER' | 'LOAN' | 'UNLISTED';
export interface ScoutingOverview {
  serverTime: string;
  playStyles: { id: number; code: string; name: string; name_vi: string }[];
  rules: { level: number; durationHours: number; playerCount: number; maxOvr: number; maxWage: number };
  scouts: { id: string; name: string; role: string; quality: number; suitabilityChance: number }[];
  recommendation: { coach: string | null; formation: string | null; needs: { position: string; required: number; available: number; deficit: number; minOvr: number; roleSuggestions: string[] }[] };
  active: { id: string; staffName: string; startedAt: string; completesAt: string; filters: SkillFilterValues; level: number; playerCount: number; suitabilityChance: number } | null;
  lastCompleted: { id: string; count: number; completedAt: string } | null;
  reports: { id: string; assignmentId: string; suitable: boolean; completedAt: string; expiresAt: string | null; unlocked: boolean; player: Player }[];
  page: number; total: number; totalPages: number;
}

export const scoutingApi = {
  overview: (clubId: string, page: number, signal?: AbortSignal) => request<ScoutingOverview>(`/scouting/club/${clubId}?page=${page}`, { signal }),
  start: (clubId: string, staffId: string, filters: Omit<SkillFilterValues, 'status'> & { status: ScoutingScope; styleId?: number; search?: string; maxWage?: number }) =>
    request<{ id: string; completesAt: string }>(`/scouting/club/${clubId}/assignments`, { method: 'POST', body: JSON.stringify({ staffId, filters }) }),
};
