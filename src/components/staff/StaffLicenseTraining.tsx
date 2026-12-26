import { Award, Clock } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { StaffLicenseCourse, StaffLicenseOption } from '../../services/staff-license.service';

interface Props {
  option?: StaffLicenseOption;
  course?: StaffLicenseCourse;
  worldDay: number;
  submitting: boolean;
  disabled: boolean;
  onStart: () => void;
}

export function StaffLicenseTraining({ option, course, worldDay, submitting, disabled, onStart }: Props) {
  const { t, language } = useTranslation();
  if (!option) return null;
  const inProgress = course?.status === 'IN_PROGRESS';
  if (!inProgress && !option.next && course?.status !== 'COMPLETED') return null;
  const remaining = inProgress ? Math.max(0, course.endDay - worldDay) : 0;
  const progress = inProgress ? Math.max(0, Math.min(100, 100 * (worldDay - course.startDay) / (course.endDay - course.startDay))) : 0;

  return (
    <div onClick={event => event.stopPropagation()} style={{
      borderTop: '1px solid var(--game-line)', paddingTop: '0.75rem', display: 'grid', gap: '0.5rem', cursor: 'default',
    }}>
      {inProgress ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--game-info)', fontWeight: 700 }}>
            <Clock size={16} /> {t('staff_course.in_progress', 'Đang tập huấn')} · {course.from} → {course.to}
          </div>
          <div style={{ height: 5, background: 'var(--game-hover)', borderRadius: 5, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--game-info)', width: `${progress}%` }} />
          </div>
          <small style={{ color: 'var(--game-muted)' }}>{t('staff_course.remaining', { days: remaining })}</small>
        </>
      ) : (
        <>
          {course?.status === 'COMPLETED' && course.results && (
            <details style={{ color: 'var(--game-success)', fontSize: '0.8rem' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
                {t('staff_course.completed', { license: course.to, gain: course.results.ovrAfter - course.results.ovrBefore })}
              </summary>
              <div style={{ display: 'grid', gap: '0.2rem', marginTop: '0.4rem', color: 'var(--game-muted)' }}>
                {Object.entries(course.results.gains).map(([key, value]) => (
                  <span key={key}>{t(`staff.attr_${key}`, key)} +{value}</span>
                ))}
              </div>
            </details>
          )}
          {option.next && (
            <>
              <small style={{ color: 'var(--game-muted)' }}>
                {t('staff_course.details', { license: option.next.target, days: option.next.days, gain: option.next.gain })}
              </small>
              <small style={{ color: 'var(--game-gold)', fontWeight: 700 }}>
                {t('staff_course.cost', { cost: option.next.cost.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US') })}
              </small>
              {option.atPotential && <small style={{ color: 'var(--game-muted)' }}>{t('staff_course.potential_reached', 'Đã đạt tiềm năng, khóa học chỉ nâng bằng.')}</small>}
              <button type="button" className="btn btn-sm btn-primary flex-center" disabled={disabled} onClick={onStart}
                style={{ gap: '0.4rem', justifyContent: 'center' }}>
                <Award size={16} /> {submitting ? t('staff_course.sending', 'Đang gửi...') : t('staff_course.send', 'Gửi đi tập huấn')}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
