import React from 'react';
import {
  Building2,
} from 'lucide-react';
import { Club, ClubStadiumResponse } from '../../types';
import { useTranslation } from '../../i18n';
import { formatCurrency } from '../../utils/formatters';
import { normalizeFacilityCode } from '../../utils/facilities';

const facilityTranslationKeys: Record<string, string> = {
  TRAINING_GROUND: 'training',
  YOUTH_ACADEMY: 'youth',
  MEDICAL_CENTRE: 'medical',
  DATA_ANALYTICS: 'analytics',
  COMMERCIAL_OFFICE: 'commercial',
  STADIUM: 'stadium',
};

interface Props {
  club: Club;
  stadiumInfo: ClubStadiumResponse | null;
}

export const ClubStadiumTab: React.FC<Props> = ({
  club,
  stadiumInfo,
}) => {
  const { t } = useTranslation();
  const rawStadiumName = stadiumInfo?.name || club.stadium?.name;
  const stadiumName = rawStadiumName && rawStadiumName !== 'Sân Vận Động Trung Tâm'
    ? rawStadiumName
    : t('onboarding.default_stadium');
  const rawPitchType = stadiumInfo?.pitch_type || '';
  const pitchType = /hybrid|lai ghép/i.test(rawPitchType)
    ? t('club_detail.hybrid_pitch')
    : rawPitchType || t('club_detail.hybrid_pitch');
  const localizeStandName = (name: string) => {
    const value = name.toLowerCase();
    if (value.includes('main stand')) return t('club_detail.stand_main');
    if (value.includes('opposite stand')) return t('club_detail.stand_opposite');
    if (value.includes('north goal end')) return t('club_detail.stand_north_goal_end');
    if (value.includes('south goal end')) return t('club_detail.stand_south_goal_end');
    return name;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Stadium Banner */}
      <div
        className="glass-panel"
        style={{
          padding: '24px',
          borderRadius: '16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
          alignItems: 'center',
        }}
      >
        <div>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              color: 'var(--game-accent)',
              background: 'var(--game-accent-soft)',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            {t('club_detail.stadium_info')}
          </span>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 900, margin: '8px 0 4px', color: 'var(--game-ink)' }}>
            {stadiumName}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--game-muted)', margin: 0 }}>
            {club.city || t('common.vietnam')} • {pitchType}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ background: 'var(--game-input)', padding: '12px 18px', borderRadius: '12px', border: '1px solid var(--game-line)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--game-muted)', display: 'block', fontWeight: 700 }}>
              {t('club_detail.capacity')}
            </span>
            <strong style={{ fontSize: '1.3rem', fontFamily: 'var(--font-game)', color: 'var(--game-accent)' }}>
              {(stadiumInfo?.capacity || club.stadium?.capacity || 25000).toLocaleString()} {t('club_detail.seats')}
            </strong>
          </div>

          <div style={{ background: 'var(--game-input)', padding: '12px 18px', borderRadius: '12px', border: '1px solid var(--game-line)' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--game-muted)', display: 'block', fontWeight: 700 }}>
              {t('club_detail.condition_pitch')}
            </span>
            <strong style={{ fontSize: '1.3rem', fontFamily: 'var(--font-game)', color: 'var(--game-info)' }}>
              {stadiumInfo?.condition || 98.5}%
            </strong>
          </div>
        </div>
      </div>

      {/* 4 Khán đài */}
      <div className="glass-panel" style={{ padding: '18px 22px' }}>
        <h4 style={{ margin: '0 0 14px', fontSize: '0.95rem', fontWeight: 800, color: 'var(--game-ink)' }}>
          {t('club_detail.stands_overview')}
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          {(stadiumInfo?.stands || [
            { name: t('club_detail.stand_main'), capacity: 10000, vipSeats: 1500, covered: true },
            { name: t('club_detail.stand_opposite'), capacity: 7500, vipSeats: 200, covered: true },
            { name: t('club_detail.stand_north'), capacity: 3750, vipSeats: 0, covered: false },
            { name: t('club_detail.stand_south'), capacity: 3750, vipSeats: 0, covered: false },
          ]).map((st, i) => (
            <div key={i} style={{ background: 'var(--game-input)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--game-line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.85rem', color: 'var(--game-ink)' }}>{localizeStandName(st.name)}</strong>
                {st.covered && (
                  <span style={{ fontSize: '0.65rem', background: 'var(--game-accent-soft)', color: 'var(--game-accent)', padding: '1px 5px', borderRadius: '3px', fontWeight: 800 }}>
                    {t('club_detail.roof_cover')}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, fontFamily: 'var(--font-game)', margin: '4px 0 2px', color: 'var(--game-ink)' }}>
                {st.capacity.toLocaleString()} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--game-muted)' }}>{t('club_detail.seats')}</span>
              </div>
              {st.vipSeats > 0 ? (
                <span style={{ fontSize: '0.75rem', color: 'var(--game-gold)', fontWeight: 700 }}>
                  ⭐ {st.vipSeats} {t('club_detail.vip_seats', 'ghế VIP')}
                </span>
              ) : (
                <span style={{ fontSize: '0.75rem', color: 'var(--game-dim)' }}>{t('club_detail.general_stand')}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* CƠ SỞ VẬT CHẤT TỪ CSDL (FACILITIES) */}
      <div className="glass-panel" style={{ padding: '20px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--game-ink)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={18} style={{ color: 'var(--game-accent)' }} />
              {t('club_detail.facilities_title')}
            </h4>
            <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--game-muted)' }}>
              {t('club_detail.facilities_sub')}
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, background: 'var(--game-accent-soft)', color: 'var(--game-accent)', padding: '3px 10px', borderRadius: '12px' }}>
            {t('club_detail.facilities_count', '{count} Hạng mục').replace(
              '{count}',
              String(stadiumInfo?.facilities?.length ?? 5),
            )}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {(stadiumInfo?.facilities || []).map((fac) => (
            <div
              key={fac.id}
              style={{
                background: 'var(--game-surface)',
                border: '1px solid var(--game-line)',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: '1.8rem' }}>{fac.icon || '🏛️'}</div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, background: 'var(--game-accent-soft)', color: 'var(--game-accent)', padding: '2px 8px', borderRadius: '6px' }}>
                    {t('club_detail.level_txt')} {fac.level} / {fac.max_level || 10}
                  </span>
                </div>

                <strong style={{ fontSize: '0.95rem', color: 'var(--game-ink)' }}>{facilityTranslationKeys[normalizeFacilityCode(fac.code)]
                  ? t(`facilities.type_${facilityTranslationKeys[normalizeFacilityCode(fac.code)]}`)
                  : fac.name}</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--game-muted)', margin: 0, lineHeight: 1.4 }}>{facilityTranslationKeys[normalizeFacilityCode(fac.code)]
                  ? t(`facilities.card_desc_${facilityTranslationKeys[normalizeFacilityCode(fac.code)]}`)
                  : fac.description}</p>

                {/* Progress bar 10 nấc */}
                <div style={{ display: 'flex', gap: '3px', marginTop: '4px' }}>
                  {Array.from({ length: 10 }).map((_, stepIdx) => (
                    <div
                      key={stepIdx}
                      style={{
                        height: '6px',
                        flex: 1,
                        borderRadius: '2px',
                        background: stepIdx < fac.level ? 'var(--game-green-strong)' : 'var(--game-hover)',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--game-line)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                {fac.next_cost ? (
                  <div>
                    <span style={{ color: 'var(--game-muted)', display: 'block' }}>{t('club_detail.next_upgrade')}</span>
                    <strong style={{ color: 'var(--game-ink)', fontFamily: 'var(--font-game)' }}>{formatCurrency(fac.next_cost)}</strong>
                    <span style={{ color: 'var(--game-dim)', display: 'block' }}>({fac.next_upgrade_days || 7} {t('club_detail.construction_days')})</span>
                  </div>
                ) : (
                  <span style={{ color: 'var(--game-accent)', fontWeight: 800 }}>{t('club_detail.max_level_reached')}</span>
                )}

                <span style={{ background: 'var(--game-accent-soft)', color: 'var(--game-accent)', padding: '2px 8px', borderRadius: '4px', fontWeight: 800, fontSize: '0.72rem' }}>
                  {!fac.status || ['OPERATIONAL', 'ACTIVE'].includes(fac.status.toUpperCase())
                    ? t('facilities.status_operating')
                    : t(`facilities.status_${fac.status.toLowerCase()}`, fac.status)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
