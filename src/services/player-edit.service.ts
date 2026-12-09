import { request } from './client';

export const PLAYER_PROFILE_UPDATED = 'fc:player-profile-updated';
export type PreferredFoot = 'LEFT' | 'RIGHT' | 'BOTH';
export interface EditablePlayer {
  id: string;
  club_id: string;
  squad_type: string;
  squad_number: number | null;
  preferred_foot: PreferredFoot;
  height: number;
  weight: number;
}
export interface PlayerEditInput {
  squadNumber?: number;
  preferredFoot?: PreferredFoot;
  height?: number;
  weight?: number;
}
export interface PlayerEditOptions {
  player: EditablePlayer;
  gold: number;
  costs: { squadNumber: number; preferredFoot: number; height: number; weight: number };
  teammates: { id: string; name: string; squad_number: number | null }[];
}
export interface PlayerEditResult {
  player: EditablePlayer;
  swappedPlayer: { id: string; squad_number: number | null } | null;
  goldSpent: number;
  gold: number;
}
export const playerEditApi = {
  getOptions: (id: string) => request<PlayerEditOptions>(`/players/${id}/edit-options`),
  save: async (id: string, input: PlayerEditInput) => {
    const result = await request<PlayerEditResult>(`/players/${id}/profile`, {
      method: 'PUT', body: JSON.stringify(input),
    });
    window.dispatchEvent(new CustomEvent<PlayerEditResult>(PLAYER_PROFILE_UPDATED, { detail: result }));
    return result;
  },
};
