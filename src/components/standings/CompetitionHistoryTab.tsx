import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Crown, Medal, Trophy } from 'lucide-react';
import { competitionsApi } from '../../services/competitions.service';
import { CompetitionHistoryClub, CompetitionHistoryResponse } from '../../types';
import { useTranslation } from '../../i18n';
import { useTournamentLocale } from '../../utils/tournamentLocalization';

interface CompetitionHistoryTabProps {
  competitionId: string;
  countryId?: string;
  currentClubId?: string;
}

export const CompetitionHistoryTab: React.FC<CompetitionHistoryTabProps> = ({
  competitionId,
  countryId,
  currentClubId,
}) => {
  const { t } = useTranslation();
  const { group } = useTournamentLocale();
  const navigate = useNavigate();

  const [data, setData] = useState<CompetitionHistoryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const reqRef = useRef(0);

  useEffect(() => {
    if (!competitionId) return;
    const reqId = ++reqRef.current;
    setLoading(true);
    competitionsApi
      .getHistory(competitionId, countryId)
      .then((res) => {
        if (reqId !== reqRef.current) return;
        setData(res);
      })
      .catch((err) => {
        if (reqId !== reqRef.current) return;
        console.error('Failed to load competition history:', err);
        setData(null);
      })
      .finally(() => {
        if (reqId === reqRef.current) setLoading(false);
      });
  }, [competitionId, countryId]);

  const renderClubCell = (club: CompetitionHistoryClub | null | undefined, emphasize = false) => {
    if (!club) {
      return <span style={{ color: 'var(--game-dim)', fontSize: '0.85rem' }}>—</span>;
    }
    const isMine = Boolean(currentClubId && club.id === currentClubId);
    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/clubs/${club.id}`);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          minWidth: 0,
        }}
      >
        <div
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '6px',
            backgroundColor: emphasize ? 'var(--game-gold-soft)' : 'var(--game-raised)',
            border: emphasize ? '1px solid var(--game-gold)' : '1px solid transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            fontSize: '0.82rem',
          }}
        >
          {club.logo_url ? (
            <img src={club.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            '⚽'
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontWeight: emphasize || isMine ? 800 : 600,
              color: isMine ? 'var(--game-accent)' : emphasize ? 'var(--game-ink)' : 'var(--game-text)',
              fontSize: emphasize ? '0.92rem' : '0.87rem',
            }}
          >
            {isMine && '⭐ '}
            {club.name}
          </span>
          {club.points != null && (
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: 'var(--game-raised)',
                color: 'var(--game-muted)',
              }}
            >
              {t('standings.history_pts_short', { pts: club.points })}
            </span>
          )}
        </div>
      </div>
    );
  };

  if (loading && !data) {
    return (
      <div className="card text-center" style={{ padding: '3rem' }}>
        <p style={{ color: 'var(--game-muted)', fontWeight: 600, margin: 0 }}>
          {t('standings.loading_comp', 'Đang tải dữ liệu giải đấu...')}
        </p>
      </div>
    );
  }

  const seasons = data?.seasons || [];
  const mostTitles = data?.mostTitles || [];
  const hasFinalScores = seasons.some((s) => Boolean(s.finalScore));

  if (seasons.length === 0) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 1.5rem', borderRadius: '16px' }}>
        <Trophy size={42} color="var(--game-dim)" style={{ marginBottom: '12px', display: 'inline-block' }} />
        <p style={{ color: 'var(--game-ink)', fontWeight: 700, fontSize: '1rem', margin: '0 0 6px' }}>
          {t('standings.history_empty', 'Chưa có nhà vô địch nào được ghi nhận trong lịch sử giải đấu này.')}
        </p>
        <p style={{ color: 'var(--game-muted)', fontSize: '0.86rem', margin: 0 }}>
          {t('standings.history_empty_sub', 'Danh sách các nhà vô địch sẽ tự động cập nhật sau khi mùa giải hiện tại khép lại.')}
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* All-Time Roll of Honour (Most Titles) */}
      {mostTitles.length > 0 && (
        <div className="card" style={{ padding: '1.15rem 1.25rem', borderRadius: '16px', border: '1px solid var(--game-line)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.9rem' }}>
            <Crown size={18} color="var(--game-gold)" />
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--game-ink)' }}>
              {t('standings.history_most_titles', 'Bảng Vàng Thành Tích (Nhiều Chức Vô Địch Nhất)')}
            </h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
            {mostTitles.slice(0, 6).map((item, idx) => {
              const isMine = Boolean(currentClubId && item.club.id === currentClubId);
              return (
                <div
                  key={item.club.id}
                  onClick={() => navigate(`/clubs/${item.club.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: idx === 0 ? 'rgba(234, 179, 8, 0.08)' : 'var(--game-input)',
                    border: isMine
                      ? '1.5px solid var(--game-success)'
                      : idx === 0
                      ? '1px solid var(--game-gold)'
                      : '1px solid var(--game-line)',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      backgroundColor: idx === 0 ? 'var(--game-gold-soft)' : 'var(--game-raised)',
                      color: idx === 0 ? 'var(--game-gold)' : 'var(--game-muted)',
                      flexShrink: 0,
                    }}
                  >
                    #{idx + 1}
                  </span>
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '7px',
                      backgroundColor: 'var(--game-raised)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.club.logo_url ? (
                      <img src={item.club.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      '🏆'
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        color: isMine ? 'var(--game-accent)' : 'var(--game-ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isMine && '⭐ '}
                      {item.club.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', marginTop: '2px' }}>
                      <span style={{ color: 'var(--game-gold)', fontWeight: 800 }}>
                        🏆 {t('standings.history_titles_count', { count: item.titles })}
                      </span>
                      {item.runnerUps > 0 && (
                        <span style={{ color: 'var(--game-muted)' }}>
                          · {t('standings.history_runner_up_count', { count: item.runnerUps })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Season-by-Season Champions List */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '16px', border: '1px solid var(--game-line)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            backgroundColor: 'var(--game-input)',
            borderBottom: '1px solid var(--game-line)',
          }}
        >
          <Trophy size={17} color="var(--game-gold)" />
          <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: 'var(--game-ink)' }}>
            {t('standings.history_champions_list', 'Danh Sách Các Nhà Vô Địch Qua Từng Mùa')}
          </h3>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--game-input)', borderBottom: '1.5px solid var(--game-line)', color: 'var(--game-text)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '11px 14px', textAlign: 'left', width: '160px' }}>
                  {t('standings.history_col_season', 'Mùa Giải')}
                </th>
                <th style={{ padding: '11px 14px', textAlign: 'left' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--game-gold)' }}>
                    <Trophy size={13} />
                    <span>{t('standings.history_col_champion', 'Nhà Vô Địch')}</span>
                  </span>
                </th>
                <th style={{ padding: '11px 14px', textAlign: 'left' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Medal size={13} />
                    <span>{t('standings.history_col_runner_up', 'Á Quân')}</span>
                  </span>
                </th>
                <th style={{ padding: '11px 14px', textAlign: 'left' }}>
                  {hasFinalScores ? (
                    <span>{t('standings.history_col_final', 'Chung Kết')}</span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Award size={13} />
                      <span>{t('standings.history_col_third', 'Hạng Ba')}</span>
                    </span>
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((row, idx) => {
                const isMineChampion = Boolean(currentClubId && row.champion?.id === currentClubId);
                return (
                  <tr
                    key={`${row.seasonId}-${row.groupName || 'main'}-${idx}`}
                    style={{
                      borderBottom: idx < seasons.length - 1 ? '1px solid var(--game-line)' : 'none',
                      backgroundColor: isMineChampion ? 'rgba(234, 179, 8, 0.08)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: 800, color: 'var(--game-ink)', fontSize: '0.88rem' }}>
                          {t('standings.history_season_n', { n: row.seasonNumber })}
                        </span>
                        {row.groupName && (
                          <span style={{ fontSize: '0.73rem', color: 'var(--game-accent)', fontWeight: 700 }}>
                            {group(row.groupName)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '11px 14px' }}>{renderClubCell(row.champion, true)}</td>
                    <td style={{ padding: '11px 14px' }}>{renderClubCell(row.runnerUp, false)}</td>
                    <td style={{ padding: '11px 14px' }}>
                      {hasFinalScores ? (
                        row.finalScore ? (
                          <span
                            style={{
                              fontWeight: 800,
                              fontSize: '0.85rem',
                              padding: '3px 10px',
                              borderRadius: '8px',
                              backgroundColor: 'var(--game-raised)',
                              color: 'var(--game-ink)',
                            }}
                          >
                            {row.finalScore}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--game-dim)' }}>—</span>
                        )
                      ) : (
                        renderClubCell(row.thirdPlace, false)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
