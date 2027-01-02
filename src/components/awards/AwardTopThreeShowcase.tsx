import React, { useEffect, useState } from 'react';
import { AwardPlayerEntry } from '../../services/awards.service';
import { useTranslation } from '../../i18n';
import { Trophy } from 'lucide-react';

function PlayerAvatar({
  photoUrl,
  name,
  size = 'lg',
}: {
  photoUrl?: string | null;
  name: string;
  size?: 'lg' | 'sm';
}) {
  const [imgErr, setImgErr] = useState(false);
  useEffect(() => {
    setImgErr(false);
  }, [photoUrl]);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

  const cls = size === 'lg' ? 'awards-avatar awards-avatar-lg' : 'awards-avatar awards-avatar-sm';
  if (photoUrl && !imgErr) {
    return (
      <div className={cls}>
        <img
          src={photoUrl}
          alt={name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setImgErr(true)}
        />
      </div>
    );
  }
  return <div className={cls}>{initials}</div>;
}

export function localizeAwardStat(raw: string, t: (key: string, fallback?: string) => string): string {
  return String(raw || '')
    .replace(/\bsạch lưới\b/g, t('awards.unit_clean_sheets', 'clean sheets'))
    .replace(/\bkiến tạo\b/g, t('awards.unit_assists', 'assists'))
    .replace(/\bbàn\b/g, t('awards.unit_goals', 'goals'))
    .replace(/\bTB\b/g, t('awards.unit_avg', 'avg'))
    .replace(/(\d)\s*đ\b/g, `$1 ${t('awards.unit_pts', 'pts')}`);
}

export { PlayerAvatar };

interface Props {
  seasonNumber?: number;
  isFinalized?: boolean;
  top3: AwardPlayerEntry[];
  onSelectPlayer: (entry: AwardPlayerEntry) => void;
}

export const AwardTopThreeShowcase: React.FC<Props> = ({
  seasonNumber,
  isFinalized,
  top3,
  onSelectPlayer,
}) => {
  const { t } = useTranslation();

  return (
    <section className="awards-section-card">
      <div className="awards-section-head">
        <h2>
          <Trophy size={18} color="var(--game-accent)" />
          <span>
            {t('awards.current_top3', 'Top 3 Mùa Hiện Tại')}
            {seasonNumber ? ` — ${t('awards.season_prefix', 'Season')} ${seasonNumber}` : ''}
          </span>
        </h2>
        {!isFinalized && (
          <span className="awards-live-badge">{t('awards.live_race', 'Đang tranh tài')}</span>
        )}
      </div>

      {top3.length === 0 ? (
        <div className="awards-empty">
          {t('awards.no_current_data', 'Chưa có dữ liệu thi đấu trong mùa giải hiện tại.')}
        </div>
      ) : (
        <div className="awards-top3-grid">
          {top3.map((entry) => (
            <button
              key={`${entry.rank}-${entry.playerId}`}
              type="button"
              className={`awards-podium-card rank-${entry.rank}`}
              onClick={() => onSelectPlayer(entry)}
            >
              <span className={`awards-rank-medal rank-${entry.rank}`}>#{entry.rank}</span>
              <PlayerAvatar photoUrl={entry.photoUrl} name={entry.playerName} size="lg" />
              <div className="awards-podium-info">
                <div className="awards-player-name" title={entry.playerName}>
                  {entry.playerName}
                </div>
                <div className="awards-club-name" title={entry.clubName}>
                  {entry.clubName}
                </div>
                <span className="awards-stat-pill">{localizeAwardStat(entry.primaryStatText, t)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
