import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, UserCog } from 'lucide-react';
import {
  competitionsApi,
  CompetitionManagerEvent,
  CompetitionManagersResponse,
} from '../../services/competitions.service';
import { StaffMarketItem } from '../../services/transfers.service';
import { useTranslation } from '../../i18n';
import { formatFinanceCash } from '../../utils/financeMoney';
import { StaffAvatar } from '../common/StaffAvatar';
import { StaffDetailModal } from '../staff/StaffDetailModal';
import { getFacepackUrl } from '../../utils/image';

function toStaffModalItem(ev: CompetitionManagerEvent): StaffMarketItem | null {
  if (!ev.staff) return null;
  return {
    id: ev.staff.id,
    name: ev.staff.name,
    age: ev.staff.age,
    staffType: 'COACH',
    staff_type: 'COACH',
    role: 'HEAD_COACH',
    reputation: ev.staff.reputation ?? 1000,
    coachingLicense: ev.staff.coachingLicense || 'A',
    coaching_license: ev.staff.coachingLicense || 'A',
    tacticalStyle: ev.staff.tacticalStyle || 'BALANCED',
    tactical_style: ev.staff.tacticalStyle || 'BALANCED',
    photoUrl: ev.staff.photo_url || undefined,
    photo_url: ev.staff.photo_url || null,
    nationality: ev.staff.country?.name || '',
    country: ev.staff.country || null,
    wage: Number(ev.salary) || 0,
    club_id: ev.club?.id || null,
    club_name: ev.club?.name || null,
  } as unknown as StaffMarketItem;
}

const PAGE_SIZE = 20;

