import { useTranslation } from '../../i18n';
import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Trophy } from 'lucide-react';
import { getFacepackUrl } from '../../utils/image';
import {
  StandingItem,
  StandingsQualificationActionType,
  StandingsQualificationMeta,
  StandingsZoneRule,
} from '../../types';

interface LeagueStandingsTableProps {
  currentTableRows: StandingItem[];
  currentClubId?: string;
  currentTier?: number | null;
  compFormatType?: string;
  groupName?: string;
  qualificationRules?: StandingsZoneRule[];
  qualificationMeta?: StandingsQualificationMeta | null;
}

interface ZoneVisualStyle {
  bg: string;
  color: string;
  rowTint: string;
  borderColor: string;
  swatch: string;
}

const ZONE_PRIORITY: Readonly<Record<StandingsQualificationActionType, number>> = {
  QUALIFY_CONTINENTAL_C1: 100,
  QUALIFY_CONTINENTAL_C2: 90,
  QUALIFY_CONTINENTAL_C3: 80,
  PROMOTION: 75,
  QUALIFY_KNOCKOUT: 75,
  PROMOTION_PLAYOFF: 65,
  CHAMPION: 55,
  QUALIFY_SUPER_CUP: 45,
  RELEGATION_PLAYOFF: 35,
  RELEGATION: 25,
};

const ZONE_VISUALS: Readonly<Record<StandingsQualificationActionType, ZoneVisualStyle>> = {
  QUALIFY_CONTINENTAL_C1: {
    bg: 'var(--game-info-soft, rgba(59, 130, 246, 0.18))',
    color: 'var(--game-info, #3b82f6)',
    rowTint: 'rgba(59, 130, 246, 0.06)',
    borderColor: 'var(--game-info, #3b82f6)',
    swatch: 'var(--game-info, #3b82f6)',
  },
  QUALIFY_CONTINENTAL_C2: {
    bg: 'var(--game-violet-soft, rgba(139, 92, 246, 0.18))',
    color: 'var(--game-violet, #8b5cf6)',
    rowTint: 'rgba(139, 92, 246, 0.06)',
    borderColor: 'var(--game-violet, #8b5cf6)',
    swatch: 'var(--game-violet, #8b5cf6)',
  },
  QUALIFY_CONTINENTAL_C3: {
    bg: 'var(--game-gold-soft, rgba(245, 158, 11, 0.18))',
    color: 'var(--game-gold, #d97706)',
    rowTint: 'rgba(245, 158, 11, 0.06)',
    borderColor: 'var(--game-gold, #d97706)',
    swatch: 'var(--game-gold, #d97706)',
  },
  PROMOTION: {
    bg: 'var(--game-accent-soft, rgba(34, 197, 94, 0.18))',
    color: 'var(--game-accent, #16a34a)',
    rowTint: 'rgba(34, 197, 94, 0.06)',
    borderColor: 'var(--game-success, #22c55e)',
    swatch: 'var(--game-success, #22c55e)',
  },
  QUALIFY_KNOCKOUT: {
    bg: 'var(--game-accent-soft, rgba(34, 197, 94, 0.18))',
    color: 'var(--game-accent, #16a34a)',
    rowTint: 'rgba(34, 197, 94, 0.06)',
    borderColor: 'var(--game-success, #22c55e)',
    swatch: 'var(--game-success, #22c55e)',
  },
  PROMOTION_PLAYOFF: {
    bg: 'rgba(6, 182, 212, 0.18)',
    color: '#06b6d4',
    rowTint: 'rgba(6, 182, 212, 0.06)',
    borderColor: '#06b6d4',
    swatch: '#06b6d4',
  },
  CHAMPION: {
    bg: 'var(--game-gold-soft, rgba(234, 179, 8, 0.2))',
    color: 'var(--game-gold, #eab308)',
    rowTint: 'rgba(234, 179, 8, 0.06)',
    borderColor: 'var(--game-gold, #eab308)',
    swatch: 'var(--game-gold, #eab308)',
  },
  QUALIFY_SUPER_CUP: {
    bg: 'var(--game-gold-soft, rgba(234, 179, 8, 0.18))',
    color: 'var(--game-gold, #eab308)',
    rowTint: 'rgba(234, 179, 8, 0.04)',
    borderColor: 'var(--game-gold, #eab308)',
    swatch: 'var(--game-gold, #eab308)',
  },
  RELEGATION_PLAYOFF: {
    bg: 'rgba(249, 115, 22, 0.18)',
    color: '#f97316',
    rowTint: 'rgba(249, 115, 22, 0.06)',
    borderColor: '#f97316',
    swatch: '#f97316',
  },
  RELEGATION: {
    bg: 'var(--game-danger-soft, rgba(239, 68, 68, 0.18))',
    color: 'var(--game-danger, #ef4444)',
    rowTint: 'rgba(239, 68, 68, 0.06)',
    borderColor: 'var(--game-danger, #ef4444)',
    swatch: 'var(--game-danger, #ef4444)',
  },
};

