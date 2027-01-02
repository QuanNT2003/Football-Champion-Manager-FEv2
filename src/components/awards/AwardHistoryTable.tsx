import React from 'react';
import { AwardHistorySeasonRow, AwardPlayerEntry } from '../../services/awards.service';
import { localizeAwardStat, PlayerAvatar } from './AwardTopThreeShowcase';
import { useTranslation } from '../../i18n';
import { History } from 'lucide-react';

interface Props {
  history: AwardHistorySeasonRow[];
  onSelectPlayer: (entry: AwardPlayerEntry) => void;
}

export const AwardHistoryTable: React.FC<Props> = ({ history, onSelectPlayer }) => {
  const { t } = useTranslation();

  const renderCell = (entry: AwardPlayerEntry | null) => {
    if (!entry) {
      return <span style={{ color: 'var(--game-muted)' }}>—</span>;
    }
    return (
      <button
        type="button"
        className="awards-player-cell-btn"
        onClick={() => onSelectPlayer(entry)}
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
    <section className="awards-section-card">
      <div className="awards-section-head">
        <h2>
          <History size={18} color="var(--game-accent)" />
          <span>{t('awards.history_title', 'Lịch Sử Trao Giải Theo Mùa')}</span>
        </h2>
      </div>

      {history.length === 0 ? (
        <div className="awards-empty">
          {t('awards.no_history', 'Chưa có lịch sử trao giải từ các mùa giải trước.')}
        </div>
      ) : (
        <div className="awards-table-wrap">
          <table className="awards-history-table">
            <thead>
              <tr>
                <th>{t('awards.season_col', 'Mùa Giải')}</th>
                <th>{t('awards.top1', 'Top 1')}</th>
                <th>{t('awards.top2', 'Top 2')}</th>
                <th>{t('awards.top3', 'Top 3')}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((row) => (
                <tr key={row.seasonId}>
                  <td className="awards-season-cell">{t('awards.season_prefix', 'Season')} {row.seasonNumber}</td>
                  <td>{renderCell(row.top1)}</td>
                  <td>{renderCell(row.top2)}</td>
                  <td>{renderCell(row.top3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
