import { NumberInput } from '../common/NumberInput';
import { useTranslation } from '../../i18n';
import React from 'react';
import {
  Coins,
  Shield,
  Award,
  AlertCircle,
  HelpCircle,
  Plus,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Player, PlayerDetailData } from '../../types';
import { TransferWindowClosedNotice } from '../common/TransferWindowClosedNotice';

const MAX_OFFER_VALUE = Number.MAX_SAFE_INTEGER;
const clampOfferValue = (value: number) => Math.min(MAX_OFFER_VALUE, Math.max(0, value));
const formatCompactCurrency = (value: number) => {
  const amount = Number.isFinite(value) ? value : 0;
  const absAmount = Math.abs(amount);
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  const unit = units.find(([threshold]) => absAmount >= threshold);
  if (!unit) return `€${amount.toLocaleString()}`;
  const [threshold, suffix] = unit;
  const scaled = amount / threshold;
  const digits = Math.abs(scaled) >= 100 ? 0 : 1;
  return `€${scaled.toFixed(digits).replace(/\.0$/, '')}${suffix}`;
};

const parseOfferValue = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? clampOfferValue(parsed) : MAX_OFFER_VALUE;
};

interface Props {
  player: Player;
  detail: PlayerDetailData | null;
  currentClubId?: string;
  cashBalance?: number;
  offerSuccess: string;
  offerError: string;
  loadingOffer: boolean;
  existingOffer: any;
  isLoan: boolean;
  isFreeAgent: boolean;
  isTransferWindowOpen?: boolean | null;
  seasonDay?: number | null;
  setIsLoan: (val: boolean) => void;
  offerAmount: number;
  setOfferAmount: (val: number) => void;
  proposedWage: number;
  setProposedWage: (val: number) => void;
  suggestedWage: number;
  minAcceptableWage?: number | null;
  contractYears: number;
  setContractYears: (val: number) => void;
  offerSubmitting: boolean;
  handleSendOffer: () => void;
  handleOpenCancelConfirm: () => void;
  cancellingOffer: boolean;
}