interface LeagueManagersTabProps {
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

const ClubBadge: React.FC<{ logoUrl?: string | null }> = ({ logoUrl }) => {
  const [broken, setBroken] = useState(false);
  const resolvedLogoUrl = getFacepackUrl(logoUrl);
  useEffect(() => setBroken(false), [resolvedLogoUrl]);

  if (resolvedLogoUrl && !broken) {
    return (
      <img
        src={resolvedLogoUrl}
        alt=""
        onError={() => setBroken(true)}
        style={{ width: '22px', height: '22px', objectFit: 'contain', flexShrink: 0 }}
      />
    );
  }
  return (
    <span
      style={{
        width: '22px',
        height: '22px',
        borderRadius: '6px',
        backgroundColor: 'var(--game-raised)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.75rem',
        flexShrink: 0,
      }}
    >
      ⚽
    </span>
  );
};

export const LeagueManagersTab: React.FC<LeagueManagersTabProps> = ({
  competitionId,
  countryId,
  groupId,
  currentClubId,
}) => {
  const { t, language } = useTranslation();
  const navigate = useNavigate();

  const [data, setData] = useState<CompetitionManagersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventFilter, setEventFilter] = useState<'ALL' | 'APPOINTED' | 'SACKED' | 'DEPARTED'>('ALL');
  const [page, setPage] = useState(1);
  const [selectedStaff, setSelectedStaff] = useState<StaffMarketItem | null>(null);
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
      .getManagers(competitionId, countryId, groupId, {
        page,
        limit: PAGE_SIZE,
        eventType: eventFilter,
      })
      .then((res) => {
        if (reqId === reqRef.current) setData(res);
      })
      .catch((err) => {
        if (reqId === reqRef.current) {
          console.error('Failed to load league manager movements:', err);
          setData(null);
        }
      })
      .finally(() => {
        if (reqId === reqRef.current) setLoading(false);
      });
  }, [competitionId, countryId, groupId, contextKey, page, eventFilter]);

  const events = data?.events ?? [];
  const modalStaffList = useMemo(
    () => events.map(toStaffModalItem).filter((s): s is StaffMarketItem => s !== null),
    [events],
  );
  const total = data?.pagination?.total ?? events.length;
  const currentPage = data?.pagination?.page ?? page;
  const totalPages = data?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageNumbers = useMemo(() => buildPageNumbers(currentPage, totalPages), [currentPage, totalPages]);
  const fromIdx = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const toIdx = Math.min(total, currentPage * PAGE_SIZE);

  if (loading && !data) {
    return (
      <div className="card text-center" style={{ padding: '3rem' }}>
        <p style={{ color: 'var(--game-muted)', fontWeight: 600, margin: 0 }}>
          {t('standings.loading_comp')}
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
      {/* Header + Summary + Filters */}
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
          <UserCog size={17} color="var(--game-accent)" />
          <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: 'var(--game-ink)' }}>
            {t('standings.managers_title', { season: data?.seasonNumber ?? 1 })}
          </h3>
          {data && (
            <>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', backgroundColor: 'var(--game-accent-soft)', color: 'var(--game-accent)' }}>
                {t('standings.managers_appointed')}: {data.summary.appointed}
              </span>
              <span style={{ fontSize: '0.73rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', backgroundColor: 'var(--game-danger-soft)', color: 'var(--game-danger)' }}>
                {t('standings.managers_sacked')}: {data.summary.sacked}
              </span>
              {data.summary.departed > 0 && (
                <span style={{ fontSize: '0.73rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', backgroundColor: 'var(--game-raised)', color: 'var(--game-muted)' }}>
                  {t('standings.managers_departed')}: {data.summary.departed}
                </span>
              )}
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {(['ALL', 'APPOINTED', 'SACKED', 'DEPARTED'] as const).map((key) => {
            const active = eventFilter === key;
            const label =
              key === 'ALL'
                ? t('standings.transfers_filter_all')
                : key === 'APPOINTED'
                ? t('standings.managers_appointed')
                : key === 'SACKED'
                ? t('standings.managers_sacked')
                : t('standings.managers_departed');
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setEventFilter(key);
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
        </div>
      </div>

      {/* Table or Empty */}
      {events.length === 0 ? (
        <div className="text-center" style={{ padding: '2.75rem 1.5rem' }}>
          <UserCog size={36} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
          <p style={{ color: 'var(--game-muted)', fontWeight: 600, fontSize: '0.9rem', margin: 0 }}>
            {t('standings.managers_empty')}
          </p>
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto', padding: '4px 12px 12px', opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
            <table className="table">
              <thead>
                <tr>
                  <th className="th-center" style={{ width: '80px' }}>
                    {t('standings.transfers_col_day')}
                  </th>
                  <th>{t('standings.managers_col_coach')}</th>
                  <th>{t('standings.managers_col_club')}</th>
                  <th className="th-center" style={{ width: '125px' }}>
                    {t('standings.managers_col_event')}
                  </th>
                  <th className="th-right" style={{ width: '165px' }}>
                    {t('standings.managers_col_terms')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const isMineClub = Boolean(currentClubId && ev.club?.id === currentClubId);
                  const badge =
                    ev.eventType === 'APPOINTED'
                      ? { bg: 'var(--game-accent-soft)', color: 'var(--game-accent)', label: t('standings.managers_appointed') }
                      : ev.eventType === 'SACKED'
                      ? { bg: 'var(--game-danger-soft)', color: 'var(--game-danger)', label: t('standings.managers_sacked') }
                      : { bg: 'var(--game-raised)', color: 'var(--game-muted)', label: t('standings.managers_departed') };

                  const modalStaff = toStaffModalItem(ev);

                  return (
                    <tr
                      key={ev.id}
                      onClick={() => {
                        if (modalStaff) setSelectedStaff(modalStaff);
                      }}
                      style={{ cursor: modalStaff ? 'pointer' : 'default' }}
                    >
                      <td className="td-center" style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--game-muted)', whiteSpace: 'nowrap' }}>
                        {t('standings.fixtures_day', { day: ev.seasonDay })}
                      </td>
                      <td>
                        {ev.staff ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                            <StaffAvatar
                              name={ev.staff.name}
                              role="HEAD_COACH"
                              photoUrl={ev.staff.photo_url || undefined}
                              size={32}
                            />
                            <span style={{ fontWeight: 800, color: 'var(--game-ink)', fontSize: '0.88rem' }}>
                              {ev.staff.name}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--game-dim)' }}>—</span>
                        )}
                      </td>
                      <td>
                        {ev.club ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/clubs/${ev.club!.id}`);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '7px',
                                cursor: 'pointer',
                                fontWeight: isMineClub ? 800 : 700,
                                color: isMineClub ? 'var(--game-accent)' : 'var(--game-ink)',
                                fontSize: '0.86rem',
                              }}
                            >
                              <ClubBadge logoUrl={ev.club.logo_url} />
                              <span>{isMineClub ? `⭐ ${ev.club.name}` : ev.club.name}</span>
                            </span>
                            {ev.fromClub && (
                              <span style={{ fontSize: '0.73rem', color: 'var(--game-muted)', paddingLeft: '29px' }}>
                                {t('standings.managers_poached_from', { club: ev.fromClub.name })}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--game-dim)' }}>—</span>
                        )}
                      </td>
                      <td className="td-center">
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: '999px',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="td-right" style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--game-ink)' }}>
                            {ev.salary > 0 ? formatFinanceCash(ev.salary, language) : '—'}
                          </span>
                          {ev.compensationFee > 0 && (
                            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--game-gold)' }}>
                              {t('standings.managers_comp_fee', {
                                amount: formatFinanceCash(ev.compensationFee, language),
                              })}
                            </span>
                          )}
                        </div>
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

      {selectedStaff && (
        <StaffDetailModal
          staff={selectedStaff}
          staffList={modalStaffList}
          currentClubId={currentClubId}
          onClose={() => setSelectedStaff(null)}
          onSelectStaff={(s) => setSelectedStaff(s)}
        />
      )}
    </div>
  );
};
