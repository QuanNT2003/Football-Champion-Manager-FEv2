import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, Clock, RotateCcw } from 'lucide-react';
import { competitionsApi } from '../../services/competitions.service';
import { CompetitionFixturesResponse } from '../../types';
import { useTranslation } from '../../i18n';
import { useTournamentLocale } from '../../utils/tournamentLocalization';
import { getFacepackUrl } from '../../utils/image';

interface CompetitionFixturesTabProps {
  competitionId: string;
  countryId?: string;
  groupId?: string;
  currentClubId?: string;
}

export const CompetitionFixturesTab: React.FC<CompetitionFixturesTabProps> = ({
  competitionId,
  countryId,
  groupId,
  currentClubId,
}) => {
  const { t } = useTranslation();
  const { group, round: localizeRound } = useTournamentLocale();
  const navigate = useNavigate();

  const [data, setData] = useState<CompetitionFixturesResponse | null>(null);
  const [selectedRoundNo, setSelectedRoundNo] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const reqRef = useRef(0);

  useEffect(() => {
    setSelectedRoundNo(undefined);
  }, [competitionId, countryId, groupId]);

  useEffect(() => {
    if (!competitionId) return;
    const reqId = ++reqRef.current;
    setLoading(true);
    competitionsApi
      .getFixtures(competitionId, countryId, undefined, groupId || undefined, selectedRoundNo)
      .then((res) => {
        if (reqId !== reqRef.current) return;
        setData(res);
      })
      .catch((err) => {
        if (reqId !== reqRef.current) return;
        console.error('Failed to load competition fixtures:', err);
        setData(null);
      })
      .finally(() => {
        if (reqId === reqRef.current) setLoading(false);
      });
  }, [competitionId, countryId, groupId, selectedRoundNo]);

  const rounds = data?.rounds || [];
  const activeRoundNo = data?.selectedRoundNo ?? data?.currentRoundNo ?? null;
  const activeRoundIndex = rounds.findIndex((r) => r.roundNo === activeRoundNo);
  const activeRound = activeRoundIndex >= 0 ? rounds[activeRoundIndex] : null;
  const isViewingCurrentRound =
    data?.currentRoundNo != null && activeRoundNo === data.currentRoundNo;

  const formatKickoff = (kickoff?: string) => {
    if (!kickoff) return '--:--';
    return kickoff.slice(0, 5);
  };

  const renderStatusBadge = (status: string) => {
    const upper = String(status || '').toUpperCase();
    if (upper === 'FINISHED' || upper === 'COMPLETED') {
      return (
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            padding: '2px 8px',
            borderRadius: '999px',
            backgroundColor: 'var(--game-accent-soft)',
            color: 'var(--game-accent)',
          }}
        >
          {t('standings.fixtures_status_finished', 'Kết thúc')}
        </span>
      );
    }
    if (upper === 'IN_PROGRESS' || upper === 'LIVE') {
      return (
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 800,
            padding: '2px 8px',
            borderRadius: '999px',
            backgroundColor: 'var(--game-danger-soft)',
            color: 'var(--game-danger)',
          }}
        >
          {t('standings.fixtures_status_live', 'Đang đá')}
        </span>
      );
    }
    return (
      <span
        style={{
          fontSize: '0.7rem',
          fontWeight: 700,
          padding: '2px 8px',
          borderRadius: '999px',
          backgroundColor: 'var(--game-raised)',
          color: 'var(--game-muted)',
        }}
      >
        {t('standings.fixtures_status_scheduled', 'Sắp đá')}
      </span>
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

  if (!data || rounds.length === 0) {
    return (
      <div className="card text-center" style={{ padding: '3.5rem 1.5rem', borderRadius: '16px' }}>
        <Calendar size={38} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
        <p style={{ color: 'var(--game-muted)', fontWeight: 600, margin: 0 }}>
          {t('standings.fixtures_empty', 'Chưa có lịch thi đấu cho giải đấu này trong mùa hiện tại.')}
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Round Navigation Bar */}
      <div
        className="card"
        style={{
          padding: '12px 16px',
          borderRadius: '14px',
          border: '1px solid var(--game-line)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={activeRoundIndex <= 0}
            onClick={() => activeRoundIndex > 0 && setSelectedRoundNo(rounds[activeRoundIndex - 1].roundNo)}
            title={t('standings.fixtures_prev_round', 'Vòng trước')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--game-line-strong)',
              backgroundColor: activeRoundIndex <= 0 ? 'var(--game-input)' : 'var(--game-surface)',
              color: activeRoundIndex <= 0 ? 'var(--game-dim)' : 'var(--game-ink)',
              cursor: activeRoundIndex <= 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronLeft size={16} />
          </button>

          <select
            value={activeRoundNo ?? ''}
            onChange={(e) => setSelectedRoundNo(Number(e.target.value))}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--game-line-strong)',
              backgroundColor: 'var(--game-surface)',
              color: 'var(--game-ink)',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            {rounds.map((r) => {
              const isCurr = r.roundNo === data.currentRoundNo;
              const label = localizeRound(r.name);
              const dayText = t('standings.fixtures_day', { day: r.seasonDay });
              return (
                <option key={r.id} value={r.roundNo}>
                  {label} ({dayText}){isCurr ? ` • ${t('standings.fixtures_round_current', 'Vòng hiện tại')}` : ''}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            disabled={activeRoundIndex < 0 || activeRoundIndex >= rounds.length - 1}
            onClick={() =>
              activeRoundIndex >= 0 &&
              activeRoundIndex < rounds.length - 1 &&
              setSelectedRoundNo(rounds[activeRoundIndex + 1].roundNo)
            }
            title={t('standings.fixtures_next_round', 'Vòng sau')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--game-line-strong)',
              backgroundColor:
                activeRoundIndex < 0 || activeRoundIndex >= rounds.length - 1
                  ? 'var(--game-input)'
                  : 'var(--game-surface)',
              color:
                activeRoundIndex < 0 || activeRoundIndex >= rounds.length - 1
                  ? 'var(--game-dim)'
                  : 'var(--game-ink)',
              cursor:
                activeRoundIndex < 0 || activeRoundIndex >= rounds.length - 1 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronRight size={16} />
          </button>

          {!isViewingCurrentRound && data.currentRoundNo != null && (
            <button
              type="button"
              onClick={() => setSelectedRoundNo(data.currentRoundNo!)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--game-green-line)',
                backgroundColor: 'var(--game-accent-soft)',
                color: 'var(--game-accent)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={13} />
              <span>{t('standings.fixtures_go_current', 'Về vòng hiện tại')}</span>
            </button>
          )}
        </div>

        {activeRound && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '0.82rem' }}>
            {isViewingCurrentRound && (
              <span
                style={{
                  padding: '3px 10px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--game-green-strong)',
                  color: 'var(--game-on-color)',
                  fontWeight: 800,
                  fontSize: '0.73rem',
                }}
              >
                {t('standings.fixtures_round_current', 'Vòng hiện tại')}
              </span>
            )}
            <span style={{ color: 'var(--game-muted)', fontWeight: 600 }}>
              {t('standings.fixtures_day', { day: activeRound.seasonDay })} •{' '}
              {t('standings.fixtures_finished_ratio', {
                done: activeRound.finishedCount,
                total: activeRound.matchCount,
              })}
            </span>
          </div>
        )}
      </div>

      {/* Matches List */}
      <div
        className="card"
        style={{
          padding: 0,
          borderRadius: '16px',
          border: '1px solid var(--game-line)',
          overflow: 'hidden',
          opacity: loading ? 0.65 : 1,
          transition: 'opacity 0.15s ease',
        }}
      >
        {data.matches.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--game-muted)' }}>
            {t('standings.fixtures_empty', 'Chưa có lịch thi đấu cho giải đấu này trong mùa hiện tại.')}
          </div>
        ) : (
          data.matches.map((m, idx) => {
            const isHomeMine = Boolean(currentClubId && m.homeClub?.id === currentClubId);
            const isAwayMine = Boolean(currentClubId && m.awayClub?.id === currentClubId);
            const involvesMyClub = isHomeMine || isAwayMine;
            const finished =
              m.status === 'FINISHED' || m.status === 'COMPLETED' || (m.homeScore != null && m.awayScore != null);

            return (
              <div
                key={m.id}
                onClick={() => navigate(`/matches/${m.id}`)}
                title={t('standings.fixtures_view_match', 'Nhấp để xem chi tiết trận đấu')}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(115px, 150px) 1fr auto 1fr minmax(90px, 110px)',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderBottom: idx < data.matches.length - 1 ? '1px solid var(--game-line)' : 'none',
                  backgroundColor: involvesMyClub ? 'rgba(34, 197, 94, 0.10)' : 'transparent',
                  borderLeft: involvesMyClub ? '4px solid var(--game-success)' : '4px solid transparent',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                className="hover:bg-game-accent-soft"
              >
                {/* Date & Time */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.76rem', color: 'var(--game-muted)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: 'var(--game-text)' }}>
                    <Clock size={12} />
                    <span>{formatKickoff(m.kickoffTime)}</span>
                    {m.matchDate && <span style={{ fontWeight: 500, color: 'var(--game-muted)' }}>· {m.matchDate}</span>}
                  </span>
                  {m.groupName && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--game-accent)', fontWeight: 700 }}>
                      {group(m.groupName)}
                    </span>
                  )}
                </div>

                {/* Home Club */}
                <div
                  onClick={(e) => {
                    if (m.homeClub?.id) {
                      e.stopPropagation();
                      navigate(`/clubs/${m.homeClub.id}`);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '8px',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontWeight: isHomeMine ? 800 : 600,
                      color: isHomeMine ? 'var(--game-accent)' : 'var(--game-ink)',
                      fontSize: '0.9rem',
                      textAlign: 'right',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isHomeMine && '⭐ '}
                    {m.homeClub?.name || 'TBD'}
                  </span>
                  <div
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '6px',
                      backgroundColor: 'var(--game-raised)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '0.8rem',
                    }}
                  >
                    {getFacepackUrl(m.homeClub?.logo_url) ? (
                      <img src={getFacepackUrl(m.homeClub?.logo_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      '⚽'
                    )}
                  </div>
                </div>

                {/* Score / VS Pill */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '72px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px 12px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      minWidth: '64px',
                      backgroundColor: finished ? 'var(--game-green-strong)' : 'var(--game-raised)',
                      color: finished ? 'var(--game-on-color)' : 'var(--game-muted)',
                      border: finished ? 'none' : '1px solid var(--game-line)',
                    }}
                  >
                    {finished ? `${m.homeScore ?? 0} - ${m.awayScore ?? 0}` : 'VS'}
                  </span>
                  {m.homePenaltyScore != null && m.awayPenaltyScore != null && (
                    <span style={{ fontSize: '0.68rem', color: 'var(--game-gold)', fontWeight: 700, marginTop: '2px' }}>
                      pen {m.homePenaltyScore}-{m.awayPenaltyScore}
                    </span>
                  )}
                </div>

                {/* Away Club */}
                <div
                  onClick={(e) => {
                    if (m.awayClub?.id) {
                      e.stopPropagation();
                      navigate(`/clubs/${m.awayClub.id}`);
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    gap: '8px',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '6px',
                      backgroundColor: 'var(--game-raised)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '0.8rem',
                    }}
                  >
                    {getFacepackUrl(m.awayClub?.logo_url) ? (
                      <img src={getFacepackUrl(m.awayClub?.logo_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      '⚽'
                    )}
                  </div>
                  <span
                    style={{
                      fontWeight: isAwayMine ? 800 : 600,
                      color: isAwayMine ? 'var(--game-accent)' : 'var(--game-ink)',
                      fontSize: '0.9rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {m.awayClub?.name || 'TBD'}
                    {isAwayMine && ' ⭐'}
                  </span>
                </div>

                {/* Status */}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  {renderStatusBadge(m.status)}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