export const PlayerOfferTab: React.FC<Props> = ({

  player,
  detail,
  currentClubId,
  cashBalance,
  offerSuccess,
  offerError,
  loadingOffer,
  existingOffer,
  isLoan,
  isFreeAgent,
  isTransferWindowOpen,
  seasonDay,
  setIsLoan,
  offerAmount,
  setOfferAmount,
  proposedWage,
  setProposedWage,
  suggestedWage,
  minAcceptableWage,
  contractYears,
  setContractYears,
  offerSubmitting,
  handleSendOffer,
  handleOpenCancelConfirm,
  cancellingOffer,
}) => {
  const { t } = useTranslation();

  if (isTransferWindowOpen === false) {
    return <TransferWindowClosedNotice seasonDay={seasonDay} compact />;
  }

  const askingPrice = Number(
    detail?.status?.asking_price ??
    player.player_status?.asking_price ??
    (player as any).asking_price ??
    0
  );

  const marketVal = Number(
    player.market_value ||
    (player as any).player_financial_data?.market_value ||
    (detail as any)?.market_value ||
    (player as any).market_value ||
    2500000
  );

  const minAllowedOffer = askingPrice > 0 ? askingPrice : Math.round(marketVal * 0.5);
  const isBelowMin = !isFreeAgent && !isLoan && offerAmount > 0 && offerAmount < minAllowedOffer;

  return (
                <div style={{ padding: '0.5rem 0.25rem' }}>
                  {/* Alert thông báo kết quả */}
                  {offerSuccess && (
                    <div
                      style={{
                        padding: '1rem 1.25rem',
                        marginBottom: '1.25rem',
                        borderRadius: '10px',
                        background: 'var(--game-accent-soft)',
                        border: '1.5px solid var(--game-success)',
                        color: 'var(--game-accent)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                      }}
                    >
                      <Award size={20} color="var(--game-accent)" />
                      <span>{offerSuccess}</span>
                    </div>
                  )}

                  {offerError && (
                    <div
                      style={{
                        padding: '1rem 1.25rem',
                        marginBottom: '1.25rem',
                        borderRadius: '10px',
                        background: 'var(--game-danger-soft)',
                        border: '1.5px solid var(--game-danger)',
                        color: 'var(--game-danger)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                      }}
                    >
                      <AlertCircle size={20} color="var(--game-danger)" />
                      <span>{offerError}</span>
                    </div>
                  )}

                  {/* Banner tải đề nghị trước đó */}
                  {loadingOffer && (
                    <div style={{ padding: '0.75rem 1rem', marginBottom: '1.25rem', borderRadius: '8px', background: 'var(--game-input)', border: '1px solid var(--game-line)', fontSize: '0.85rem', color: 'var(--game-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div className="spinner" style={{ width: 14, height: 14 }} />
                      <span>{t('player_offer.checking_prev', 'Đang kiểm tra lời đề nghị trước đó của bạn cho cầu thủ này...')}</span>
                    </div>
                  )}

                  {existingOffer && (
                    <div
                      style={{
                        padding: '1rem 1.25rem',
                        marginBottom: '1.25rem',
                        borderRadius: '10px',
                        border: existingOffer.status === 'PENDING' ? '1.5px solid var(--game-gold)' : existingOffer.status === 'ACCEPTED' ? '1.5px solid var(--game-success)' : existingOffer.status === 'REJECTED' ? '1.5px solid var(--game-danger)' : '1.5px solid var(--game-line-active)',
                        background: existingOffer.status === 'PENDING' ? 'var(--game-gold-soft)' : existingOffer.status === 'ACCEPTED' ? 'var(--game-accent-soft)' : existingOffer.status === 'REJECTED' ? 'var(--game-danger-soft)' : 'var(--game-input)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.65rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '1.15rem' }}>
                            {existingOffer.status === 'PENDING' ? '⏳' : existingOffer.status === 'ACCEPTED' ? '✅' : existingOffer.status === 'REJECTED' ? '❌' : 'ℹ️'}
                          </span>
                          <strong style={{ fontSize: '0.95rem', color: existingOffer.status === 'PENDING' ? 'var(--game-gold)' : existingOffer.status === 'ACCEPTED' ? 'var(--game-accent)' : existingOffer.status === 'REJECTED' ? 'var(--game-danger)' : 'var(--game-text)' }}>
                            {existingOffer.status === 'PENDING' ? t('player_offer.pending_msg', 'Bạn đang có một lời đề nghị chờ phản hồi') : existingOffer.status === 'ACCEPTED' ? t('player_offer.accepted_msg', 'Lời đề nghị của bạn đã được chấp thuận!') : existingOffer.status === 'REJECTED' ? t('player_offer.rejected_msg', 'Lời đề nghị trước đó đã bị từ chối') : t('player_offer.cancelled_msg', 'Lời đề nghị trước đó đã bị hủy')}
                          </strong>
                        </div>
                        <span
                          className={`badge ${
                            existingOffer.status === 'PENDING'
                              ? 'badge-warning'
                              : existingOffer.status === 'ACCEPTED'
                              ? 'badge-success'
                              : existingOffer.status === 'REJECTED'
                              ? 'badge-danger'
                              : 'badge-outline'
                          }`}
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.78rem', fontWeight: 800 }}
                        >
                          {existingOffer.status}
                        </span>
                      </div>

                        <div style={{ fontSize: '0.86rem', color: 'var(--game-ink)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', background: 'var(--game-surface)', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.06)', minWidth: 0 }}>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t('player_modal.type_label', 'Hình thức:')} <strong>{existingOffer.is_loan ? t('player_modal.type_loan', 'Cho Mượn') : t('player_modal.type_buy', 'Mua Đứt')}</strong></div>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t('player_offer.offer_fee_label', 'Phí đề nghị:')} <strong style={{ color: 'var(--game-accent)', overflowWrap: 'anywhere' }}>{existingOffer.is_loan ? t('player_offer.loan_zero', '€0 (Mượn)') : formatCompactCurrency(Number(existingOffer.offer_amount || 0))}</strong></div>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t('player_offer.committed_wage_label', 'Lương cam kết:')} <strong style={{ color: 'var(--game-gold)', overflowWrap: 'anywhere' }}>{formatCompactCurrency(Number(existingOffer.proposed_wage || 0))} {t('player_modal.per_week', '/ tuần')}</strong></div>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{t('staff.duration_label', 'Thời hạn:')} <strong>{t('staff.years_count', '{count} năm').replace('{count}', String(existingOffer.contract_years || 3))}</strong></div>
                      </div>

                      {existingOffer.status === 'PENDING' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                          <button
                            type="button"
                            disabled={cancellingOffer}
                            onClick={handleOpenCancelConfirm}
                            className="btn btn-xs btn-danger flex-center"
                            style={{ gap: '0.35rem', padding: '0.45rem 0.85rem', fontWeight: 700 }}
                          >
                            {cancellingOffer ? t('player_offer.cancelling', 'Đang hủy...') : t('player_offer.cancel_btn', '✕ HỦY ĐỀ NGHỊ NÀY')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isFreeAgent && <p style={{ color: 'var(--game-muted)' }}>
                    {t('player_offer.free_agent_notice', 'Cầu thủ tự do không có phí chuyển nhượng. Cuối ngày trong kỳ chuyển nhượng, cầu thủ ưu tiên lương cao hơn, sau đó đến danh tiếng CLB.')}
                  </p>}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
                    {/* PHẦN 1: ĐỀ NGHỊ CHO CLB */}
                    {!isFreeAgent && <div
                      style={{
                        padding: '1.25rem',
                        borderRadius: '12px',
                        background: 'var(--game-surface)',
                        border: '1px solid var(--game-line)',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                      }}
                    >
                      <div style={{ borderBottom: '1px solid var(--game-line)', paddingBottom: '0.6rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--game-accent)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          {t('player_offer.to_club_section', 'Đề Nghị Cho CLB Chủ Quản')}
                        </h4>
                        <div style={{ fontSize: '0.78rem', color: 'var(--game-muted)', marginTop: '2px' }}>
                          {t('player_offer.to_club_desc', 'Thỏa thuận hình thức chuyển giao và mức phí chuyển nhượng')}
                        </div>
                      </div>

                      {/* Loại chuyển nhượng: Mua đứt / Mượn */}
                      <div>
                        <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--game-ink)', marginBottom: '6px', display: 'block' }}>
                          {t('player_offer.method_label', 'Hình thức chuyển nhượng:')}
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => setIsLoan(false)}
                            style={{
                              padding: '0.65rem 1rem',
                              borderRadius: '8px',
                              border: !isLoan ? '2px solid var(--game-success)' : '1px solid var(--game-line-strong)',
                              background: !isLoan ? 'var(--game-accent-soft)' : 'var(--game-surface)',
                              color: !isLoan ? 'var(--game-accent)' : 'var(--game-text)',
                              fontWeight: 700,
                              fontSize: '0.88rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.4rem',
                              transition: 'all 0.2s',
                            }}
                          >
                            {t('player_offer.method_buy', '🔵 Mua Đứt (Permanent)')}
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsLoan(true)}
                            style={{
                              padding: '0.65rem 1rem',
                              borderRadius: '8px',
                              border: isLoan ? '2px solid var(--game-gold)' : '1px solid var(--game-line-strong)',
                              background: isLoan ? 'var(--game-gold-soft)' : 'var(--game-surface)',
                              color: isLoan ? 'var(--game-gold)' : 'var(--game-text)',
                              fontWeight: 700,
                              fontSize: '0.88rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.4rem',
                              transition: 'all 0.2s',
                            }}
                          >
                            {t('player_offer.method_loan', '🟡 Mượn Cầu Thủ (Loan)')}
                          </button>
                        </div>
                      </div>

                      {/* Nếu là MUA ĐỨT: Hiển thị ô nhập giá chuyển nhượng */}
                      {!isLoan ? (
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '0.4rem' }}>
                            <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--game-ink)' }}>
                              {t('player_offer.fee_label', 'Phí chuyển nhượng đề nghị (€):')}
                            </label>
                            <div style={{ fontSize: '0.78rem', color: 'var(--game-muted)' }}>
                              {askingPrice > 0 ? (
                                <span style={{ color: 'var(--game-accent)', fontWeight: 700 }}>
                                  🏷️ {t('player_offer.asking_price_badge', 'Giá CLB yêu cầu:')} <strong>{formatCompactCurrency(askingPrice)}</strong>
                                </span>
                              ) : (
                                <span>
                                  {t('player_offer.valuation_label', 'Định giá:')} <strong>{formatCompactCurrency(marketVal)}</strong>
                                  <span style={{ color: 'var(--game-success)', marginLeft: '6px' }}>
                                    ({t('common.min')} 50%: {formatCompactCurrency(minAllowedOffer)})
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>

                          <NumberInput
                            min={minAllowedOffer}
                            max={MAX_OFFER_VALUE}
                            step={100000}
                            value={offerAmount || ''}
                            onChange={(e) => setOfferAmount(parseOfferValue(e.target.value))}
                            aria-label={t('player_offer.fee_label', 'Phí chuyển nhượng đề nghị (€):')}
                            invalid={isBelowMin}
                            suffix={formatCompactCurrency(offerAmount)}
                          />

                          {/* Cảnh báo nếu nhập thấp hơn mức tối thiểu */}
                          {isBelowMin && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--game-danger)', fontWeight: 600, marginTop: '4px' }}>
                              {askingPrice > 0
                                ? `⚠️ Không được đề nghị thấp hơn mức phí tối thiểu CLB chủ quản yêu cầu (${formatCompactCurrency(askingPrice)}).`
                                : `⚠️ Không được đề nghị thấp hơn 50% giá trị thị trường (${formatCompactCurrency(minAllowedOffer)}).`}
                            </div>
                          )}

                          {/* Quick Adjust Buttons */}
                          <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline"
                              onClick={() => setOfferAmount(minAllowedOffer)}
                              style={{ color: 'var(--game-success)', borderColor: 'var(--game-green-line)' }}
                            >
                              {askingPrice > 0 ? `Theo giá yêu cầu (${formatCompactCurrency(askingPrice)})` : `Tối thiểu 50% (${formatCompactCurrency(minAllowedOffer)})`}
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline"
                              onClick={() => setOfferAmount(marketVal)}
                            >
                              {t('player_offer.market_price_btn', 'Theo giá thị trường')} ({formatCompactCurrency(marketVal)})
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline"
                              onClick={() => setOfferAmount(clampOfferValue(offerAmount + 500000))}
                            >
                              +€500K
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline"
                              onClick={() => setOfferAmount(clampOfferValue(offerAmount + 1000000))}
                            >
                              +€1.0M
                            </button>
                            <button
                              type="button"
                              className="btn btn-xs btn-outline"
                              onClick={() => setOfferAmount(clampOfferValue(offerAmount + 5000000))}
                            >
                              +€5.0M
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Nếu là MƯỢN: KHÔNG CÓ Ô NHẬP GIÁ */
                        <div
                          style={{
                            padding: '1rem',
                            borderRadius: '8px',
                            background: 'var(--game-gold-soft)',
                            border: '1px dashed var(--game-gold)',
                            color: 'var(--game-gold)',
                            fontSize: '0.84rem',
                            lineHeight: 1.5,
                          }}
                        >
                          <strong>{t('player_offer.loan_free_notice', 'ℹ️ Mượn cầu thủ không mất phí chuyển nhượng:')}</strong>
                          <p style={{ margin: '4px 0 0 0', color: 'var(--game-gold)' }}>
                            {t('player_offer.loan_free_desc', 'CLB chủ quản đồng ý cho mượn mà không thu phí chuyển nhượng. Bạn chỉ cần thỏa thuận thời hạn mượn và chi trả lương cầu thủ ở Phần 2.')}
                          </p>
                        </div>
                      )}
                    </div>}

                    {/* PHẦN 2: THỎA THUẬN HỢP ĐỒNG CẦU THỦ */}
                    <div
                      style={{
                        padding: '1.25rem',
                        borderRadius: '12px',
                        background: 'var(--game-surface)',
                        border: '1px solid var(--game-line)',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                      }}
                    >
                      <div style={{ borderBottom: '1px solid var(--game-line)', paddingBottom: '0.6rem' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--game-accent)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          {t('player_offer.contract_section', 'Thỏa Thuận Hợp Đồng Cầu Thủ')}
                        </h4>
                        <div style={{ fontSize: '0.78rem', color: 'var(--game-muted)', marginTop: '2px' }}>
                          {t('player_offer.contract_desc', 'Điều khoản đãi ngộ và cam kết thời gian gắn bó với CLB')}
                        </div>
                      </div>

                      {/* Thời gian hợp đồng */}
                      <div>
                        <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--game-ink)', marginBottom: '6px', display: 'block' }}>
                          {t('player_offer.duration_label', 'Thời gian hợp đồng:')}
                        </label>
                        {!isLoan ? (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.35rem' }}>
                            {[1, 2, 3, 4, 5].map((yr) => (
                              <button
                                key={yr}
                                type="button"
                                onClick={() => setContractYears(yr)}
                                style={{
                                  padding: '0.55rem 0.2rem',
                                  borderRadius: '6px',
                                  fontSize: '0.82rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  border: contractYears === yr ? '2px solid var(--game-success)' : '1px solid var(--game-line-strong)',
                                  background: contractYears === yr ? 'var(--game-accent-soft)' : 'var(--game-surface)',
                                  color: contractYears === yr ? 'var(--game-accent)' : 'var(--game-text)',
                                  transition: 'all 0.15s',
                                  textAlign: 'center',
                                }}
                              >
                                {t('staff.year_n', '{n} Năm').replace('{n}', String(yr))}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                            <button
                              type="button"
                              onClick={() => setContractYears(1)}
                              style={{
                                padding: '0.55rem 0.5rem',
                                borderRadius: '6px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: contractYears === 1 ? '2px solid var(--game-gold)' : '1px solid var(--game-line-strong)',
                                background: contractYears === 1 ? 'var(--game-gold-soft)' : 'var(--game-surface)',
                                color: contractYears === 1 ? 'var(--game-gold)' : 'var(--game-text)',
                                transition: 'all 0.15s',
                                textAlign: 'center',
                              }}
                            >
                              {t('player_offer.duration_half_season', 'Nửa Mùa (20 ngày)')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setContractYears(2)}
                              style={{
                                padding: '0.55rem 0.5rem',
                                borderRadius: '6px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                border: contractYears === 2 ? '2px solid var(--game-gold)' : '1px solid var(--game-line-strong)',
                                background: contractYears === 2 ? 'var(--game-gold-soft)' : 'var(--game-surface)',
                                color: contractYears === 2 ? 'var(--game-gold)' : 'var(--game-text)',
                                transition: 'all 0.15s',
                                textAlign: 'center',
                              }}
                            >
                              {t('player_offer.duration_full_season', 'Cả Mùa Giải (40 ngày)')}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Lương cầu thủ */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--game-ink)' }}>
                            {t('player_offer.wage_label', 'Mức lương đề nghị (€/tuần):')}
                          </label>
                          <span style={{ fontSize: '0.78rem', color: 'var(--game-muted)' }}>
                            {t('player_offer.suggested_wage', 'Lương đề xuất:')} <strong>{formatCompactCurrency(suggestedWage)}</strong>{!isLoan && minAcceptableWage ? (<> · <span style={{ color: proposedWage < minAcceptableWage ? 'var(--game-danger)' : 'var(--game-muted)', fontWeight: proposedWage < minAcceptableWage ? 700 : 500 }}>{t('player_offer.min_wage_short', 'Tối thiểu:')} <strong>{formatCompactCurrency(minAcceptableWage)}</strong></span></>) : null}
                          </span>
                        </div>

                        <NumberInput
                          min={0}
                          max={MAX_OFFER_VALUE}
                          step={1000}
                          value={proposedWage || ''}
                          onChange={(e) => setProposedWage(parseOfferValue(e.target.value))}
                          aria-label={t('player_offer.wage_label', 'Mức lương đề nghị (€/tuần):')}
                          suffix={t('player_modal.per_week', '/ tuần')}
                        />

                        {/* Nút chỉnh lương nhanh */}
                        <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={() => setProposedWage(suggestedWage)}
                          >
                            {t('player_offer.standard_wage_btn', 'Lương chuẩn')}
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={() => setProposedWage(Math.max(500, proposedWage - 1000))}
                          >
                            -€1,000
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={() => setProposedWage(clampOfferValue(proposedWage + 1000))}
                          >
                            +€1,000
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={() => setProposedWage(clampOfferValue(proposedWage + 5000))}
                          >
                            +€5,000
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* TỔNG KẾT & XÁC NHẬN GỬI ĐI */}
                  <div
                    style={{
                      marginTop: '1.5rem',
                      padding: '1.25rem 1.5rem',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, var(--game-input) 0%, var(--game-raised) 100%)',
                      border: '1px solid var(--game-line-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--game-muted)' }}>{t('player_offer.summary_cost', 'Tóm tắt chi phí giao dịch:')}</div>
                      <div style={{ display: 'flex', gap: '1.25rem', marginTop: '4px', flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }}>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--game-muted)' }}>{t('bids.fee', 'Phí chuyển nhượng:')} </span>
                          <strong style={{ fontSize: '0.95rem', color: isLoan ? 'var(--game-gold)' : 'var(--game-accent)', overflowWrap: 'anywhere' }}>
                            {isLoan ? t('player_offer.loan_zero', '€0 (Mượn)') : formatCompactCurrency(offerAmount)}
                          </strong>
                        </div>
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                          <span style={{ fontSize: '0.78rem', color: 'var(--game-muted)' }}>{t('player_offer.committed_wage_label', 'Lương cam kết:')} </span>
                          <strong style={{ fontSize: '0.95rem', color: 'var(--game-gold)', overflowWrap: 'anywhere' }}>
                            {formatCompactCurrency(proposedWage)} {t('player_modal.per_week', '/ tuần')}
                          </strong>
                        </div>
                        {cashBalance !== undefined && (
                        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                            <span style={{ fontSize: '0.78rem', color: 'var(--game-muted)' }}>{t('player_offer.budget_label', 'Ngân sách CLB:')} </span>
                            <strong style={{ fontSize: '0.95rem', color: cashBalance >= (isLoan ? 0 : offerAmount) ? 'var(--game-accent)' : 'var(--game-danger)' }}>
                              {formatCompactCurrency(cashBalance)}
                            </strong>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Cảnh báo không đủ ngân sách */}
                    {!isLoan && cashBalance !== undefined && offerAmount > cashBalance && (
                      <div
                        style={{
                          background: 'var(--game-danger-soft)',
                          border: '1px solid var(--game-danger-line)',
                          borderRadius: '8px',
                          padding: '0.65rem 0.85rem',
                          marginBottom: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          color: 'var(--game-danger)',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                        }}
                      >
                        <AlertCircle size={16} color="var(--game-danger)" />
                        <span>
                          {t('player_offer.budget_error', 'Ngân sách CLB (€{cash}) không đủ để trả phí chuyển nhượng (€{fee})! Vui lòng giảm mức giá đề nghị hoặc chọn hình thức mượn.').replace('{cash}', formatCompactCurrency(cashBalance).slice(1)).replace('{fee}', formatCompactCurrency(offerAmount).slice(1))}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={offerSubmitting}
                      onClick={handleSendOffer}
                      className="btn btn-primary"
                      style={{
                        padding: '0.75rem 1.75rem',
                        fontSize: '0.95rem',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
                      }}
                    >
                      {offerSubmitting ? (
                        <>
                          <div className="spinner" style={{ width: 16, height: 16 }} />
                          <span>{t('player_offer.sending', 'Đang gửi đề nghị...')}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={18} />
                          <span>{t('player_offer.confirm_send_btn', 'Xác Nhận Gửi Lời Đề Nghị')}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
  );
};
