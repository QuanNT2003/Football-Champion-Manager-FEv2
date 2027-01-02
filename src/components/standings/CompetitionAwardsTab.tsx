import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Award, Loader2 } from 'lucide-react';
import {
  AwardPlayerEntry,
  awardsApi,
  CompetitionAwardSeasonRow,
} from '../../services/awards.service';
import { playersApi } from '../../services/players.service';
import { Player } from '../../types';
import { useTranslation } from '../../i18n';
import { localizeAwardStat, PlayerAvatar } from '../awards/AwardTopThreeShowcase';
import '../awards/awards.css';

interface Props {
  competitionId?: string;
  countryId?: string;
  competitionName?: string;
}

export const CompetitionAwardsTab: React.FC<Props> = ({
  competitionId,
  countryId,
  competitionName,
}) => {
  const { t } = useTranslation();
  const outlet = useOutletContext<{ setSelectedPlayer?: (player: Player | null) => void }>() || {};

  const [seasons, setSeasons] = useState<CompetitionAwardSeasonRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!competitionId && !competitionName) {
        setSeasons([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);
        const res = await awardsApi.getCompetitionHistory({
          competitionId,
          countryId,
          competitionName,
        });
        if (!cancelled) {
          setSeasons(Array.isArray(res?.seasons) ? res.seasons : []);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || t('awards.load_error', 'Failed to load awards data'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [competitionId, countryId, competitionName, t]);

  const handleSelectPlayer = async (entry: AwardPlayerEntry) => {
    if (!outlet.setSelectedPlayer) return;
    try {
      const full = await playersApi.getPlayerById(entry.playerId);
      if (full) {
        outlet.setSelectedPlayer(full);
        return;
      }
    } catch (err) {
      console.error('Failed to load player details:', err);
    }
    outlet.setSelectedPlayer({
      id: entry.playerId,
      name: entry.playerName,
      first_name: entry.playerName,
      last_name: '',
      photo_url: entry.photoUrl,
    } as any);
  };

  const renderTopOneCell = (entry: AwardPlayerEntry | null) => {
    if (!entry) {
      return <span style={{ color: 'var(--game-muted)' }}>—</span>;
    }
    return (
      <button
        type="button"
        className="awards-player-cell-btn"
        onClick={() => handleSelectPlayer(entry)}
        title={`${entry.playerName} (${entry.clubName}) — ${localizeAwardStat(entry.primaryStatText, t)}`}
      >
        <PlayerAvatar photoUrl={entry.photoUrl} name={entry.playerName} size="sm" />
        <div className="awards-player-cell-meta">
          <span className="awards-player-cell-name">{entry.playerName}</span>
          <span className="awards-player-cell-sub">
            {entry.clubName} · {localizeAwardStat(entry.primaryStatText, t)}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <div className="awards-section-head">
        <h2>
          <Award size={18} color="var(--game-accent)" />
          <span>{t('awards.comp_tab', 'Giải thưởng')}</span>
        </h2>
      </div>

      {loading ? (
        <div className="awards-empty">
          <Loader2 size={22} className="animate-spin" style={{ margin: '0 auto 0.5rem' }} />
          <div>{t('awards.loading', 'Loading...')}</div>
        </div>
      ) : error ? (
        <div className="awards-empty" style={{ color: 'var(--game-danger, #ef4444)' }}>
          {error}
        </div>
      ) : seasons.length === 0 ? (
        <div className="awards-empty">
          {t('awards.comp_no_history', 'Chưa có dữ liệu giải thưởng cá nhân các mùa trước của giải đấu này.')}
        </div>
      ) : (
        <div className="awards-table-wrap">
          <table className="awards-history-table">
            <thead>
              <tr>
                <th>{t('awards.season_col', 'Mùa Giải')}</th>
                <th>{t('awards.comp_top_scorer', 'Ghi bàn')}</th>
                <th>{t('awards.comp_top_assists', 'Kiến tạo')}</th>
                <th>{t('awards.comp_best_player', 'Best Player')}</th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((row) => (
                <tr key={row.seasonId}>
                  <td className="awards-season-cell">{t('awards.season_prefix', 'Season')} {row.seasonNumber}</td>
                  <td>{renderTopOneCell(row.topScorer)}</td>
                  <td>{renderTopOneCell(row.topAssists)}</td>
                  <td>{renderTopOneCell(row.bestPlayer)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