function buildFallbackRules(
  currentTier?: number | null,
  compFormatType?: string,
  rowCount: number = 16,
): StandingsZoneRule[] {
  const n = rowCount > 0 ? rowCount : 16;
  if (compFormatType === 'GROUP_KNOCKOUT') {
    return [{ actionType: 'QUALIFY_KNOCKOUT', minPosition: 1, maxPosition: Math.min(2, n) }];
  }
  if (currentTier === 1) {
    return [
      { actionType: 'CHAMPION', minPosition: 1, maxPosition: 1 },
      { actionType: 'RELEGATION', minPosition: Math.max(2, n - 1), maxPosition: n, targetTier: 2 },
    ];
  }
  if (currentTier === 2 || currentTier === 3 || currentTier === 4) {
    return [
      { actionType: 'PROMOTION', minPosition: 1, maxPosition: 1, targetTier: currentTier - 1 },
      {
        actionType: 'RELEGATION',
        minPosition: Math.max(2, n - 1),
        maxPosition: n,
        targetTier: currentTier < 4 ? currentTier + 1 : 0,
      },
    ];
  }
  return [];
}

function formatPositionRange(minPos: number, maxPos: number): string {
  return minPos === maxPos ? `#${minPos}` : `#${minPos}–${maxPos}`;
}

