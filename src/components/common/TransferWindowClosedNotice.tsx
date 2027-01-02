import React from 'react';
import { CalendarClock, Lock } from 'lucide-react';
import { useTranslation } from '../../i18n';

interface TransferWindowClosedNoticeProps {
  seasonDay?: number | null;
  compact?: boolean;
}

export const TransferWindowClosedNotice: React.FC<TransferWindowClosedNoticeProps> = ({
  seasonDay,
  compact = false,
}) => {
  const { t } = useTranslation();

  const nextWindowText =
    typeof seasonDay === 'number' && seasonDay < 18
      ? t('transfers.window_next_midseason', 'Kỳ chuyển nhượng giữa mùa sẽ mở vào Ngày 18 – 19.')
      : t('transfers.window_next_preseason', 'Kỳ chuyển nhượng tiếp theo sẽ mở vào Ngày 1 – 2 của mùa giải mới.');

  return (
    <div
      className={compact ? undefined : 'card'}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: compact ? '2.5rem 1.5rem' : '3.5rem 2rem',
        marginTop: compact ? '0.5rem' : '1rem',
        borderRadius: '16px',
        background: 'var(--game-input)',
        border: '1.5px solid var(--game-line-strong)',
        gap: '0.85rem',
      }}
    >
      <div
        style={{
          width: compact ? '52px' : '64px',
          height: compact ? '52px' : '64px',
          borderRadius: '16px',
          background: 'var(--game-gold-soft)',
          border: '1.5px solid var(--game-gold)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--game-gold)',
        }}
      >
        <Lock size={compact ? 24 : 30} />
      </div>

      <h3
        style={{
          margin: 0,
          fontSize: compact ? '1.05rem' : '1.2rem',
          fontWeight: 800,
          color: 'var(--game-ink)',
        }}
      >
        {t('transfers.window_closed_title', 'Thị trường chuyển nhượng cầu thủ đang đóng cửa')}
      </h3>

      <p
        style={{
          margin: 0,
          maxWidth: '480px',
          fontSize: '0.88rem',
          lineHeight: 1.55,
          color: 'var(--game-muted)',
          fontWeight: 500,
        }}
      >
        {t(
          'transfers.window_closed_desc',
          'Mọi hoạt động tìm kiếm mua bán và gửi đề nghị chuyển nhượng cầu thủ tạm khóa ngoài kỳ chuyển nhượng (Ngày 1–2 đầu mùa và Ngày 18–19 giữa mùa).',
        )}
      </p>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          padding: '0.5rem 0.95rem',
          borderRadius: '999px',
          background: 'var(--game-raised)',
          border: '1px solid var(--game-line)',
          color: 'var(--game-ink)',
          fontSize: '0.8rem',
          fontWeight: 700,
        }}
      >
        <CalendarClock size={15} color="var(--game-gold)" />
        <span>
          {typeof seasonDay === 'number'
            ? `${t('transfers.window_current_day', { day: seasonDay })} · ${nextWindowText}`
            : nextWindowText}
        </span>
      </div>
    </div>
  );
};
