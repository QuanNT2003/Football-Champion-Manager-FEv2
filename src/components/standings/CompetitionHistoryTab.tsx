import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Coins, Info, Ticket, Trophy } from 'lucide-react';
import { competitionsApi } from '../../services/competitions.service';
import {
  CompetitionHistoryClub,
  CompetitionHistoryResponse,
  CompetitionPrizeRules,
  CompetitionPrizeTierItem,
} from '../../types';
import { useTranslation } from '../../i18n';
import { useTournamentLocale } from '../../utils/tournamentLocalization';
import { formatFinanceCash } from '../../utils/financeMoney';
import { getFacepackUrl } from '../../utils/image';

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
  const { t, language } = useTranslation();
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

  const renderClubCell = (club: CompetitionHistoryClub | null | undefined) => {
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
            backgroundColor: 'var(--game-gold-soft)',
            border: '1px solid var(--game-gold)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            fontSize: '0.82rem',
          }}
        >
          {getFacepackUrl(club.logo_url) ? (
            <img src={getFacepackUrl(club.logo_url)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          ) : (
            '⚽'
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontWeight: 800,
              color: isMine ? 'var(--game-accent)' : 'var(--game-ink)',
              fontSize: '0.9rem',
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
  const prizeRules = data?.prizeRules;

  const getPrizeRowLabel = (row: CompetitionPrizeTierItem): string => {
    switch (row.key) {
      case 'RANK_1':
        return t('standings.prize_row_rank_1', 'Hạng 1 (Vô Địch)');
      case 'RANK_2':
        return t('standings.prize_row_rank_2', 'Hạng 2 (Á Quân)');
      case 'RANK_3_4':
        return t('standings.prize_row_rank_3_4', 'Hạng 3 – 4');
      case 'RANK_5_PLUS':
        return t('standings.prize_row_rank_5_plus', {
          min: row.rankMin ?? 5,
          max: row.rankMax ?? 16,
        });
      case 'CHAMPION':
        return t('standings.prize_row_champion', 'Vô Địch');
      case 'RUNNER_UP':
        return t('standings.prize_row_runner_up', 'Á Quân');
      case 'SEMI_FINAL':
        return t('standings.prize_row_semi_final', 'Bán Kết');
      case 'QUARTER_FINAL':
        return t('standings.prize_row_quarter_final', 'Tứ Kết');
      case 'ROUND_16':
        return t('standings.prize_row_round_16', 'Vòng 1/8');
      case 'GROUP_STAGE':
        return t('standings.prize_row_group_stage', 'Vòng Bảng');
      default:
        return row.key;
    }
  };

  const getPrizeRowAccent = (key: CompetitionPrizeTierItem['key']) => {
    if (key === 'RANK_1' || key === 'CHAMPION') {
      return { dot: 'var(--game-gold)', amountColor: 'var(--game-gold)' };
    }
    if (key === 'RANK_2' || key === 'RUNNER_UP') {
      return { dot: '#94a3b8', amountColor: 'var(--game-ink)' };
    }
    if (key === 'RANK_3_4' || key === 'SEMI_FINAL') {
      return { dot: 'var(--game-accent)', amountColor: 'var(--game-ink)' };
    }
    return { dot: 'var(--game-dim)', amountColor: 'var(--game-text)' };
  };

  const renderPrizeRulesCard = (rules: CompetitionPrizeRules | undefined) => {
    const isLeagueMode = rules?.payoutMode === 'FINAL_POSITION';
    const noPrizeText =
      rules && rules.matchBonuses.length === 0
        ? t(
            'standings.prize_note_none_national',
            'Giải đấu cấp Đội tuyển Quốc gia không áp dụng quỹ thưởng tiền mặt cho CLB.',
          )
        : t(
            'standings.prize_note_none',
            'Giải đấu hiện chưa áp dụng quỹ thưởng tiền mặt riêng theo thứ hạng/vòng đấu. CLB tham dự nhận danh hiệu vinh danh và doanh thu bán vé sân nhà.',
          );

    return (
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          borderRadius: '16px',
          border: '1px solid var(--game-line)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '12px 16px',
            backgroundColor: 'var(--game-input)',
            borderBottom: '1px solid var(--game-line)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Coins size={17} color="var(--game-gold)" />
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: 'var(--game-ink)' }}>
              {t('standings.prize_title', 'Bảng Tiền Thưởng Giải Đấu')}
            </h3>
          </div>
          {isLeagueMode && rules?.tier != null && (
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                backgroundColor: 'var(--game-raised)',
                color: 'var(--game-text)',
                border: '1px solid var(--game-line)',
              }}
            >
              {t('standings.prize_badge_tier', { tier: rules.tier })}
            </span>
          )}
        </div>

        {rules?.hasPrizePool && rules.rows.length > 0 ? (
          <div style={{ overflowX: 'auto', padding: '4px 12px 10px' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>
                    {isLeagueMode
                      ? t('standings.prize_col_position', 'Thứ Hạng')
                      : t('standings.prize_col_stage', 'Vòng Đấu / Thành Tích')}
                  </th>
                  <th className="th-right">
                    {t('standings.prize_col_amount', 'Tiền Thưởng')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rules.rows.map((row) => {
                  const accent = getPrizeRowAccent(row.key);
                  const isTop = row.key === 'RANK_1' || row.key === 'CHAMPION';
                  return (
                    <tr key={row.key}>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '999px',
                              backgroundColor: accent.dot,
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              fontWeight: isTop ? 800 : 700,
                              fontSize: '0.88rem',
                              color: isTop ? 'var(--game-ink)' : 'var(--game-text)',
                            }}
                          >
                            {getPrizeRowLabel(row)}
                          </span>
                        </div>
                      </td>
                      <td
                        className="td-right"
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          fontWeight: 800,
                          fontSize: isTop ? '0.94rem' : '0.88rem',
                          color: accent.amountColor,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatFinanceCash(row.amount, language)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '16px',
              color: 'var(--game-muted)',
              fontSize: '0.86rem',
              lineHeight: 1.5,
            }}
          >
            <Info size={16} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--game-accent)' }} />
            <span>{noPrizeText}</span>
          </div>
        )}

        {rules && rules.matchBonuses.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              padding: '11px 16px',
              backgroundColor: 'var(--game-input)',
              borderTop: '1px solid var(--game-line)',
            }}
          >
            {rules.matchBonuses.map((bonus) => {
              const label =
                bonus.key === 'MATCH_WIN'
                  ? t('standings.prize_match_win', 'Thưởng thắng trận')
                  : bonus.key === 'MATCH_DRAW'
                  ? t('standings.prize_match_draw', 'Thưởng hòa trận')
                  : t('standings.prize_home_ticket', 'Doanh thu vé sân nhà');

              const valueText =
                bonus.amount <= 0
                  ? t('standings.prize_not_applicable', 'Không áp dụng')
                  : bonus.unit === 'CASH_PER_SPECTATOR'
                  ? t('standings.prize_per_spectator', {
                      amount: formatFinanceCash(bonus.amount, language),
                    })
                  : formatFinanceCash(bonus.amount, language);

              const isActive = bonus.amount > 0;
              return (
                <span
                  key={bonus.key}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.76rem',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--game-raised)',
                    border: '1px solid var(--game-line)',
                    color: 'var(--game-muted)',
                  }}
                >
                  {bonus.key === 'HOME_TICKET' && <Ticket size={13} color="var(--game-accent)" />}
                  <span>{label}:</span>
                  <strong
                    style={{
                      color: isActive ? 'var(--game-ink)' : 'var(--game-dim)',
                      fontWeight: 700,
                    }}
                  >
                    {valueText}
                  </strong>
                </span>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderChampionsCard = () => (
    <div
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        borderRadius: '16px',
        border: '1px solid var(--game-line)',
      }}
    >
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

      {seasons.length === 0 ? (
        <div className="text-center" style={{ padding: '2.75rem 1.5rem' }}>
          <Trophy size={38} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
          <p style={{ color: 'var(--game-ink)', fontWeight: 700, fontSize: '0.95rem', margin: '0 0 6px' }}>
            {t('standings.history_empty', 'Chưa có nhà vô địch nào được ghi nhận trong lịch sử giải đấu này.')}
          </p>
          <p style={{ color: 'var(--game-muted)', fontSize: '0.84rem', margin: 0 }}>
            {t('standings.history_empty_sub', 'Danh sách các nhà vô địch sẽ tự động cập nhật sau khi mùa giải hiện tại khép lại.')}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', padding: '4px 12px 10px' }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>
                  {t('standings.history_col_season', 'Mùa Giải')}
                </th>
                <th>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--game-gold)' }}>
                    <Trophy size={13} />
                    <span>{t('standings.history_col_champion', 'Nhà Vô Địch')}</span>
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {seasons.map((row, idx) => (
                <tr key={`${row.seasonId}-${row.groupName || 'main'}-${idx}`}>
                  <td>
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
                  <td>{renderClubCell(row.champion)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '1.25rem',
        alignItems: 'start',
      }}
    >
      {renderPrizeRulesCard(prizeRules)}
      {renderChampionsCard()}
    </div>
  );
};
