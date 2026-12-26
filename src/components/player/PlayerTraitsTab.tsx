import { Footprints, Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n';
import type { PlayerDetailData, PlayerHabitCode } from '../../types';
import './PlayerTraitsTab.css';

const habitCodes = [
  'shoots_distance', 'places_shots', 'first_time_shots', 'killer_balls', 'dictates_tempo',
  'switches_play', 'cuts_inside', 'hugs_touchline', 'beats_offside', 'comes_deep',
  'dives_into_tackles', 'tight_marking',
] as const satisfies readonly PlayerHabitCode[];

export function PlayerTraitsTab({ detail }: { detail: PlayerDetailData | null }) {
  const { t, language } = useTranslation();
  if (!detail || detail.can_view_confidential === false || !(detail.is_own_club || detail.can_view_confidential)) return null;

  const styles = [
    { key: 'primary', id: detail.tactics?.primary_style_id },
    { key: 'secondary', id: detail.tactics?.secondary_style_id },
  ].map(style => ({ ...style, record: detail.play_styles?.find(row => row.id === style.id) }));
  const habits = habitCodes.filter(code => detail.tactics?.[code] === 1 || detail.tactics?.[code] === true);
  const hasHabitData = habitCodes.some(code => typeof detail.tactics?.[code] === 'number' || typeof detail.tactics?.[code] === 'boolean');

  return (
    <section className="pm-traits-view" aria-label={t('player_status.traits_tab')}>
      <header className="pm-traits-heading">
        <div><Sparkles size={18} aria-hidden="true" /><h3>{t('player_status.traits_tab')}</h3></div>
        <span>{t('player_status.traits_access')}</span>
      </header>
      <div className="fm-attr-columns-wrap pm-traits-groups">
        <section className="fm-attr-column pm-traits-group" aria-label={t('player_status.playing_styles')}>
          <div className="fm-attr-col-header">
            <h4 className="fm-attr-col-title"><Sparkles size={16} aria-hidden="true" />{t('player_status.playing_styles')}</h4>
          </div>
          <dl className="pm-traits-styles">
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
        <section className="fm-attr-column pm-traits-group" aria-label={t('player_status.habits')}>
          <div className="fm-attr-col-header">
            <h4 className="fm-attr-col-title"><Footprints size={16} aria-hidden="true" />{t('player_status.habits')}</h4>
            <span className="fm-attr-col-count">{habits.length}</span>
          </div>
          {habits.length > 0 ? (
            <ul className="pm-traits-habits">
              {habits.map(code => <li key={code}>{t(`player_status.habit_${code}`)}</li>)}
            </ul>
          ) : <p className="pm-traits-empty">{t(`player_status.habits_${hasHabitData ? 'empty' : 'unknown'}`)}</p>}
        </section>
      </div>
    </section>
  );
}
