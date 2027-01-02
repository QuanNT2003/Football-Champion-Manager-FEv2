import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  competitionsApi,
  CompetitionTransferClubBrief,
  CompetitionTransferItem,
  CompetitionTransfersResponse,
} from '../../services/competitions.service';
import { useTranslation } from '../../i18n';
import { formatFinanceCash } from '../../utils/financeMoney';
import { PositionBadge } from '../common/PositionBadge';
import { PlayerAvatar } from '../common/PlayerAvatar';
import { PlayerDetailModal } from '../player/PlayerDetailModal';
import { Player } from '../../types';
import { getFacepackUrl } from '../../utils/image';

function toPlayerModalItem(item: CompetitionTransferItem): Player | null {
  if (!item.player) return null;
  const parts = item.player.name.trim().split(/\s+/);
  const firstName = parts[0] || item.player.name;
  const lastName = parts.slice(1).join(' ');
  const targetClub = item.toClub || item.fromClub;
  return {
    id: item.player.id,
    first_name: firstName,
    last_name: lastName,
    name: item.player.name,
    age: item.player.age,
    ovr: item.player.ovr,
    position: item.player.position || undefined,
    photo_url: item.player.photo_url || undefined,
    current_club_id: targetClub?.id || null,
    club_id: targetClub?.id || null,
    club_name: targetClub?.name || undefined,
  } as Player;
}

const PAGE_SIZE = 20;

interface LeagueTransfersTabProps {
  competitionId: string;
  countryId?: string;
  groupId?: string;
  currentClubId?: string;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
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
  const [page, setPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const reqRef = useRef(0);
  const contextKey = `${competitionId}|${countryId ?? ''}|${groupId ?? ''}`;
  const prevContextRef = useRef(contextKey);

  useEffect(() => {
    if (!competitionId) return;
    if (prevContextRef.current !== contextKey) {
      prevContextRef.current = contextKey;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    const reqId = ++reqRef.current;
    setLoading(true);
    competitionsApi
      .getTransfers(competitionId, countryId, groupId, {
        page,
        limit: PAGE_SIZE,
        type: typeFilter,
        sort: sortBy,
      })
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
  }, [competitionId, countryId, groupId, contextKey, page, typeFilter, sortBy]);

  const items = data?.items ?? [];
  const modalPlayersList = useMemo(
    () => items.map(toPlayerModalItem).filter((p): p is Player => p !== null),
    [items],
  );
  const total = data?.pagination?.total ?? items.length;
  const currentPage = data?.pagination?.page ?? page;
  const totalPages = data?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageNumbers = useMemo(() => buildPageNumbers(currentPage, totalPages), [currentPage, totalPages]);
  const fromIdx = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const toIdx = Math.min(total, currentPage * PAGE_SIZE);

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
        {getFacepackUrl(club.logo_url) ? (
          <img
            src={getFacepackUrl(club.logo_url)}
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
                onClick={() => {
                  setTypeFilter(key);
                  setPage(1);
                }}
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
            onClick={() => {
              setSortBy((prev) => (prev === 'LATEST' ? 'FEE' : 'LATEST'));
              setPage(1);
            }}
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
      {items.length === 0 ? (
        <div className="text-center" style={{ padding: '2.75rem 1.5rem' }}>
          <ArrowLeftRight size={36} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
          <p style={{ color: 'var(--game-muted)', fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>
            {t('standings.transfers_empty', 'Chưa có bản hợp đồng chuyển nhượng nào của các CLB trong giải ở mùa này.')}
          </p>
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto', padding: '4px 12px 12px', opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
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
                {items.map((item) => {
                  const typeStyle = item.isLoan
                    ? { bg: 'var(--game-gold-soft)', color: 'var(--game-gold)', label: t('standings.transfers_filter_loan', 'Cho mượn') }
                    : item.transferFee > 0
                    ? { bg: 'var(--game-info-soft)', color: 'var(--game-info)', label: t('standings.transfers_filter_paid', 'Mua đứt') }
                    : { bg: 'var(--game-accent-soft)', color: 'var(--game-accent)', label: t('standings.transfers_filter_free', 'Tự do') };

                  const modalPlayer = toPlayerModalItem(item);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        if (modalPlayer) setSelectedPlayer(modalPlayer);
                      }}
                      style={{ cursor: modalPlayer ? 'pointer' : 'default' }}
                    >
                      <td className="td-center" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--game-muted)', whiteSpace: 'nowrap' }}>
                        {t('standings.fixtures_day', { day: item.seasonDay })}
                      </td>
                      <td>
                        {item.player ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <PlayerAvatar
                              name={item.player.name}
                              position={item.player.position || 'MID'}
                              photoUrl={item.player.photo_url || undefined}
                            />
                            {item.player.position && <PositionBadge position={item.player.position} />}
                            <span style={{ fontWeight: 800, color: 'var(--game-ink)', fontSize: '0.88rem' }}>
                              {item.player.name}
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

          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '10px 16px',
                borderTop: '1px solid var(--game-line)',
                backgroundColor: 'var(--game-input)',
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--game-muted)' }}>
                {fromIdx}–{toIdx} / {total}
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    border: '1px solid var(--game-line)',
                    backgroundColor: 'var(--game-surface)',
                    color: currentPage <= 1 ? 'var(--game-dim)' : 'var(--game-ink)',
                    cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  <ChevronLeft size={15} />
                </button>

                {pageNumbers.map((p, idx) =>
                  p === 'ellipsis' ? (
                    <span key={`e-${idx}`} style={{ padding: '0 6px', fontSize: '0.78rem', color: 'var(--game-dim)' }}>
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      disabled={loading}
                      onClick={() => setPage(p)}
                      style={{
                        minWidth: '30px',
                        height: '30px',
                        padding: '0 8px',
                        borderRadius: '7px',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        border: p === currentPage ? '1px solid var(--game-green-line)' : '1px solid var(--game-line)',
                        backgroundColor: p === currentPage ? 'var(--game-green-strong)' : 'var(--game-surface)',
                        color: p === currentPage ? 'var(--game-on-color)' : 'var(--game-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {p}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '30px',
                    height: '30px',
                    borderRadius: '7px',
                    border: '1px solid var(--game-line)',
                    backgroundColor: 'var(--game-surface)',
                    color: currentPage >= totalPages ? 'var(--game-dim)' : 'var(--game-ink)',
                    cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedPlayer && (
        <PlayerDetailModal
          player={selectedPlayer}
          playersList={modalPlayersList}
          currentClubId={currentClubId}
          onClose={() => setSelectedPlayer(null)}
          onSelectPlayer={(p) => setSelectedPlayer(p)}
        />
      )}
    </div>
  );
};
