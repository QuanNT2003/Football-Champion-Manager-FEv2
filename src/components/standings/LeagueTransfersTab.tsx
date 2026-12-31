import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight } from 'lucide-react';
import {
  competitionsApi,
  CompetitionTransferClubBrief,
  CompetitionTransfersResponse,
} from '../../services/competitions.service';
import { useTranslation } from '../../i18n';
import { formatFinanceCash } from '../../utils/financeMoney';
import { PositionBadge } from '../common/PositionBadge';

interface LeagueTransfersTabProps {
  competitionId: string;
  countryId?: string;
  groupId?: string;
  currentClubId?: string;
}

export const LeagueTransfersTab: React.FC<LeagueTransfersTabProps> = ({
  competitionId,
  countryId,
  groupId,
  currentClubId,
}) => {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const [data, setData] = useState<CompetitionTransfersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'PAID' | 'LOAN' | 'FREE'>('ALL');
  const [sortBy, setSortBy] = useState<'LATEST' | 'FEE'>('LATEST');
  const reqRef = useRef(0);

  useEffect(() => {
    if (!competitionId) return;
    const reqId = ++reqRef.current;
    setLoading(true);
    competitionsApi
      .getTransfers(competitionId, countryId, groupId)
      .then((res) => {
        if (reqId === reqRef.current) setData(res);
      })
      .catch((err) => {
        if (reqId === reqRef.current) {
          console.error('Failed to load league transfers:', err);
          setData(null);
        }
      })
      .finally(() => {
        if (reqId === reqRef.current) setLoading(false);
      });
  }, [competitionId, countryId, groupId]);

  const filteredItems = useMemo(() => {
    const raw = data?.items || [];
    const filtered = raw.filter((item) => {
      if (typeFilter === 'LOAN') return item.isLoan;
      if (typeFilter === 'FREE') return item.isFree || (!item.isLoan && item.transferFee <= 0);
      if (typeFilter === 'PAID') return !item.isLoan && item.transferFee > 0;
      return true;
    });
    if (sortBy === 'FEE') {
      return [...filtered].sort((a, b) => b.transferFee - a.transferFee || b.seasonDay - a.seasonDay);
    }
    return filtered;
  }, [data, typeFilter, sortBy]);

  const renderClub = (club: CompetitionTransferClubBrief | null, emptyLabel: string) => {
    if (!club) {
      return <span style={{ color: 'var(--game-dim)', fontSize: '0.82rem', fontWeight: 600 }}>{emptyLabel}</span>;
    }
    const isMine = Boolean(currentClubId && club.id === currentClubId);
    return (
      <span
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/clubs/${club.id}`);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          cursor: 'pointer',
          fontWeight: isMine ? 800 : 700,
          color: isMine ? 'var(--game-accent)' : 'var(--game-ink)',
          fontSize: '0.84rem',
        }}
      >
        {club.logo_url ? (
          <img
            src={club.logo_url}
            alt=""
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            style={{ width: '20px', height: '20px', objectFit: 'contain', flexShrink: 0 }}
          />
        ) : (
          <span style={{ fontSize: '0.8rem' }}>⚽</span>
        )}
        <span>{isMine ? `⭐ ${club.name}` : club.name}</span>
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
      {/* Header + Filter Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '13px 16px',
          backgroundColor: 'var(--game-input)',
          borderBottom: '1px solid var(--game-line)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <ArrowLeftRight size={17} color="var(--game-accent)" />
          <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: 'var(--game-ink)' }}>
            {t('standings.transfers_title', { season: data?.seasonNumber ?? 1 })}
          </h3>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              padding: '2px 9px',
              borderRadius: '999px',
              backgroundColor: 'var(--game-raised)',
              color: 'var(--game-muted)',
              border: '1px solid var(--game-line)',
            }}
          >
            {data?.count ?? 0}
          </span>
          {(data?.totalFee ?? 0) > 0 && (
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 800,
                padding: '2px 9px',
                borderRadius: '999px',
                backgroundColor: 'var(--game-gold-soft)',
                color: 'var(--game-gold)',
                border: '1px solid var(--game-gold)',
              }}
            >
              {formatFinanceCash(data?.totalFee ?? 0, language)}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {(['ALL', 'PAID', 'LOAN', 'FREE'] as const).map((key) => {
            const active = typeFilter === key;
            const label =
              key === 'ALL'
                ? t('standings.transfers_filter_all', 'Tất cả')
                : key === 'PAID'
                ? t('standings.transfers_filter_paid', 'Mua đứt')
                : key === 'LOAN'
                ? t('standings.transfers_filter_loan', 'Cho mượn')
                : t('standings.transfers_filter_free', 'Tự do');
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '7px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  border: active ? '1px solid var(--game-green-line)' : '1px solid var(--game-line)',
                  backgroundColor: active ? 'var(--game-green-strong)' : 'var(--game-surface)',
                  color: active ? 'var(--game-on-color)' : 'var(--game-muted)',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'LATEST' ? 'FEE' : 'LATEST'))}
            style={{
              padding: '4px 10px',
              borderRadius: '7px',
              fontSize: '0.76rem',
              fontWeight: 700,
              border: '1px solid var(--game-line-strong)',
              backgroundColor: 'var(--game-raised)',
              color: 'var(--game-ink)',
              cursor: 'pointer',
            }}
          >
            {sortBy === 'LATEST'
              ? t('standings.transfers_sort_latest', 'Mới nhất')
              : t('standings.transfers_sort_fee', 'Phí cao nhất')}
          </button>
        </div>
      </div>

      {/* Table or Empty */}
      {filteredItems.length === 0 ? (
        <div className="text-center" style={{ padding: '2.75rem 1.5rem' }}>
          <ArrowLeftRight size={36} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
          <p style={{ color: 'var(--game-muted)', fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>
            {t('standings.transfers_empty', 'Chưa có bản hợp đồng chuyển nhượng nào của các CLB trong giải ở mùa này.')}
          </p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', padding: '4px 12px 12px' }}>
          <table className="table">
            <thead>
              <tr>
                <th className="th-center" style={{ width: '80px' }}>
                  {t('standings.transfers_col_day', 'Ngày')}
                </th>
                <th>{t('standings.transfers_col_player', 'Cầu Thủ')}</th>
                <th>{t('standings.transfers_col_move', 'CLB Đi → CLB Đến')}</th>
                <th className="th-center" style={{ width: '110px' }}>
                  {t('standings.transfers_col_type', 'Loại')}
                </th>
                <th className="th-right" style={{ width: '135px' }}>
                  {t('standings.transfers_col_fee', 'Phí')}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const typeStyle = item.isLoan
                  ? { bg: 'var(--game-gold-soft)', color: 'var(--game-gold)', label: t('standings.transfers_filter_loan', 'Cho mượn') }
                  : item.transferFee > 0
                  ? { bg: 'var(--game-info-soft)', color: 'var(--game-info)', label: t('standings.transfers_filter_paid', 'Mua đứt') }
                  : { bg: 'var(--game-accent-soft)', color: 'var(--game-accent)', label: t('standings.transfers_filter_free', 'Tự do') };

                return (
                  <tr key={item.id}>
                    <td className="td-center" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--game-muted)', whiteSpace: 'nowrap' }}>
                      {t('standings.fixtures_day', { day: item.seasonDay })}
                    </td>
                    <td>
                      {item.player ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {item.player.position && <PositionBadge position={item.player.position} />}
                          <span style={{ fontWeight: 800, color: 'var(--game-ink)', fontSize: '0.88rem' }}>
                            {item.player.name}
                          </span>
                          <span
                            style={{
                              fontSize: '0.73rem',
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--game-raised)',
                              color: 'var(--game-muted)',
                            }}
                          >
                            OVR {item.player.ovr} · {item.player.age}y
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--game-dim)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {renderClub(item.fromClub, t('standings.transfers_free_agent', 'Cầu thủ tự do'))}
                        <ArrowRight size={13} color="var(--game-dim)" />
                        {renderClub(item.toClub, t('standings.transfers_free_agent', 'Cầu thủ tự do'))}
                      </div>
                    </td>
                    <td className="td-center">
                      <span
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          backgroundColor: typeStyle.bg,
                          color: typeStyle.color,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {typeStyle.label}
                      </span>
                    </td>
                    <td
                      className="td-right"
                      style={{
                        fontVariantNumeric: 'tabular-nums',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        color: item.transferFee > 0 ? 'var(--game-gold)' : 'var(--game-muted)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.transferFee > 0
                        ? formatFinanceCash(item.transferFee, language)
                        : t('standings.transfers_free_fee', 'Miễn phí')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
