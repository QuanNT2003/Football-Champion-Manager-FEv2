export const GAME_TOAST_EVENT = 'fc:game-toast';

export type GameToastVariant = 'success' | 'error' | 'warning';

export interface GameToastPayload {
  message: string;
  variant: GameToastVariant;
}

export function notifyGameToast(message: string, variant: GameToastVariant = 'success') {
  if (typeof window === 'undefined' || !message) return;
  window.dispatchEvent(new CustomEvent<GameToastPayload>(GAME_TOAST_EVENT, {
    detail: { message, variant },
  }));
}
