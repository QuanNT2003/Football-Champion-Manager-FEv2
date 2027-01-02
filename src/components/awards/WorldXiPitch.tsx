import React, { useEffect, useState } from 'react';
import { AwardPlayerEntry, WorldXiResponse } from '../../services/awards.service';
import { localizeAwardStat } from './AwardTopThreeShowcase';
import { useTranslation } from '../../i18n';
import { Shield } from 'lucide-react';

function PitchAvatar({ photoUrl, name }: { photoUrl?: string | null; name: string }) {
  const [err, setErr] = useState(false);
  useEffect(() => {
    setErr(false);
  }, [photoUrl]);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || '?';

  if (photoUrl && !err) {
    return <img src={photoUrl} alt={name} onError={() => setErr(true)} />;
  }
  return <span>{initials}</span>;
}

interface Props {
  data: WorldXiResponse;
  onSelectSeason: (seasonId: string) => void;
  onSelectPlayer: (entry: AwardPlayerEntry) => void;
}

export const WorldXiPitch: React.FC<Props> = ({ data, onSelectSeason, onSelectPlayer }) => {
  const { t } = useTranslation();

  const formatSlotLabel = (slotCode: string) => slotCode.replace(/\d+$/, '');

  return (
    <section className="awards-section-card">
      <div className="awards-section-head">
        <h2>
          <Shield size={18} color="var(--game-accent)" />
          <span>
            {t('awards.world_xi_title', 'Đội Hình Tiêu Biểu')} ({data.formation})
          </span>
        </h2>

        {data.seasons.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <label
              htmlFor="world-xi-season-select"
              style={{ fontSize: '0.8rem', color: 'var(--game-muted)' }}
            >
              {t('awards.select_season', 'Chọn mùa giải')}:
            </label>
            <select
              id="world-xi-season-select"
              className="awards-season-select"
              value={data.selectedSeason?.seasonId || ''}
              onChange={(e) => onSelectSeason(e.target.value)}
            >
              {data.seasons.map((s) => (
                <option key={s.seasonId} value={s.seasonId}>
                  {t('awards.season_prefix', 'Season')} {s.seasonNumber}
                  {s.isCurrent ? ` (${t('awards.current_season_label', 'Mùa hiện tại')})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="world-xi-pitch">
        <div className="world-xi-pitch-lines">
          <div className="world-xi-pitch-halfline" />
          <div className="world-xi-pitch-circle" />
          <div className="world-xi-pitch-box-top" />
          <div className="world-xi-pitch-box-bottom" />
        </div>

        {data.slots.map((slot) => {
          const p = slot.player;
          return (
            <button
              key={slot.slotRank}
              type="button"
              className="world-xi-node"
              style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
              disabled={!p}
              onClick={() => p && onSelectPlayer(p)}
              title={p ? `${p.playerName} (${p.clubName}) — ${localizeAwardStat(p.primaryStatText, t)}` : slot.slotCode}
            >
              <div style={{ position: 'relative' }}>
                <div className="world-xi-avatar-wrap">
                  {p ? <PitchAvatar photoUrl={p.photoUrl} name={p.playerName} /> : <span>—</span>}
                </div>
                <span className="world-xi-pos-badge">{formatSlotLabel(slot.slotCode)}</span>
              </div>
              <div className="world-xi-nameplate">
                <div className="world-xi-player-name">{p ? p.playerName : 'TBD'}</div>
                <div className="world-xi-player-sub">
                  {p ? `${p.clubName} · ${p.score.toFixed(1)}` : formatSlotLabel(slot.slotCode)}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