export const LeagueStandingsTable: React.FC<LeagueStandingsTableProps> = ({
  currentTableRows,
  currentClubId,
  currentTier,
  compFormatType,
  groupName,
  qualificationRules,
  qualificationMeta,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const effectiveRules = useMemo<StandingsZoneRule[]>(() => {
    if (qualificationRules && qualificationRules.length > 0) {
      return qualificationRules;
    }
    return buildFallbackRules(currentTier, compFormatType, currentTableRows.length);
  }, [qualificationRules, currentTier, compFormatType, currentTableRows.length]);

  const getRuleLabel = (rule: StandingsZoneRule): string => {
    switch (rule.actionType) {
      case 'QUALIFY_CONTINENTAL_C1':
        return t('standings.badge_c1', 'Cúp C1 Châu Lục');
      case 'QUALIFY_CONTINENTAL_C2':
        return t('standings.badge_c2', 'Cúp C2 Châu Lục');
      case 'QUALIFY_CONTINENTAL_C3':
        return t('standings.badge_c3', 'Cúp C3 Châu Lục');
      case 'QUALIFY_KNOCKOUT':
        return t('standings.badge_knockout', 'Vào Vòng Knockout (Top 2)');
      case 'PROMOTION': {
        const target = rule.targetTier ?? (currentTier ? currentTier - 1 : null);
        if (target === 1) return t('standings.badge_prom_t1', 'Thăng Hạng Tier 1 (VĐQG)');
        if (target === 2) return t('standings.badge_prom_t2', 'Thăng Hạng Tier 2 (Hạng Nhất)');
        if (target === 3) return t('standings.badge_prom_t3', 'Thăng Hạng Tier 3 (Hạng Nhì)');
        return rule.description || t('standings.promote', 'Thăng Hạng');
      }
      case 'PROMOTION_PLAYOFF':
        return t('standings.badge_prom_playoff', 'Play-off Thăng Hạng');
      case 'RELEGATION_PLAYOFF':
        return t('standings.badge_rel_playoff', 'Play-off Trụ Hạng');
      case 'RELEGATION': {
        const target = rule.targetTier ?? (currentTier ? (currentTier < 4 ? currentTier + 1 : 0) : null);
        if (target === 2) return t('standings.badge_rel_t2', 'Xuống Hạng Nhất (Tier 2)');
        if (target === 3) return t('standings.badge_rel_t3', 'Xuống Hạng Nhì (Tier 3)');
        if (target === 4) return t('standings.badge_rel_t4', 'Xuống Hạng Ba (Tier 4)');
        if (target === 0) return t('standings.badge_rel_nonleague', 'Xuống Hạng Phong Trào');
        return rule.description || t('standings.badge_rel_t2', 'Xuống Hạng');
      }
      case 'CHAMPION':
        return t('standings.badge_champion', 'Vô Địch Giải Đấu');
      default:
        return rule.description || rule.actionType;
    }
  };

  const legendItems = useMemo(() => {
    const pos1HasHigherRule = effectiveRules.some(
      (r) =>
        r.minPosition <= 1 &&
        r.maxPosition >= 1 &&
        r.actionType !== 'CHAMPION' &&
        r.actionType !== 'QUALIFY_SUPER_CUP',
    );
    return effectiveRules
      .filter((r) => {
        if (r.actionType === 'QUALIFY_SUPER_CUP') return false;
        if (r.actionType === 'CHAMPION' && pos1HasHigherRule) return false;
        return true;
      })
      .sort((a, b) => a.minPosition - b.minPosition || ZONE_PRIORITY[b.actionType] - ZONE_PRIORITY[a.actionType]);
  }, [effectiveRules]);

  const hasChampionCrown = useMemo(
    () => effectiveRules.some((r) => r.actionType === 'CHAMPION' && r.minPosition === 1),
    [effectiveRules],
  );

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', borderRadius: '16px', border: '1px solid var(--game-line)' }}>
      {groupName && (
        <div
          style={{
            background: 'linear-gradient(90deg, var(--game-green-deep) 0%, var(--game-green-strong) 100%)',
            color: 'var(--game-on-color)',
            padding: '12px 16px',
            fontWeight: 800,
            fontSize: '1rem',
          }}
        >
          {t('standings.table_title', '{group} - Bảng Xếp Hạng').replace('{group}', groupName || '')}
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--game-input)', borderBottom: '1.5px solid var(--game-line)', color: 'var(--game-text)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
              <th style={{ width: '64px', textAlign: 'center', padding: '12px 8px' }}>{t('standings.col_rank')}</th>
              <th style={{ textAlign: 'left', padding: '12px 14px' }}>{t('standings.col_club')}</th>
              <th style={{ textAlign: 'center', width: '60px' }}>{t('standings.col_played')}</th>
              <th style={{ textAlign: 'center', width: '55px', color: 'var(--game-success)' }}>{t('standings.col_won')}</th>
              <th style={{ textAlign: 'center', width: '55px', color: 'var(--game-muted)' }}>{t('standings.col_drawn')}</th>
              <th style={{ textAlign: 'center', width: '55px', color: 'var(--game-danger)' }}>{t('standings.col_lost')}</th>
              <th style={{ textAlign: 'center', width: '60px' }}>{t('standings.col_gf')}</th>
              <th style={{ textAlign: 'center', width: '60px' }}>{t('standings.col_ga')}</th>
              <th style={{ textAlign: 'center', width: '60px' }}>{t('standings.col_gd')}</th>
              <th style={{ textAlign: 'center', width: '70px', fontWeight: 800, color: 'var(--game-accent)' }}>{t('standings.col_pts', 'ĐIỂM')}</th>
            </tr>
          </thead>
          <tbody>
            {currentTableRows.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--game-muted)' }}>
                  <Trophy size={36} color="var(--game-dim)" style={{ marginBottom: '8px', display: 'inline-block' }} />
                  <p style={{ margin: 0, fontSize: '0.95rem' }}>{t('standings.no_data', 'Chưa có dữ liệu bảng xếp hạng cho giải đấu này.')}</p>
                </td>
              </tr>
            ) : (
              currentTableRows.map((row, idx) => {
                const clubId = row.club?.id || row.club_id;
                const isCurrent = clubId && clubId.toString() === currentClubId?.toString();
                const pos = row.position || idx + 1;
                const wins = row.wins ?? row.won ?? 0;
                const draws = row.draws ?? row.drawn ?? 0;
                const losses = row.losses ?? row.lost ?? 0;
                const gf = row.goals_for ?? 0;
                const ga = row.goals_against ?? 0;
                const gd = row.goal_difference ?? gf - ga;
                const pts = row.points ?? 0;

                const matchingRules = effectiveRules
                  .filter((r) => pos >= r.minPosition && pos <= r.maxPosition)
                  .sort((a, b) => ZONE_PRIORITY[b.actionType] - ZONE_PRIORITY[a.actionType]);
                const primaryRule = matchingRules[0] || null;
                const visual = primaryRule ? ZONE_VISUALS[primaryRule.actionType] : null;
                const isChampionRow = pos === 1 && hasChampionCrown;

                const posBg = visual ? visual.bg : 'var(--game-raised)';
                const posColor = visual ? visual.color : 'var(--game-text)';
                const badgeTooltip = matchingRules.map((r) => getRuleLabel(r)).join(' • ');

                const rowBg = isCurrent
                  ? 'rgba(34, 197, 94, 0.13)'
                  : visual
                  ? visual.rowTint
                  : 'transparent';
                const rowLeftBorder = isCurrent
                  ? '5px solid var(--game-success)'
                  : visual
                  ? `4px solid ${visual.borderColor}`
                  : '4px solid transparent';

                return (
                  <tr
                    key={row.id || idx}
                    onClick={() => clubId && navigate(`/clubs/${clubId}`)}
                    className="hover:bg-game-accent-soft cursor-pointer group"
                    title={
                      badgeTooltip
                        ? `${badgeTooltip} — ${t('standings.view_club_detail', 'Nhấp để xem chi tiết CLB {name}').replace('{name}', row.club?.name || '')}`
                        : t('standings.view_club_detail', 'Nhấp để xem chi tiết CLB {name}').replace('{name}', row.club?.name || '')
                    }
                    style={{
                      borderBottom: '1px solid var(--game-line)',
                      backgroundColor: rowBg,
                      borderLeft: rowLeftBorder,
                      boxShadow: isCurrent ? 'inset 0 0 0 1px rgba(34, 197, 94, 0.25), 0 2px 8px rgba(34, 197, 94, 0.08)' : 'none',
                      fontWeight: isCurrent ? 800 : 400,
                      transition: 'all 0.2s ease',
                      cursor: 'pointer',
                    }}
                  >
                    <td style={{ textAlign: 'center', padding: '10px 8px' }}>
                      <span
                        title={badgeTooltip}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '2px',
                          minWidth: '28px',
                          height: '26px',
                          padding: isChampionRow ? '0 6px' : '0 4px',
                          borderRadius: '6px',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          backgroundColor: posBg,
                          color: posColor,
                          border: visual ? `1px solid ${visual.borderColor}` : '1px solid transparent',
                        }}
                      >
                        {isChampionRow && <Crown size={12} color="var(--game-gold)" />}
                        <span>{pos}</span>
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '6px',
                            background: isCurrent ? 'var(--game-accent-soft)' : 'var(--game-raised)',
                            border: isCurrent ? '1.5px solid var(--game-green-line)' : 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.9rem',
                            flexShrink: 0,
                          }}
                        >
                          {getFacepackUrl(row.club?.logo_url) ? (
                            <img
                              src={getFacepackUrl(row.club?.logo_url)}
                              alt=""
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            />
                          ) : (
                            '⚽'
                          )}
                        </div>
                        <div style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              color: isCurrent ? 'var(--game-accent)' : 'var(--game-ink)',
                              fontWeight: isCurrent ? 800 : 600,
                              fontSize: isCurrent ? '0.93rem' : '0.9rem',
                            }}
                          >
                            {row.club?.name || (row as any).club_name || `CLB #${clubId}`}
                          </span>
                          {isCurrent && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                fontSize: '0.68rem',
                                padding: '2px 8px',
                                borderRadius: '12px',
                                background: 'var(--game-green-strong)',
                                color: 'var(--game-gold)',
                                fontWeight: 800,
                                boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                                letterSpacing: '0.3px',
                              }}
                            >
                              <span>⭐</span>
                              <span>{t('standings.your_club_badge', 'CLB CỦA BẠN')}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center', color: 'var(--game-text)', fontSize: '0.88rem' }}>{row.played || 0}</td>
                    <td style={{ textAlign: 'center', color: 'var(--game-success)', fontSize: '0.88rem' }}>{wins}</td>
                    <td style={{ textAlign: 'center', color: 'var(--game-muted)', fontSize: '0.88rem' }}>{draws}</td>
                    <td style={{ textAlign: 'center', color: 'var(--game-danger)', fontSize: '0.88rem' }}>{losses}</td>
                    <td style={{ textAlign: 'center', color: 'var(--game-muted)', fontSize: '0.88rem' }}>{gf}</td>
                    <td style={{ textAlign: 'center', color: 'var(--game-muted)', fontSize: '0.88rem' }}>{ga}</td>
                    <td
                      style={{
                        textAlign: 'center',
                        color: gd > 0 ? 'var(--game-success)' : gd < 0 ? 'var(--game-danger)' : 'var(--game-muted)',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                      }}
                    >
                      {gd > 0 ? `+${gd}` : gd}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: 'var(--game-accent)', fontSize: '1rem' }}>
                      {pts}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Dynamic Color Legend Footer */}
      {legendItems.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px 18px',
            padding: '12px 16px',
            backgroundColor: 'var(--game-input)',
            borderTop: '1px solid var(--game-line)',
            fontSize: '0.8rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px 16px' }}>
            <span style={{ fontWeight: 800, color: 'var(--game-muted)', textTransform: 'uppercase', fontSize: '0.73rem', letterSpacing: '0.4px' }}>
              {t('standings.legend_title', 'Chú thích thứ hạng')}:
            </span>
            {hasChampionCrown && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  color: 'var(--game-text)',
                  fontWeight: 600,
                }}
              >
                <Crown size={13} color="var(--game-gold)" />
                <span>#1 {t('standings.badge_champion', 'Vô Địch Giải Đấu')}</span>
              </span>
            )}
            {legendItems.map((rule, idx) => {
              const style = ZONE_VISUALS[rule.actionType];
              return (
                <span
                  key={`${rule.actionType}-${rule.minPosition}-${rule.maxPosition}-${idx}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: 'var(--game-text)',
                    fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '3px',
                      backgroundColor: style.swatch,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <strong style={{ color: style.color }}>{formatPositionRange(rule.minPosition, rule.maxPosition)}</strong>
                  <span>{getRuleLabel(rule)}</span>
                </span>
              );
            })}
          </div>

          {qualificationMeta?.countryRank && qualificationMeta?.confedCode && (
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: 'var(--game-raised)',
                color: 'var(--game-muted)',
                border: '1px solid var(--game-line)',
              }}
            >
              {t('standings.legend_coef_badge', {
                confed: qualificationMeta.confedCode,
                rank: qualificationMeta.countryRank,
              })}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
