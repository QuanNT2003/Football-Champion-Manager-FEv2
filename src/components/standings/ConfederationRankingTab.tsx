import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Trophy } from 'lucide-react';
import {
  ConfederationCountryRankingItem,
  ConfederationSummary,
} from '../../services/competitions.service';
import { useTranslation } from '../../i18n';

interface ConfederationRankingTabProps {
  confederation: ConfederationSummary | null;
  rankings: ConfederationCountryRankingItem[];
  loading?: boolean;
  userClubCountryId?: string;
}

export const ConfederationRankingTab: React.FC<ConfederationRankingTabProps> = ({
  confederation,
  rankings,
  loading = false,
  userClubCountryId,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (loading && rankings.length === 0) {
    return (
      <div className="card text-center" style={{ padding: '3rem' }}>
        <p style={{ color: 'var(--game-muted)', fontWeight: 600, margin: 0 }}>
          {t('standings.loading_comp', 'Đang tải dữ liệu giải đấu...')}
        </p>
      </div>
    );
  }

  if (rankings.length === 0) {
    return (
      <div className="card text-center" style={{ padding: '3rem 1.5rem', borderRadius: '16px' }}>
        <Globe size={40} color="var(--game-dim)" style={{ marginBottom: '10px', display: 'inline-block' }} />
        <p style={{ color: 'var(--game-ink)', fontWeight: 700, margin: 0 }}>
          {t('standings.confed_ranking_empty', 'Chưa có dữ liệu bảng xếp hạng hệ số quốc gia cho châu lục này.')}
        </p>
      </div>
    );
  }

  const totalC1 = rankings.reduce((acc, r) => acc + r.slots.c1, 0);
  const totalC2 = rankings.reduce((acc, r) => acc + r.slots.c2, 0);
  const totalC3 = rankings.reduce((acc, r) => acc + r.slots.c3, 0);

  const renderSlotBadge = (count: number, tone: 'c1' | 'c2' | 'c3') => {
    if (count <= 0) {
      return <span style={{ color: 'var(--game-dim)', fontSize: '0.84rem' }}>—</span>;
    }
    const palette =
      tone === 'c1'
        ? { bg: 'var(--game-gold-soft)', border: 'var(--game-gold)', color: 'var(--game-gold)' }
        : tone === 'c2'
        ? { bg: 'var(--game-info-soft)', border: 'var(--game-info-line)', color: 'var(--game-info)' }
        : { bg: 'var(--game-accent-soft)', border: 'var(--game-green-line)', color: 'var(--game-accent)' };

    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '28px',
          height: '24px',
          padding: '0 8px',
          borderRadius: '999px',
          fontWeight: 800,
          fontSize: '0.8rem',
          fontVariantNumeric: 'tabular-nums',
          backgroundColor: palette.bg,
          border: `1px solid ${palette.border}`,
          color: palette.color,
        }}
      >
        {count}
      </span>
    );
  };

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
      {/* Header */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Globe size={18} color="var(--game-accent)" />
          <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--game-ink)' }}>
            {t('standings.confed_ranking_title', {
              confed: confederation?.code || '',
            })}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.75rem', fontWeight: 700 }}>
          <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: 'var(--game-gold-soft)', color: 'var(--game-gold)', border: '1px solid var(--game-gold)' }}>
            C1: {totalC1}
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: 'var(--game-info-soft)', color: 'var(--game-info)', border: '1px solid var(--game-info-line)' }}>
            C2: {totalC2}
          </span>
          <span style={{ padding: '3px 9px', borderRadius: '999px', backgroundColor: 'var(--game-accent-soft)', color: 'var(--game-accent)', border: '1px solid var(--game-green-line)' }}>
            C3: {totalC3}
          </span>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto', padding: '4px 12px 12px' }}>
        <table className="table">
          <thead>
            <tr>
              <th className="th-center" style={{ width: '64px' }}>
                #
              </th>
              <th>{t('standings.confed_col_country', 'Quốc Gia')}</th>
              <th className="th-right" style={{ width: '130px' }}>
                {t('standings.confed_col_points', 'Điểm Hệ Số')}
              </th>
              <th className="th-center" style={{ width: '88px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--game-gold)' }}>
                  <Trophy size={12} />
                  <span>C1</span>
                </span>
              </th>
              <th className="th-center" style={{ width: '88px' }}>
                <span style={{ color: 'var(--game-info)' }}>C2</span>
              </th>
              <th className="th-center" style={{ width: '88px' }}>
                <span style={{ color: 'var(--game-accent)' }}>C3</span>
              </th>
              <th className="th-center" style={{ width: '96px' }}>
                {t('standings.confed_col_total_slots', 'Tổng Suất')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rankings.map((row) => {
              const isMyCountry = Boolean(userClubCountryId && row.country.id === userClubCountryId);
              const isTop4 = row.confedRank <= 4;
              return (
                <tr
                  key={row.country.id}
                  onClick={() => navigate(`/standings?countryId=${row.country.id}`)}
                  style={{ cursor: 'pointer' }}
                  title={t('standings.confed_view_country_league', 'Nhấp để xem giải VĐQG quốc gia này')}
                >
                  <td className="td-center">
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '28px',
                        height: '24px',
                        borderRadius: '6px',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        fontVariantNumeric: 'tabular-nums',
                        backgroundColor: isTop4 ? 'var(--game-gold-soft)' : 'var(--game-raised)',
                        color: isTop4 ? 'var(--game-gold)' : 'var(--game-muted)',
                      }}
                    >
                      {row.confedRank}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                      {row.country.flag_url ? (
                        <img
                          src={row.country.flag_url}
                          alt={row.country.code}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          style={{
                            width: '24px',
                            height: '16px',
                            objectFit: 'cover',
                            borderRadius: '3px',
                            border: '1px solid var(--game-line)',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <span style={{ fontSize: '0.9rem' }}>🏳️</span>
                      )}
                      <span
                        style={{
                          fontWeight: isMyCountry ? 800 : 700,
                          color: isMyCountry ? 'var(--game-accent)' : 'var(--game-ink)',
                          fontSize: '0.9rem',
                        }}
                      >
                        {isMyCountry && '⭐ '}
                        {row.country.name}
                      </span>
                      <span style={{ fontSize: '0.73rem', color: 'var(--game-dim)', fontWeight: 700 }}>
                        {row.country.code}
                      </span>
                    </div>
                  </td>
                  <td
                    className="td-right"
                    style={{
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      color: 'var(--game-ink)',
                    }}
                  >
                    {row.points.toFixed(2)}
                  </td>
                  <td className="td-center">{renderSlotBadge(row.slots.c1, 'c1')}</td>
                  <td className="td-center">{renderSlotBadge(row.slots.c2, 'c2')}</td>
                  <td className="td-center">{renderSlotBadge(row.slots.c3, 'c3')}</td>
                  <td
                    className="td-center"
                    style={{
                      fontVariantNumeric: 'tabular-nums',
                      fontWeight: 800,
                      fontSize: '0.88rem',
                      color: 'var(--game-text)',
                    }}
                  >
                    {row.slots.total}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
