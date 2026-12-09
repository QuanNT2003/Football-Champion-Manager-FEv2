import { useEffect, useRef, useState } from 'react';
import { Coins, Handshake, RefreshCw, Wallet } from 'lucide-react';
import { useTranslation } from '../i18n';
import { financesApi, type FinanceSeasonReport } from '../services/finances.service';
import { sponsorshipsApi, type SponsorshipSummary } from '../services/sponsorships.service';
import { SponsorList } from './SponsorList';
import { SponsorsModal } from './SponsorsModal';
import { FinanceLedger } from './finance/FinanceLedger';
import { formatFinanceCash, formatFinanceTimestamp } from '../utils/financeMoney';
import { PLAYER_PROFILE_UPDATED } from '../services/player-edit.service';
import { publishClubBalance } from '../utils/financeEvents';
import './finances.css';

interface FinancesViewProps { currentClubId: string; onRefreshBalance: () => void | Promise<void> }

export function FinancesView({ currentClubId, onRefreshBalance }: FinancesViewProps) {
  const { t, language } = useTranslation();
  const [tab, setTab] = useState<'overview' | 'ledger'>('overview');
  const [report, setReport] = useState<FinanceSeasonReport | null>(null);
  const [sponsorships, setSponsorships] = useState<SponsorshipSummary | null>(null);
  const [sponsorsOpen, setSponsorsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const requestVersion = useRef(0);
  const money = (value: number) => formatFinanceCash(value, language);

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;
    Promise.all([financesApi.getSeasonReport(currentClubId), sponsorshipsApi.get(currentClubId).catch(() => null)])
      .then(([finance, sponsors]) => { if (active && version === requestVersion.current) { setError(false); setReport(finance); setSponsorships(sponsors); publishClubBalance({ clubId: currentClubId, ...finance.balance }); } })
      .catch(() => { if (active && version === requestVersion.current) setError(true); })
      .finally(() => { if (active && version === requestVersion.current) setLoading(false); });
    return () => { active = false; };
  }, [currentClubId, revision]);

  useEffect(() => {
    const reload = () => { if (!document.hidden) { requestVersion.current++; setRevision(value => value + 1); } };
    const timer = window.setInterval(reload, 60000);
    window.addEventListener('focus', reload);
    window.addEventListener(PLAYER_PROFILE_UPDATED, reload);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', reload); window.removeEventListener(PLAYER_PROFILE_UPDATED, reload); };
  }, []);

  const refresh = () => { requestVersion.current++; setLoading(true); setError(false); setRevision(value => value + 1); };
  const current = report?.clubId === currentClubId ? report : null;

  return <div className="finance-workspace">
    <header className="finance-header"><div><h1>{t('finances.title')}</h1><p>{current ? t('finance.season_context', { season: current.season.number, day: current.season.currentDay, total: current.season.totalDays }) : t('finance.subtitle')}</p></div>
      <button type="button" className="btn btn-outline" disabled={loading} onClick={refresh}><RefreshCw size={16} />{t('common.refresh')}</button>
    </header>
    <div className="finance-tabs" role="tablist" aria-label={t('finances.title')}>
      <button type="button" role="tab" id="finance-overview-tab" aria-selected={tab === 'overview'} aria-controls="finance-overview" onClick={() => setTab('overview')}>{t('finance.overview')}</button>
      <button type="button" role="tab" id="finance-ledger-tab" aria-selected={tab === 'ledger'} aria-controls="finance-ledger" onClick={() => setTab('ledger')}>{t('finance.ledger')}</button>
    </div>
    {loading && <p role="status">{t('common.loading')}</p>}
    {error && <p className="finance-alert" role="alert">{t('finance.load_error')}</p>}
    {current && tab === 'overview' && <div id="finance-overview" role="tabpanel" aria-labelledby="finance-overview-tab" className="finance-overview">
      <div className="finance-balance-grid">
        <section className="finance-balance-card"><span><Wallet size={18} />{t('finances.cash_balance')}</span><strong className={current.balance.cash < 0 ? 'finance-negative' : ''}>{money(current.balance.cash)}</strong><small>{t('finances.cash_hint')}</small></section>
        <section className="finance-balance-card is-gold"><span><Coins size={18} />Gold</span><strong>{current.balance.gold.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}</strong><small>{t('finances.gold_hint')}</small></section>
        <section className="finance-balance-card"><span>{t('finance.weekly_total')}</span><strong>{money(current.weeklyCosts.total)}</strong><small>{t('finance.next_charge', { date: formatFinanceTimestamp(current.weeklyCosts.nextChargeAt, language) })}</small></section>
      </div>
      <section className="finance-panel"><div className="finance-panel-heading"><h2>{t('finance.weekly_costs')}</h2><span>{t('finance.every_seven_days')}</span></div>
        <dl className="finance-cost-breakdown">
          <div><dt>{t('finance.category_players')}</dt><dd>{money(current.weeklyCosts.playerWages)}</dd></div>
          <div><dt>{t('finance.category_staff')}</dt><dd>{money(current.weeklyCosts.staffWages)}</dd></div>
          <div><dt>{t('finance.category_maintenance')}</dt><dd>{money(current.weeklyCosts.maintenance)}</dd></div>
          {current.weeklyCosts.facilities.map(facility => <div className="finance-facility-cost" key={facility.id}><dt>{facility.name} · {t('finance.level', { level: facility.level })}</dt><dd>{money(facility.weeklyCost)}</dd></div>)}
          <div><dt>{t('finance.category_stadium')}</dt><dd>{money(current.weeklyCosts.stadiumMaintenance)}</dd></div>
          <div className="finance-cost-total"><dt>{t('finance.weekly_total')}</dt><dd>{money(current.weeklyCosts.total)}</dd></div>
        </dl>
      </section>
      <section className="finance-panel"><div className="finance-panel-heading"><h2><Handshake size={20} />{t('sponsors.current')}</h2><button type="button" className="btn btn-primary" onClick={() => setSponsorsOpen(true)}>{t('finance.receive_sponsor')}</button></div>
        {sponsorships ? <><p className="finance-panel-intro">{t('finance.sponsor_summary', { count: sponsorships.signed_count, max: sponsorships.max_contracts, income: money(sponsorships.total_income) })}</p>
          {sponsorships.contracts.length ? <div className="finance-table-scroll"><SponsorList sponsors={sponsorships.contracts} /></div> : <p className="finance-empty">{t('sponsors.no_contracts')}</p>}
        </> : <p className="finance-empty" role="alert">{t('sponsors.load_error')}</p>}
      </section>
    </div>}
    {current && tab === 'ledger' && <div id="finance-ledger" role="tabpanel" aria-labelledby="finance-ledger-tab"><FinanceLedger key={current.season.id} report={current} /></div>}
    {sponsorsOpen && <SponsorsModal key={currentClubId} clubId={currentClubId} onClose={() => setSponsorsOpen(false)} onSigned={updated => { setSponsorships(updated); refresh(); void Promise.resolve(onRefreshBalance()).catch(() => undefined); }} />}
  </div>;
}
