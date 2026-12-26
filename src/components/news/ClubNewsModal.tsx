import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ClubNews, ClubNewsReadStatus } from '../../types';
import { useClubNews } from './useClubNews';
import './ClubNewsModal.css';
import { getFacepackUrl } from '../../utils/formatters';
import { clubNewsCategory } from '../../utils/clubNewsCategory';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Bell,
  FileText,
  CheckCircle2,
  CheckCheck,
  List,
  ArrowRight,
} from 'lucide-react';
import { useTranslation } from '../../i18n';

interface ClubNewsModalProps {
  isOpen: boolean;
  clubId: string;
  onUnreadCountChange: (count: number) => void;
  onClose: () => void;
}

export const ClubNewsModal: React.FC<ClubNewsModalProps> = ({
  isOpen,
  clubId,
  onUnreadCountChange,
  onClose,
}) => {
  const { t, language } = useTranslation();
  const [activeTab, setActiveTab] = useState<'content' | 'list'>('list');
  const { data, selectedNews, loading, error, marking, readStatus, showNews, markAllRead, retry, changePage, changeReadStatus } = useClubNews(clubId, onUnreadCountChange);
  const newsList = data?.items ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 0;
  const activeIndex = newsList.findIndex(item => item.id === selectedNews?.id);
  const currentNews = selectedNews;
  const hasPrev = activeIndex > 0 && !loading && !marking;
  const hasNext = activeIndex < newsList.length - 1 && !loading && !marking;

  const openNews = (item: ClubNews) => {
    setActiveTab('content');
    void showNews(item);
  };

  if (!isOpen) return null;

  const handlePrev = () => {
    if (hasPrev) {
      openNews(newsList[activeIndex - 1]);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      openNews(newsList[activeIndex + 1]);
    }
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(language === 'en' ? 'en-US' : 'vi-VN', {
        timeZone: 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const lowerTitle = (currentNews?.title || '').toLowerCase();
  const category = clubNewsCategory(currentNews?.news_type, language);
  const isLoan = !category && (lowerTitle.includes('mượn') || lowerTitle.includes('loan'));
  const isTransfer = !category && (
    currentNews?.news_type === 'TRANSFER' ||
    lowerTitle.includes('chuyển nhượng') ||
    lowerTitle.includes('transfer') ||
    lowerTitle.includes('chiêu mộ') ||
    lowerTitle.includes('sign') ||
    lowerTitle.includes('tân binh'));

  const modalNode = (
    <div className="player-modal-overlay" onClick={onClose}>
      <div
        className="player-modal-dialog"
        style={{ maxWidth: '1080px', width: '95%' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar - Đồng bộ 100% với PlayerDetailModal & StaffDetailModal */}
        <div className="pm-topbar">
          <div className="pm-topbar-left">
            <button
              type="button"
              className="pm-nav-btn"
              disabled={!hasPrev || total <= 1}
              onClick={handlePrev}
              title={t('club_news.prev_tooltip', 'Thông báo trước')}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="pm-nav-btn"
              disabled={!hasNext || total <= 1}
              onClick={handleNext}
              title={t('club_news.next_tooltip', 'Thông báo tiếp theo')}
            >
              <ChevronRight size={20} />
            </button>

            <h2 className="pm-player-title">
              {currentNews ? currentNews.title : t('club_news.modal_title', 'Thông Báo Câu Lạc Bộ')}
            </h2>

            {currentNews && (
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  background: isLoan ? 'var(--game-gold-soft)' : isTransfer ? 'var(--game-accent-soft)' : 'var(--game-info-soft)',
                  border: `1.5px solid ${isLoan ? 'var(--game-gold-line)' : isTransfer ? 'var(--game-green-line)' : 'var(--game-info-line)'}`,
                  color: isLoan ? 'var(--game-gold)' : isTransfer ? 'var(--game-success)' : 'var(--game-info)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {category ? `${category.icon} ${category.label}` : isLoan
                  ? t('club_news.badge_loan', '🤝 Cho Mượn')
                  : isTransfer
                  ? t('club_news.badge_transfer', '🔄 Chuyển Nhượng')
                  : t('club_news.badge_contract', '📋 Hợp Đồng')}
              </span>
            )}

            {currentNews && activeIndex >= 0 && total > 1 && (
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--game-muted)' }}>
                ({(page - 1) * (data?.limit ?? 15) + activeIndex + 1} / {total})
              </span>
            )}
          </div>

          <button
            type="button"
            className="pm-close-btn"
            onClick={onClose}
            title={t('common.close', 'Đóng')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Profile Header Card - Đồng bộ cấu trúc chuẩn pm-header-card */}
        <div className="pm-header-card">
          {/* Avatar Container */}
          <div className="pm-avatar-container">
            <div className="pm-avatar-box">
              {currentNews?.thumbnail_url ? (
                <img
                  src={getFacepackUrl(currentNews.thumbnail_url)}
                  alt=""
                  className="pm-avatar-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="pm-avatar-placeholder" style={{ fontSize: '38px' }}>
                  {category?.icon || (isLoan ? '🤝' : isTransfer ? '⚽' : '📰')}
                </div>
              )}
            </div>
            {/* Jersey / Category Badge */}
            <div className="pm-jersey-badge" title={t('club_news.category_tooltip', 'Tin câu lạc bộ')}>
              <span className="pm-jersey-num">
                {category?.abbr || (isLoan
                  ? t('club_news.abbr_loan', 'M')
                  : isTransfer
                  ? t('club_news.abbr_transfer', 'CN')
                  : t('club_news.abbr_contract', 'HĐ'))}
              </span>
            </div>
          </div>

          {/* Column 1: Core Details */}
          <div className="pm-info-col">
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_category', 'Chuyên mục:')}</span>
              <span className="pm-value pm-val-bold" style={{ color: 'var(--game-accent)' }}>
                {category?.label || (currentNews
                  ? isLoan
                    ? t('club_news.category_loan', 'Hợp đồng cho mượn cầu thủ')
                    : isTransfer
                    ? t('club_news.category_transfer', 'Thương vụ chuyển nhượng')
                    : t('club_news.category_contract', 'Thông báo hợp đồng')
                  : t('club_news.category_general', 'Tin tức & Thông báo'))}
              </span>
            </div>
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_time', 'Thời gian:')}</span>
              <span className="pm-value pm-val-bold">
                {currentNews ? formatDate(currentNews.published_at) : t('club_news.time_today', 'Hôm nay')}
              </span>
            </div>
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_season', 'Mùa giải:')}</span>
              <span className="pm-value">
                {currentNews
                  ? t('club_news.season_val', { season: currentNews.season_id || 1 })
                  : t('club_news.season_current', 'Mùa hiện tại')}
              </span>
            </div>
          </div>

          {/* Column 2: Status & Verification */}
          <div className="pm-info-col">
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_verification', 'Xác thực:')}</span>
              <span
                className="pm-value pm-val-bold"
                style={{ color: 'var(--game-accent)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <CheckCircle2 size={15} style={{ color: 'var(--game-accent)' }} />
                <span>{t('club_news.verified_val', 'Ban Tổ Chức & CLB')}</span>
              </span>
            </div>
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_status', 'Tình trạng:')}</span>
              <span className="pm-value pm-val-bold" style={{ color: 'var(--game-ink)' }}>
                {currentNews
                  ? t(currentNews.is_read ? 'club_news.read' : 'club_news.unread')
                  : t('club_news.status_ready', 'Sẵn sàng')}
              </span>
            </div>
            <div className="pm-info-row">
              <span className="pm-label">{t('club_news.col_inbox', 'Hộp thư:')}</span>
              <span className="pm-value pm-val-bold" style={{ color: 'var(--game-text)' }}>
                {t('club_news.total_alerts', { total })}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs Bar - Đồng bộ thanh Tab chuẩn của Player/Staff Modal */}
        <div className="pm-tabs-bar">
          <button
            type="button"
            className={`pm-tab-btn ${activeTab === 'content' ? 'active' : ''}`}
            disabled={!currentNews}
            onClick={() => setActiveTab('content')}
          >
            <FileText size={15} />
            <span>{t('club_news.tab_detail', 'Nội Dung Chi Tiết')}</span>
          </button>
          <button
            type="button"
            className={`pm-tab-btn ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            <List size={15} />
            <span>{t('club_news.tab_all', { total })}</span>
          </button>
        </div>

        <div className="news-inbox-toolbar">
          <label>
            {t('club_news.filter_status')}
            <select value={readStatus} disabled={marking} onChange={event => {
              setActiveTab('list');
              changeReadStatus(event.target.value as ClubNewsReadStatus);
            }}>
              <option value="all">{t('club_news.filter_all')}</option>
              <option value="unread">{t('club_news.unread')}</option>
              <option value="read">{t('club_news.read')}</option>
            </select>
          </label>
          <div className="news-inbox-toolbar-actions">
            <span>{t('club_news.unread_count', { count: data?.unreadTotal ?? 0 })}</span>
            <button
              type="button"
              className="news-mark-all-btn"
              disabled={loading || marking || (data?.unreadTotal ?? 0) === 0}
              onClick={() => void markAllRead()}
            >
              <CheckCheck size={15} />
              <span>{t(marking ? 'club_news.marking_all' : 'club_news.mark_all_read')}</span>
            </button>
          </div>
          {currentNews && !currentNews.is_read && activeTab === 'content' && (
            <button type="button" className="pm-nav-btn" disabled={marking} onClick={() => void showNews(currentNews)}>
              {t('club_news.mark_read')}
            </button>
          )}
        </div>
        {loading && <p className="news-inbox-message" role="status">{t('club_news.loading')}</p>}
        {error && <div className="news-inbox-message" role="alert">
          {t(error === 'read' ? 'club_news.read_error' : 'club_news.load_error')}
          {error === 'load' && <button type="button" onClick={retry}>{t('club_news.retry')}</button>}
        </div>}

        {/* Modal Body Content */}
        {activeTab === 'content' ? (
          <div className="pm-body">
            {currentNews ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div
                  style={{
                    padding: '20px 24px',
                    background: 'var(--game-input)',
                    border: '1px solid var(--game-line)',
                    borderRadius: '10px',
                    fontSize: '0.95rem',
                    lineHeight: '1.8',
                    color: 'var(--game-ink)',
                    fontWeight: 500,
                  }}
                >
                  <p style={{ margin: 0, whiteSpace: 'pre-line' }}>
                    {currentNews.content || currentNews.title}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '12px 18px',
                    background: 'var(--game-accent-soft)',
                    border: '1px solid var(--game-green-line)',
                    borderRadius: '8px',
                    fontSize: '0.84rem',
                    color: 'var(--game-accent)',
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={18} style={{ color: 'var(--game-accent)', flexShrink: 0 }} />
                  <span>
                    {t(
                      'club_news.official_notice',
                      'Thông báo chính thức đã được xác nhận vào hồ sơ giải đấu và cơ sở dữ liệu đội hình của câu lạc bộ.'
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ padding: '56px 16px', textAlign: 'center', color: 'var(--game-muted)' }}>
                <Bell size={48} style={{ margin: '0 auto 14px auto', color: 'var(--game-dim)' }} />
                <p style={{ margin: 0, fontWeight: 700, fontSize: '1.05rem', color: 'var(--game-ink)' }}>
                  {t('club_news.no_news_title', 'Chưa có thông báo mới nào')}
                </p>
                <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: 'var(--game-muted)' }}>
                  {t(
                    'club_news.no_news_desc',
                    'Mọi sự kiện chuyển nhượng, mượn cầu thủ và cập nhật hợp đồng của đội bóng sẽ được gửi về đây.'
                  )}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="pm-body" style={{ padding: 0 }}>
            {newsList.length === 0 ? (
              <div style={{ padding: '56px 16px', textAlign: 'center', color: 'var(--game-muted)' }}>
                <p style={{ margin: 0, fontWeight: 600, color: 'var(--game-muted)' }}>
                  {!loading && !error ? t('club_news.empty_list', 'Chưa có thông báo nào trong danh sách.') : '—'}
                </p>
              </div>
            ) : (
              <table className="table-hud" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ width: '55px', textAlign: 'center' }}>{t('club_news.th_no', 'STT')}</th>
                    <th style={{ width: '140px' }}>{t('club_news.th_category', 'Phân Loại')}</th>
                    <th>{t('club_news.th_title', 'Tiêu Đề Bản Tin')}</th>
                    <th>{t('club_news.filter_status')}</th>
                    <th style={{ width: '160px', textAlign: 'center' }}>{t('club_news.th_time', 'Thời Gian')}</th>
                    <th style={{ width: '100px', textAlign: 'center' }}>{t('club_news.th_action', 'Thao Tác')}</th>
                  </tr>
                </thead>
                <tbody>
                  {newsList.map((item, idx) => {
                    const itemLower = (item.title || '').toLowerCase();
                    const itemCategory = clubNewsCategory(item.news_type, language);
                    const isItemLoan = !itemCategory && (itemLower.includes('mượn') || itemLower.includes('loan'));
                    const isItemTransfer = !itemCategory && (
                      item.news_type === 'TRANSFER' ||
                      itemLower.includes('chuyển nhượng') ||
                      itemLower.includes('transfer') ||
                      itemLower.includes('chiêu mộ') ||
                      itemLower.includes('sign') ||
                      itemLower.includes('tân binh'));
                    const isSelected = idx === activeIndex;

                    return (
                      <tr
                        key={item.id}
                        style={{
                          cursor: loading || marking ? 'wait' : 'pointer',
                          background: isSelected ? 'var(--game-accent-soft)' : undefined,
                        }}
                        onClick={() => {
                          if (!loading && !marking) openNews(item);
                        }}
                      >
                        <td style={{ textAlign: 'center', color: 'var(--game-muted)', fontWeight: isSelected ? 700 : undefined }}>
                          {(page - 1) * (data?.limit ?? 15) + idx + 1}
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: isItemLoan ? 'var(--game-gold-soft)' : isItemTransfer ? 'var(--game-accent-soft)' : 'var(--game-info-soft)',
                              color: isItemLoan ? 'var(--game-gold)' : isItemTransfer ? 'var(--game-success)' : 'var(--game-info)',
                            }}
                          >
                            {itemCategory?.label || (isItemLoan
                              ? t('club_news.table_badge_loan', 'Cho Mượn')
                              : isItemTransfer
                              ? t('club_news.table_badge_transfer', 'Chuyển Nhượng')
                              : t('club_news.table_badge_contract', 'Hợp Đồng'))}
                          </span>
                        </td>
                        <td style={{ color: 'var(--game-ink)', fontWeight: !item.is_read ? 700 : 500 }}>
                          {item.title}
                        </td>
                        <td><span className={`news-read-status ${item.is_read ? 'is-read' : ''}`}>{t(item.is_read ? 'club_news.read' : 'club_news.unread')}</span></td>
                        <td style={{ textAlign: 'center', color: 'var(--game-muted)', fontSize: '0.78rem' }}>
                          {formatDate(item.published_at)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            disabled={loading || marking}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              color: 'var(--game-accent)',
                              background: 'var(--game-accent-soft)',
                              border: '1px solid var(--game-green-line)',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              openNews(item);
                            }}
                          >
                            <span>{t('club_news.btn_view', 'Xem')}</span>
                            <ArrowRight size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
        {activeTab === 'list' && <nav className="news-inbox-pagination" aria-label={t('club_news.pagination')}>
          <button type="button" className="pm-nav-btn" disabled={loading || marking || page <= 1} onClick={() => changePage(page - 1)} aria-label={t('club_news.prev_page')}>
            <ChevronLeft size={18} />
          </button>
          <span>{t('club_news.page_info', { page, totalPages: Math.max(1, totalPages), total })}</span>
          <button type="button" className="pm-nav-btn" disabled={loading || marking || page >= totalPages} onClick={() => changePage(page + 1)} aria-label={t('club_news.next_page')}>
            <ChevronRight size={18} />
          </button>
        </nav>}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
