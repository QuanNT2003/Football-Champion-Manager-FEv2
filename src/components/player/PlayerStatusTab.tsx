import { Activity, Brain, HeartPulse, Shield, Sparkles, Footprints } from 'lucide-react';
import { useTranslation } from '../../i18n';
import type { PlayerDetailData, PlayerHabitCode } from '../../types';
import './PlayerStatusTab.css';

const groups = [
  { key: 'physical', icon: Activity, metrics: ['fitness', 'condition', 'fatigue'] },
  { key: 'performance', icon: Brain, metrics: ['form', 'match_sharpness', 'morale', 'happiness'] },
] as const;

const habitCodes = [
  'shoots_distance', 'places_shots', 'first_time_shots', 'killer_balls', 'dictates_tempo',
  'switches_play', 'cuts_inside', 'hugs_touchline', 'beats_offside', 'comes_deep',
  'dives_into_tackles', 'tight_marking',
] as const satisfies readonly PlayerHabitCode[];

export function PlayerStatusTab({ detail }: { detail: PlayerDetailData | null }) {
  const { t, language } = useTranslation();
  if (!detail || detail.can_view_confidential === false || !(detail.is_own_club || detail.can_view_confidential)) return null;

  const styles = [
    { key: 'primary', id: detail.tactics?.primary_style_id },
    { key: 'secondary', id: detail.tactics?.secondary_style_id },
  ].map(style => ({ ...style, record: detail.play_styles?.find(row => row.id === style.id) }));
  const habits = habitCodes.filter(code => detail.tactics?.[code] === 1 || detail.tactics?.[code] === true);
  const hasHabitData = habitCodes.some(code => typeof detail.tactics?.[code] === 'number' || typeof detail.tactics?.[code] === 'boolean');

  return (
    <section className="pm-status-view" aria-label={t('player.tab_status')}>
      <header className="pm-status-heading">
        <div><HeartPulse size={18} aria-hidden="true" /><h3>{t('player_status.title')}</h3></div>
        <span><Shield size={14} aria-hidden="true" />{t('player_status.private')}</span>
      </header>
      {detail.status?.is_on_national_duty && (
        <p className="pm-status-national-duty">{t('player_status.national_duty')}</p>
      )}
      <div className="fm-attr-columns-wrap pm-status-groups">
        {groups.map(group => (
          <section className="fm-attr-column pm-status-group" data-group={group.key} key={group.key} aria-label={t(`player_status.group_${group.key}`)}>
            <div className="fm-attr-col-header">
              <h4 className="fm-attr-col-title"><group.icon size={16} aria-hidden="true" />{t(`player_status.group_${group.key}`)}</h4>
              <span className="fm-attr-col-count">{group.metrics.length}</span>
            </div>
            <div className="fm-attr-rows-list">
              {group.metrics.map(key => {
                const raw = detail.status?.[key];
                const value = typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : null;
                const wellbeing = value === null ? null : key === 'fatigue' ? 100 - value : value;
                const level = wellbeing === null ? 'unknown' : wellbeing >= 80 ? 'good' : wellbeing >= 50 ? 'average' : 'low';
                const levelLabel = t(`player_status.${key === 'fatigue' ? 'fatigue_' : ''}${level}`);
                return (
                  <div className="fm-attr-row pm-status-row" data-level={level} key={key} title={t(`player_status.${key}_description`)}>
                    <div className="pm-status-row-heading">
                      <span className="fm-attr-name">{t(`player_status.${key}`)}</span>
                      <span className="pm-status-level">{levelLabel}</span>
                    </div>
                    <strong className="pm-status-value">{value === null ? '—' : <>{value}<small>/100</small></>}</strong>
                    {value !== null ? (
                      <meter min={0} max={100} value={value} aria-label={t(`player_status.${key}`)} aria-valuetext={`${value}/100 · ${levelLabel}`} />
                    ) : <div className="pm-status-meter-empty" />}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="pm-status-note">{t('player_status.scale_note')}</p>
      <div className="fm-attr-columns-wrap pm-status-groups pm-status-playing-profile">
        <section className="fm-attr-column pm-status-group" aria-label={t('player_status.playing_styles')}>
          <div className="fm-attr-col-header">
            <h4 className="fm-attr-col-title"><Sparkles size={16} aria-hidden="true" />{t('player_status.playing_styles')}</h4>
          </div>
          <dl className="pm-status-styles">
            {styles.map(style => (
              <div key={style.key}>
                <dt>{t(`player_status.style_${style.key}`)}</dt>
                <dd title={style.record?.position_codes.join(', ')}>{style.record
                  ? (language === 'vi' ? style.record.name_vi : style.record.name)
                  : t(`player_status.style_${style.key}_empty`)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="fm-attr-column pm-status-group" aria-label={t('player_status.habits')}>
          <div className="fm-attr-col-header">
            <h4 className="fm-attr-col-title"><Footprints size={16} aria-hidden="true" />{t('player_status.habits')}</h4>
            <span className="fm-attr-col-count">{habits.length}</span>
          </div>
          {habits.length > 0 ? (
            <ul className="pm-status-habits">
              {habits.map(code => <li key={code}>{t(`player_status.habit_${code}`)}</li>)}
            </ul>
          ) : <p className="pm-status-profile-empty">{t(`player_status.habits_${hasHabitData ? 'empty' : 'unknown'}`)}</p>}
        </section>
      </div>
    </section>
  );
}
