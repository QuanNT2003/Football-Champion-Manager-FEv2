import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Coins, CreditCard, RefreshCw, Wallet } from 'lucide-react';
import { useTranslation } from '../i18n';
import { financesApi } from '../services/finances.service';
import { type FinancialAccount, type ShopItem } from '../types';
import { formatFinanceCash } from '../utils/financeMoney';
import { PLAYER_PROFILE_UPDATED } from '../services/player-edit.service';
import { publishClubBalance } from '../utils/financeEvents';
import './finances.css';

export function WalletView({ currentClubId, onRefreshBalance }: { currentClubId: string; onRefreshBalance: () => void | Promise<void> }) {
  const { t, language } = useTranslation();
  const [balance, setBalance] = useState<FinancialAccount | null>(null);
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ gold: number; cash: number } | null>(null);
  const [exchangeError, setExchangeError] = useState('');
  const [revision, setRevision] = useState(0);
  const submitting = useRef(false);
  const alive = useRef(true);
  const requestVersion = useRef(0);

  useEffect(() => {
    alive.current = true;
    let active = true;
    const version = ++requestVersion.current;
    Promise.all([financesApi.getBalance(currentClubId), financesApi.getShop()]).then(([account, packages]) => {
      if (active && version === requestVersion.current) { setError(false); setBalance(account); setItems(packages); publishClubBalance({ clubId: currentClubId, cash: account.cash_balance, gold: account.gold_balance }); }
    }).catch(() => { if (active && version === requestVersion.current) setError(true); }).finally(() => { if (active && version === requestVersion.current) setLoading(false); });
    return () => { active = false; alive.current = false; };
  }, [currentClubId, revision]);

  useEffect(() => {
    const reload = () => { if (!document.hidden && !submitting.current) { requestVersion.current++; setRevision(value => value + 1); } };
    const timer = window.setInterval(reload, 60000);
    window.addEventListener('focus', reload);
    window.addEventListener(PLAYER_PROFILE_UPDATED, reload);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', reload); window.removeEventListener(PLAYER_PROFILE_UPDATED, reload); };
  }, []);

  const buy = async (item: ShopItem) => {
    if (submitting.current || !balance || balance.gold_balance < item.gold_cost) return;
    submitting.current = true; requestVersion.current++; setBuying(item.id); setSuccess(null); setExchangeError('');
    try {
      const result = await financesApi.buyShopItem({ club_id: currentClubId, item_id: item.id });
      publishClubBalance({ clubId: currentClubId, cash: result.new_cash, gold: result.remaining_gold });
      if (!alive.current) return;
      void Promise.resolve(onRefreshBalance()).catch(() => undefined);
      setBalance(current => current ? { ...current, cash_balance: result.new_cash, gold_balance: result.remaining_gold } : current);
      setSuccess({ gold: result.gold_spent, cash: result.cash_received });
    } catch (failure: any) {
      if (alive.current) setExchangeError(failure?.response?.data?.message || t('finances.exchange_error'));
    } finally { submitting.current = false; if (alive.current) setBuying(null); }
  };

  return <div className="finance-workspace wallet-workspace">
    <header className="finance-header"><div><Link to="/finances" className="finance-back"><ArrowLeft size={16} />{t('finance.back')}</Link><h1>{t('wallet.title')}</h1><p>{t('wallet.subtitle')}</p></div>
      <button type="button" className="btn btn-outline" disabled={loading || !!buying} onClick={() => { setLoading(true); setError(false); setRevision(value => value + 1); }}><RefreshCw size={16} />{t('common.refresh')}</button>
    </header>
    {error && <p className="finance-alert" role="alert">{t('finance.load_error')}</p>}
    {loading && <p role="status">{t('common.loading')}</p>}
    <div className="finance-balance-grid">
      <section className="finance-balance-card"><span><Wallet size={18} />{t('finances.cash_balance')}</span><strong>{balance ? formatFinanceCash(balance.cash_balance, language) : '—'}</strong></section>
      <section className="finance-balance-card is-gold"><span><Coins size={18} />Gold</span><strong>{balance ? balance.gold_balance.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US') : '—'}</strong></section>
    </div>
    <section className="finance-panel wallet-topups"><div className="finance-panel-heading"><h2><CreditCard size={20} />{t('wallet.topup')}</h2><span className="finance-soon">{t('wallet.coming_soon')}</span></div>
      <p>{t('wallet.topup_disabled')}</p><div><button type="button" className="btn btn-outline" disabled>{t('wallet.topup_cash')}</button><button type="button" className="btn btn-outline" disabled>{t('wallet.topup_gold')}</button></div>
    </section>
    <section className="finance-panel"><div className="finance-panel-heading"><h2>{t('finances.exchange_title')}</h2></div>
      <p className="finance-panel-intro">{t('finances.exchange_hint')}</p>
      {success && <p className="finance-success" role="status">{t('finances.exchange_success', { gold: success.gold, cash: formatFinanceCash(success.cash, language) })}</p>}
      {exchangeError && <p className="finance-alert" role="alert">{exchangeError}</p>}
      {!loading && !error && !items.length && <p className="finance-empty">{t('finances.shop_empty')}</p>}
      <div className="wallet-package-grid">{items.map(item => <section className="wallet-package" key={item.id}>
        <h3>{item.name}</h3><div><span>{item.gold_cost.toLocaleString(language)} Gold</span><ArrowRight size={18} /><strong>{formatFinanceCash(Number(item.cash_reward), language)}</strong></div>
        <button type="button" className="btn btn-primary" disabled={loading || !!buying || !balance || balance.gold_balance < item.gold_cost} onClick={() => void buy(item)}>{t(buying === item.id ? 'finances.exchanging' : 'finances.exchange')}</button>
      </section>)}</div>
    </section>
  </div>;
}
