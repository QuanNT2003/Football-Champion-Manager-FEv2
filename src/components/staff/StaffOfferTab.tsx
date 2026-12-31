import { useTranslation } from '../../i18n';
import React from 'react';
import { UserCheck, Clock, CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import { StaffDetailResponse } from '../../services/transfers.service';
import { RoleBadge } from '../common/RoleBadge';

interface Props {
  detail: StaffDetailResponse | null;
  isCurrentOwnStaff: boolean;
  proposedWage: number;
  contractYears: number;
  signingBonus: number;
  compensationFee: number;
  roleOffered: string;
  submittingOffer: boolean;
  offerSuccess: string;
  offerError: string;
  currentClubId?: string;
  formatMoney: (val: number) => string;
  setProposedWage: (val: number) => void;
  setContractYears: (val: number) => void;
  setSigningBonus: (val: number) => void;
  setCompensationFee: (val: number) => void;
  setRoleOffered: (val: string) => void;
  handleSubmitOffer: () => void;
  onOpenCancelConfirm: () => void;
}

export const StaffOfferTab: React.FC<Props> = ({
  detail,
  isCurrentOwnStaff,
  proposedWage,
  contractYears,
  signingBonus,
  compensationFee,
  roleOffered,
  submittingOffer,
  offerSuccess,
  offerError,
  formatMoney,
  setProposedWage,
  setContractYears,
  setSigningBonus,
  setCompensationFee,
  setRoleOffered,
  handleSubmitOffer,
  onOpenCancelConfirm,
}) => {
  const { t } = useTranslation();
  const ownerClub = detail?.currentContract?.club ?? null;
  const hasOwnerClub = Boolean(ownerClub);
  const activeRoleValuation = detail?.roleWages?.[roleOffered] ?? null;
  const suggestedRoleWage = activeRoleValuation?.recommendedWage ?? detail?.estimatedWage ?? 5000;
  const minRoleWage = activeRoleValuation?.minAcceptableWage ?? detail?.minAcceptableWage ?? null;
  const isBelowMinWage = Boolean(minRoleWage && proposedWage < minRoleWage);
  const suggestedCompensation = hasOwnerClub
    ? Math.round((detail?.currentContract?.salary || suggestedRoleWage) * 12)
    : 0;

  if (isCurrentOwnStaff) {
    return (
      <div
        style={{
          background: 'var(--game-accent-soft)',
          border: '1px solid var(--game-green-line)',
          borderRadius: '12px',
          padding: '1.5rem',
          textAlign: 'center',
          color: 'var(--game-accent)',
        }}
      >
        <UserCheck size={36} color="var(--game-accent)" style={{ margin: '0 auto 0.5rem' }} />
        <h4 style={{ margin: '0 0 0.5rem 0', fontWeight: 800 }}>{t('staff.belongs_to_you', 'Nhân Sự Này Đang Thuộc CLB Của Bạn')}</h4>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--game-accent)' }}>
          {t('staff.contract_active_wage', 'Hợp đồng hiện tại đang có hiệu lực với mức lương {wage} / tuần.').replace('{wage}', formatMoney(detail?.currentContract?.salary || 0))}
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Đề nghị đang chờ (nếu có) */}
      {detail?.existingOffer && (
        <div
          style={{
            background: 'var(--game-gold-soft)',
            border: '1px solid var(--game-gold-line)',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            marginBottom: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, color: 'var(--game-gold)', fontSize: '0.9rem' }}>
              <Clock size={16} /> {t('staff.has_pending_offer', 'Đang có lời đề nghị chờ phản hồi')}
            </span>
            <span style={{ fontSize: '0.78rem', background: 'var(--game-gold-soft)', color: 'var(--game-gold)', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '4px' }}>
              {detail.existingOffer.status}
            </span>
          </div>

          <div style={{ fontSize: '0.84rem', color: 'var(--game-gold)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span>{t('staff.role_label', 'Vai trò:')}</span>
              <RoleBadge role={detail.existingOffer.role_offered || 'HEAD_COACH'} size="sm" />
            </div>
            <div>{t('staff.proposed_wage_label', 'Lương đề xuất:')} <strong>{formatMoney(detail.existingOffer.proposed_wage)} {t('staff.per_week', '/ tuần')}</strong></div>
            <div>{t('staff.duration_label', 'Thời hạn:')} <strong>{t('staff.years_count', '{count} năm').replace('{count}', String(detail.existingOffer.contract_years))}</strong></div>
            {detail.existingOffer.signing_bonus > 0 && (
              <div>{t('staff.signing_bonus_item', 'Lót tay:')} <strong>{formatMoney(detail.existingOffer.signing_bonus)}</strong></div>
            )}
            {(hasOwnerClub || (detail.existingOffer.compensation_fee ?? 0) > 0) && (
              <div>{t('staff.compensation_fee_item', 'Phí bồi thường:')} <strong>{formatMoney(detail.existingOffer.compensation_fee || 0)}</strong></div>
            )}
          </div>

          <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onOpenCancelConfirm}
              className="btn btn-sm"
              style={{
                background: 'var(--game-danger-soft)',
                color: 'var(--game-danger)',
                border: '1px solid var(--game-danger-line)',
                fontSize: '0.8rem',
                fontWeight: 700,
                borderRadius: '6px',
                padding: '0.35rem 0.85rem',
                cursor: 'pointer',
              }}
            >
              {t('staff.cancel_this_offer', 'Hủy Đề Nghị Này')}
            </button>
          </div>
        </div>
      )}

      {offerSuccess && (
        <div style={{ background: 'var(--game-accent-soft)', color: 'var(--game-accent)', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} /> {offerSuccess}
        </div>
      )}

      {offerError && (
        <div style={{ background: 'var(--game-danger-soft)', color: 'var(--game-danger)', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} /> {offerError}
        </div>
      )}

      {/* Thông báo cơ chế tuyển mộ nhân sự */}
      <div
        style={{
          background: hasOwnerClub ? 'var(--game-info-soft)' : 'var(--game-input)',
          border: `1px solid ${hasOwnerClub ? 'var(--game-info-line)' : 'var(--game-line)'}`,
          color: hasOwnerClub ? 'var(--game-info)' : 'var(--game-muted)',
          borderRadius: '10px',
          padding: '0.8rem 1rem',
          marginBottom: '1rem',
          fontSize: '0.84rem',
          lineHeight: 1.5,
          fontWeight: hasOwnerClub ? 600 : 500,
        }}
      >
        {hasOwnerClub
          ? t('staff.employed_compensation_notice', { club: ownerClub!.name })
          : t('staff.free_agent_notice')}
      </div>

      {/* Form đề nghị */}
      <div style={{ background: 'var(--game-input)', border: '1px solid var(--game-line)', borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: 'var(--game-ink)' }}>
          {detail?.existingOffer ? t('staff.update_offer_title', 'Cập Nhật Lời Đề Nghị Tuyển Mộ') : t('staff.send_new_offer_title', 'Gửi Lời Đề Nghị Tuyển Mộ Mới')}
        </h4>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '1rem 1.25rem',
            alignItems: 'start',
          }}
        >
          {/* Vai trò (full width khi có phí bồi thường để 4 ô còn lại chia 2x2 cân đối) */}
          <div style={hasOwnerClub ? { gridColumn: '1 / -1' } : undefined}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px', marginBottom: '0.35rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)', margin: 0 }}>
                {t('staff.role_assign_label', 'Vai trò bổ nhiệm')}
              </label>
            </div>
            <select
              value={roleOffered}
              onChange={(e) => setRoleOffered(e.target.value)}
              style={{ width: '100%', height: '42px', boxSizing: 'border-box', padding: '0 0.75rem', borderRadius: '8px', border: '1px solid var(--game-line-strong)', fontSize: '0.88rem', background: 'var(--game-surface)', color: 'var(--game-ink)', fontWeight: 600 }}
            >
              <optgroup label={t('staff.optgroup_coaching', 'Ban Huấn Luyện Đội Một (First Team)')}>
                <option value="HEAD_COACH">{t('staff.head_coach', 'HLV Trưởng')}</option>
                <option value="ASSISTANT_COACH">{t('staff.assistant_coach', 'Trợ Lý HLV')}</option>
                <option value="FITNESS_COACH">{t('staff.fitness_coach', 'HLV Thể Lực')}</option>
                <option value="GOALKEEPING_COACH">{t('staff.gk_coach', 'HLV Thủ Môn')}</option>
              </optgroup>
              <optgroup label={t('staff.optgroup_youth_team', 'Đội Trẻ U21 & Học Viện (Youth Team)')}>
                <option value="HEAD_COACH_YOUTH">{t('staff.head_coach_youth', 'HLV Trưởng Đội Trẻ U21')}</option>
                <option value="ASSISTANT_COACH_YOUTH">{t('staff.assistant_coach_youth', 'Trợ Lý HLV Đội Trẻ U21')}</option>
                <option value="YOUTH_DIRECTOR">{t('staff.youth_director', 'Giám Đốc Đào Tạo Trẻ')}</option>
              </optgroup>
              <optgroup label={t('staff.optgroup_scouting', 'Bộ Phận Tuyển Trạch (Scouting)')}>
                <option value="SCOUT_DIRECTOR">{t('staff.scout_director', 'Giám Đốc Tuyển Trạch')}</option>
                <option value="SCOUT">{t('staff.scout', 'Tuyển Trạch Viên')}</option>
              </optgroup>
              <optgroup label={t('staff.optgroup_medical', 'Bộ Phận Y Tế & Thể Trạng (Medical)')}>
                <option value="PHYSIO_DIRECTOR">{t('staff.physio_director', 'Giám Đốc Y Tế')}</option>
                <option value="PHYSIO">{t('staff.physio', 'Bác Sĩ / Trị Liệu')}</option>
              </optgroup>
              <optgroup label={t('staff.optgroup_director', 'Ban Giám Đốc (Board & Directors)')}>
                <option value="FINANCIAL_DIRECTOR">{t('staff.financial_director', 'Giám Đốc Tài Chính')}</option>
              </optgroup>
            </select>
          </div>

          {/* Lương tuần */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px', marginBottom: '0.35rem', gap: '0.35rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)', margin: 0 }}>
                {t('staff.proposed_weekly_wage_label', 'Lương tuần đề xuất (€)')}
              </label>
              <button
                type="button"
                className="btn btn-xs btn-outline"
                onClick={() => setProposedWage(suggestedRoleWage)}
                style={{ fontSize: '0.7rem', padding: '1px 7px', lineHeight: 1.3, height: '22px' }}
              >
                {t('player_offer.standard_wage_btn', 'Lương chuẩn')}
              </button>
            </div>
            <input
              type="number"
              step="500"
              value={proposedWage}
              onChange={(e) => setProposedWage(Number(e.target.value))}
              style={{ width: '100%', height: '42px', boxSizing: 'border-box', padding: '0 0.75rem', borderRadius: '8px', border: `1px solid ${isBelowMinWage ? 'var(--game-danger)' : 'var(--game-line-strong)'}`, fontSize: '0.88rem', fontWeight: 700, color: 'var(--game-ink)', background: 'var(--game-surface)' }}
            />
            <div style={{ fontSize: '0.72rem', color: 'var(--game-muted)', marginTop: '0.3rem', lineHeight: 1.4 }}>
              {t('staff.estimated_wage_label', 'Mức lương ước tính: {wage} / tuần').replace('{wage}', formatMoney(suggestedRoleWage))}
              {minRoleWage ? (
                <> · <span style={{ color: isBelowMinWage ? 'var(--game-danger)' : 'var(--game-muted)', fontWeight: isBelowMinWage ? 700 : 500 }}>{t('staff.min_wage_label', 'Tối thiểu: {wage} / tuần').replace('{wage}', formatMoney(minRoleWage))}</span></>
              ) : null}
            </div>
          </div>

          {/* Hạn hợp đồng */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px', marginBottom: '0.35rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)', margin: 0 }}>
                {t('staff.contract_duration_label', 'Thời hạn hợp đồng')}
              </label>
            </div>
            <select
              value={contractYears}
              onChange={(e) => setContractYears(Number(e.target.value))}
              style={{ width: '100%', height: '42px', boxSizing: 'border-box', padding: '0 0.75rem', borderRadius: '8px', border: '1px solid var(--game-line-strong)', fontSize: '0.88rem', background: 'var(--game-surface)', color: 'var(--game-ink)', fontWeight: 600 }}
            >
              <option value={1}>{t('staff.year_n', '{n} Năm').replace('{n}', '1')}</option>
              <option value={2}>{t('staff.year_n', '{n} Năm').replace('{n}', '2')}</option>
              <option value={3}>{t('staff.year_n', '{n} Năm').replace('{n}', '3')}</option>
              <option value={4}>{t('staff.year_n', '{n} Năm').replace('{n}', '4')}</option>
              <option value={5}>{t('staff.year_n', '{n} Năm').replace('{n}', '5')}</option>
            </select>
          </div>

          {/* Phí bồi thường cho CLB chủ quản (chỉ khi nhân sự đang có CLB) */}
          {hasOwnerClub && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px', marginBottom: '0.35rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)', margin: 0 }}>
                  {t('staff.compensation_fee_label', 'Phí bồi thường cho CLB chủ quản (€)')}
                </label>
              </div>
              <input
                type="number"
                min="0"
                step="5000"
                value={compensationFee}
                onChange={(e) => setCompensationFee(Math.max(0, Number(e.target.value) || 0))}
                style={{ width: '100%', height: '42px', boxSizing: 'border-box', padding: '0 0.75rem', borderRadius: '8px', border: '1px solid var(--game-line-strong)', fontSize: '0.88rem', fontWeight: 700, color: 'var(--game-ink)', background: 'var(--game-surface)' }}
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--game-muted)', marginTop: '0.3rem', lineHeight: 1.4 }}>
                {t('staff.compensation_fee_hint', { fee: formatMoney(suggestedCompensation), club: ownerClub!.name })}
              </div>
            </div>
          )}

          {/* Phí lót tay */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: '24px', marginBottom: '0.35rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--game-text)', margin: 0 }}>
                {t('staff.signing_bonus_label', 'Phí lót tay ký hợp đồng (€)')}
              </label>
            </div>
            <input
              type="number"
              step="5000"
              value={signingBonus}
              onChange={(e) => setSigningBonus(Number(e.target.value))}
              style={{ width: '100%', height: '42px', boxSizing: 'border-box', padding: '0 0.75rem', borderRadius: '8px', border: '1px solid var(--game-line-strong)', fontSize: '0.88rem', fontWeight: 700, color: 'var(--game-ink)', background: 'var(--game-surface)' }}
            />
          </div>
        </div>

        {/* Nút gửi */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
          <button
            type="button"
            disabled={submittingOffer}
            onClick={handleSubmitOffer}
            className="btn btn-primary flex-center"
            style={{ padding: '0.65rem 1.4rem', fontWeight: 800, gap: '0.45rem', borderRadius: '8px', boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)' }}
          >
            <Send size={16} />
            <span>{submittingOffer ? t('staff.sending', 'Đang gửi...') : detail?.existingOffer ? t('staff.update_offer_btn', 'Cập Nhật Đề Nghị') : t('staff.send_offer_btn', 'Gửi Lời Đề Nghị Tuyển Mộ')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
