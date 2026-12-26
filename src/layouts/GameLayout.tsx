import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { Club, Player, TimelineData, User } from '../types';
import type { GameToastPayload } from '../utils/gameToast';
import { FeatureFrame } from '../components/shell/FeatureFrame';
import { GameTopBar } from '../components/shell/GameTopBar';
import { GameSidebar } from '../components/shell/GameSidebar';
import { useTranslation } from '../i18n';
import { PlayerDetailModal } from '../components/player';

interface Props {
  club: Club;
  user: User;
  timeline: TimelineData | null;
  players: Player[];
  selectedPlayer: Player | null;
  globalNotification: GameToastPayload | string | null;
  onLogout: () => void;
  loadClubSquad: (clubId: string) => Promise<void> | void;
  setSelectedPlayer: (player: Player | null) => void;
}

export function GameLayout({
  club, user, timeline, players, selectedPlayer, globalNotification, onLogout, loadClubSquad, setSelectedPlayer,
}: Props) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="game-shell">
      <GameSidebar squadCount={players.length} />
      <div className="game-stage">
        <GameTopBar club={club} user={user} timeline={timeline} onLogout={onLogout} />
        <main className="game-main">
          <FeatureFrame>
            <Suspense fallback={<div className="game-route-loading" role="status"><Loader2 className="animate-spin" size={24} /> {t('common.loading')}</div>}>
              <Outlet context={{ setSelectedPlayer }} />
            </Suspense>
          </FeatureFrame>
        </main>
      </div>
      {globalNotification && (() => {
        const toast: GameToastPayload = typeof globalNotification === 'string'
          ? { message: globalNotification, variant: 'success' }
          : globalNotification;
        const isError = toast.variant === 'error';
        const isWarning = toast.variant === 'warning';
        return (
          <div
            className="game-toast"
            role={isError ? 'alert' : 'status'}
            style={isError ? {
              background: 'var(--game-danger-soft)',
              border: '1.5px solid var(--game-danger)',
              color: 'var(--game-danger)',
              zIndex: 100001,
            } : isWarning ? {
              background: 'var(--game-gold-soft)',
              border: '1.5px solid var(--game-gold)',
              color: 'var(--game-gold)',
              zIndex: 100001,
            } : { zIndex: 100001 }}
          >
            {isError ? <AlertCircle size={20} style={{ color: 'var(--game-danger)' }} /> : isWarning ? <AlertTriangle size={20} style={{ color: 'var(--game-gold)' }} /> : <CheckCircle2 size={20} />}
            <span>{toast.message}</span>
          </div>
        );
      })()}
      {selectedPlayer && (
        <PlayerDetailModal
          player={selectedPlayer}
          playersList={players}
          currentClubId={club.id}
          onClose={() => setSelectedPlayer(null)}
          onSelectPlayer={setSelectedPlayer}
          onPlayerUpdated={() => loadClubSquad(club.id)}
        />
      )}
    </div>
  );
}


