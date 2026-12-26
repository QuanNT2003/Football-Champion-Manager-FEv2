import { useState } from 'react';
import { useTranslation } from '../../i18n';
import { type FinanceEntry, type FinanceSeasonReport } from '../../services/finances.service';
import { localizeSponsorshipDescription } from '../../utils/sponsorshipLocalization';
import { formatFinanceCash, formatFinanceDate, formatFinanceTimestamp } from '../../utils/financeMoney';

const categoryKeys: Record<string, string> = {
  TRANSFER_FEE: 'finance.category_transfer', INFRASTRUCTURE: 'finance.category_infrastructure', MATCHDAY: 'finance.category_matchday',
  SPONSORSHIP: 'finance.category_sponsor', CURRENCY_EXCHANGE: 'finance.category_exchange', PLAYER_EDIT: 'finance.category_player_edit',
  SEASON_REWARDS: 'finance.category_prize', CONTINENTAL_CUP_PRIZE: 'finance.category_prize', DAILY_GRANT: 'finance.category_grant',
  PLAYER_WAGES: 'finance.category_players', STAFF_WAGES: 'finance.category_staff', FACILITY_MAINTENANCE: 'finance.category_maintenance',
  STADIUM_MAINTENANCE: 'finance.category_stadium',
  STAFF_TRAINING: 'finance.category_staff_training',
};

export function FinanceLedger({ report }: { report: FinanceSeasonReport }) {
  const { t, language } = useTranslation();
  const [weekId, setWeekId] = useState(report.currentWeek);
  const [currency, setCurrency] = useState<'CASH' | 'GOLD'>('CASH');
  const week = report.weeks.find(row => row.id === weekId) ?? report.weeks.find(row => row.id === report.currentWeek) ?? report.weeks[0];
  const key = currency === 'CASH' ? 'cash' : 'gold';
  const money = (value: number) => currency === 'GOLD' ? `${value.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} Gold` : formatFinanceCash(value, language);
  const entries = week.entries.filter(entry => entry.currency === currency);
  const list = (rows: FinanceEntry[], income: boolean) => <section className="finance-panel">
    <div className="finance-panel-heading"><h3>{t(income ? 'finance.income' : 'finance.expenses')}</h3><strong className={income ? 'finance-positive' : 'finance-negative'}>{income ? '+' : '−'}{money(income ? week.income[key] : week.expense[key])}</strong></div>
    {!rows.length ? <p className="finance-empty">{t('finance.no_entries')}</p> : <ul className="finance-entry-list">
      {rows.map(entry => <li key={entry.id}>
        <div><strong>{categoryKeys[entry.category] ? t(categoryKeys[entry.category]) : entry.type}</strong>
          {entry.description && <p>{entry.type === 'SPONSORSHIP' ? localizeSponsorshipDescription(entry.description, language) : ['PLAYER_WAGES', 'STAFF_WAGES', 'FACILITY_MAINTENANCE', 'STADIUM_MAINTENANCE'].includes(entry.type) ? t('finance.weekly_settlement') : entry.description}</p>}
          <small>{formatFinanceTimestamp(entry.date, language)}</small>
        </div>
        <strong className={income ? 'finance-positive' : 'finance-negative'}>{income ? '+' : '−'}{money(Math.abs(entry.amount))}</strong>
      </li>)}
    </ul>}
  </section>;

  return <div className="finance-ledger-view">
    <div className="finance-controls">
      <label>{t('finance.week')}<select value={week.id} onChange={event => setWeekId(event.target.value)}>
        {report.weeks.map(row => <option key={row.id} value={row.id}>{t('finance.week_range', { from: formatFinanceDate(row.startDate, language), to: formatFinanceDate(row.endDate, language) })}</option>)}
      </select></label>
      <label>{t('finance.currency')}<select value={currency} onChange={event => setCurrency(event.target.value as typeof currency)}><option value="CASH">CASH (€)</option><option value="GOLD">Gold</option></select></label>
      <span>{t('finance.season_only', { season: report.season.number })}</span>
    </div>
    <div className="finance-week-equation" aria-label={t('finance.reconciliation')}>
      <div><span>{t('finance.opening')}</span><strong>{money(week.opening[key])}</strong></div><b>+</b>
      <div><span>{t('finance.income')}</span><strong className="finance-positive">{money(week.income[key])}</strong></div><b>−</b>
      <div><span>{t('finance.expenses')}</span><strong className="finance-negative">{money(week.expense[key])}</strong></div><b>=</b>
      <div><span>{t('finance.closing')}</span><strong>{money(week.closing[key])}</strong></div>
    </div>
    <div className="finance-cashflow-columns">
      {list(entries.filter(entry => entry.amount >= 0), true)}
      {list(entries.filter(entry => entry.amount < 0), false)}
    </div>
    <p className="finance-note">{t('finance.carry_note')}</p>
    <div className="finance-current-balance"><span>{t('finance.current_balance')}</span><strong>{money(report.balance[key])}</strong></div>
  </div>;
}
