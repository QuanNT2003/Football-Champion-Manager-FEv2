import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Binoculars, CheckCircle2, Clock3, Loader2, LockKeyhole, Search, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import { useTranslation } from '../i18n';
import { scoutingApi, type ScoutingOverview, type ScoutingScope } from '../services/scouting.service';
import { transfersApi, type FilterOptionsResponse } from '../services/transfers.service';
import { PlayerSkillFilterModal, type SkillFilterValues } from './transfers/PlayerSkillFilterModal';
import type { Player } from '../types';
import { formatCurrency } from '../utils/formatters';
import './ScoutingView.css';

export function ScoutingView({ clubId, onSelectPlayer }: { clubId: string; onSelectPlayer: (player: Player) => void }) {
  const { t, language } = useTranslation();
  const [data, setData] = useState<ScoutingOverview | null>(null);
  const [options, setOptions] = useState<FilterOptionsResponse | null>(null);
  const [filters, setFilters] = useState<SkillFilterValues>({ attributes: {} });
  const [styleId, setStyleId] = useState('');
  const [scope, setScope] = useState<ScoutingScope>('ALL');
  const [staffId, setStaffId] = useState('');
  const [search, setSearch] = useState('');
  const [maxWage, setMaxWage] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(Date.now());
  const busy = useRef(false);
  const revision = useRef(0);
  const offset = useRef(0);
  const alive = useRef(true);
  const errorText = (err: unknown) => {
    const message = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
    return Array.isArray(message) ? message.join(', ') : message || t('scouting.loadError');
  };
  const accept = (value: ScoutingOverview) => {
    offset.current = Date.parse(value.serverTime) - Date.now();
    setNow(Date.now() + offset.current);
    setData(value);
    setStaffId(current => value.scouts.some(s => s.id === current) ? current : value.scouts[0]?.id ?? '');
  };
  useEffect(() => {
    alive.current = true;
    const controller = new AbortController();
    let refreshing = false;
    const refresh = async () => {
      if (refreshing || busy.current || controller.signal.aborted) return;
      refreshing = true;
      const version = revision.current;
      try {
        const value = await scoutingApi.overview(clubId, page, controller.signal);
        if (!controller.signal.aborted && version === revision.current) { accept(value); setError(''); }
      } catch (err) { if (!controller.signal.aborted && version === revision.current) setError(errorText(err)); }
      finally { refreshing = false; if (!controller.signal.aborted) setLoading(false); }
    };
    void refresh();
    const foreground = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(foreground, 30000);
    const ticker = window.setInterval(() => setNow(Date.now() + offset.current), 1000);
    window.addEventListener('focus', foreground);
    document.addEventListener('visibilitychange', foreground);
    return () => { alive.current = false; controller.abort(); window.clearInterval(timer); window.clearInterval(ticker); window.removeEventListener('focus', foreground); document.removeEventListener('visibilitychange', foreground); };
  // Language changes should not reset the search.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubId, page, retry]);
  useEffect(() => {
    let active = true;
    transfersApi.getFilterOptions().then(value => { if (active) setOptions(value); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const date = (value: string) => new Date(value).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-GB');
  const remaining = (until: string) => {
    const hours = Math.max(0, Math.ceil((Date.parse(until) - now) / 3600000));
    return hours >= 24 ? `${Math.floor(hours / 24)} ${t('scouting.days')} ${hours % 24} ${t('scouting.hours')}` : `${hours} ${t('scouting.hours')}`;
  };
  const start = async () => {
    if (busy.current || !data || data.active || !staffId) return;
    busy.current = true; revision.current++; setSubmitting(true); setError('');
    try {
      await scoutingApi.start(clubId, staffId, { ...filters, styleId: styleId ? Number(styleId) : undefined, status: scope, search: search.trim() || undefined, maxWage: maxWage === '' ? undefined : Number(maxWage) });
      const value = await scoutingApi.overview(clubId, page);
      if (alive.current) accept(value);
    } catch (err) { if (alive.current) setError(errorText(err)); }
    finally { busy.current = false; if (alive.current) setSubmitting(false); }
  };
  const scout = data?.scouts.find(s => s.id === staffId);
  const filterCount = Object.keys(filters.attributes).length + Number(Boolean(styleId)) + Object.entries(filters).filter(([key, value]) => !['attributes', 'status'].includes(key) && value != null && value !== '' && value !== 'ALL').length;
  const selectedStyle = data?.playStyles.find(style => String(style.id) === styleId);
  const active = data?.active;
  const progress = active ? Math.min(100, Math.max(0, (now - Date.parse(active.startedAt)) / (Date.parse(active.completesAt) - Date.parse(active.startedAt)) * 100)) : 0;

  return <div className="scouting-view">
    <header className="scouting-heading"><div><span className="scouting-eyebrow"><Binoculars size={15} /> {t('scouting.network')}</span><h2>{t('scouting.title')}</h2><p>{t('scouting.subtitle')}</p></div><Link className="scouting-button" to="/facilities">{t('scouting.upgrade')}</Link></header>
    {error && <div className="scouting-error" role="alert">{error} <button className="scouting-button" onClick={() => { setLoading(true); setRetry(x => x + 1); }}>{t('scouting.retry')}</button></div>}
    {loading && !data ? <p role="status"><Loader2 className="animate-spin" size={20} /> {t('common.loading')}</p> : data && <>
      <div className="scouting-stats">
        <div><span>{t('scouting.centre')}</span><strong>{data.rules.level}<small> / 10</small></strong></div>
        <div><span>{t('scouting.duration')}</span><strong>{Math.floor(data.rules.durationHours / 24)}<small> {t('scouting.days')}{data.rules.durationHours % 24 > 0 && ` ${data.rules.durationHours % 24} ${t('scouting.hours')}`}</small></strong></div>
        <div><span>{t('scouting.capacity')}</span><strong>{data.rules.playerCount}<small> {t('scouting.players')}</small></strong></div>
        <div><span>{t('scouting.reach')}</span><strong>{data.rules.maxOvr}<small> OVR</small></strong><small>{t('scouting.wageCeiling')}: {formatCurrency(data.rules.maxWage)} / {t('scouting.week')}</small></div>
      </div>
      <section className="scouting-panel" aria-labelledby="scouting-search-heading">
        <div className="scouting-section-heading"><h3 id="scouting-search-heading"><Search size={19} /> {t('scouting.searchArea')}</h3><span>{t('scouting.globalScope')}</span></div>
        {active ? <div className="scouting-active" role="status"><div><Clock3 size={22} /><div><strong>{t('scouting.inProgress')}</strong><p>{active.staffName} · {t('scouting.centre')} {active.level} · {active.playerCount} {t('scouting.players')} · {active.suitabilityChance}% {t('scouting.matchChance')}</p></div></div><progress value={progress} max={100} /><p>{t('scouting.completes')}: {date(active.completesAt)} · {remaining(active.completesAt)}</p><p>{progress >= 100 ? t('scouting.finalizing') : t('scouting.snapshotNote')}</p></div> : <>
          <div className="scouting-form">
            <label>{t('scouting.scout')}<select value={staffId} onChange={e => setStaffId(e.target.value)} disabled={submitting}><option value="">{t('scouting.chooseScout')}</option>{data.scouts.map(s => <option key={s.id} value={s.id}>{s.name} · {s.suitabilityChance}%</option>)}</select></label>
            <label>{t('scouting.marketScope')}<select value={scope} onChange={e => setScope(e.target.value as ScoutingScope)} disabled={submitting}>{(['ALL', 'UNLISTED', 'TRANSFER', 'LOAN', 'FREE'] as const).map(s => <option key={s} value={s}>{t(`scouting.scope_${s}`)}</option>)}</select></label>
            <label>{t('scouting.nameSearch')}<input maxLength={100} value={search} onChange={e => setSearch(e.target.value)} disabled={submitting} placeholder={t('scouting.optional')} /></label>
            <label>{t('scouting.maxWage')}<input type="number" min={0} max={data.rules.maxWage} step={1} value={maxWage} onChange={e => setMaxWage(e.target.value)} disabled={submitting} placeholder={String(data.rules.maxWage)} /></label>
          </div>
          {!data.scouts.length && <p className="scouting-note">{t('scouting.noScouts')} <Link to="/transfers?tab=staff">{t('scouting.hireScout')}</Link></p>}
          <div className="scouting-filter-summary"><span>{t('scouting.criteria')}: {filters.position && filters.position !== 'ALL' ? filters.position : t('scouting.anyPosition')} · {filters.minAge ?? '—'}–{filters.maxAge ?? '—'} {t('scouting.age')} · OVR {filters.minOvr ?? '—'}–{filters.maxOvr ?? '—'} · {formatCurrency(filters.minPrice ?? 0)}–{filters.maxPrice != null ? formatCurrency(filters.maxPrice) : '∞'}{selectedStyle && ` · ${t('scouting.playStyle')}: ${language === 'vi' ? selectedStyle.name_vi : selectedStyle.name}`}</span><button className="scouting-button" onClick={() => setFilterOpen(true)} disabled={submitting}><SlidersHorizontal size={16} />{t('scouting.filters')} {filterCount > 0 && `(${filterCount})`}</button></div>
          <div className="scouting-coach"><h4><Sparkles size={16} />{t('scouting.coachAdvice')}</h4>{!data.recommendation.coach ? <p>{t('scouting.noCoach')}</p> : <><p>{data.recommendation.coach} {data.recommendation.formation && `· ${data.recommendation.formation}`} · {t('scouting.depthNote')}</p><div className="scouting-needs">{data.recommendation.needs.map(need => <button className="scouting-button scouting-need" key={need.position} disabled={submitting} onClick={() => setFilters({ attributes: {}, position: need.position, minOvr: Math.min(data.rules.maxOvr, need.minOvr), maxAge: 27 })}><span><strong>{need.position}</strong> {need.available}/{need.required} · {t('scouting.need')} {need.deficit}</span>{need.roleSuggestions.length > 0 && <small>{t('tactics_roles.style')}: {need.roleSuggestions.map(role => t(`player_status.role_${role}`, role)).join(' / ')}</small>}</button>)}</div>{data.recommendation.needs.length === 0 && <p>{t('scouting.noNeeds')}</p>}</>}</div>
          <div className="scouting-start"><p>{scout && <strong>{scout.suitabilityChance}% {t('scouting.matchChance')}. </strong>}{t('scouting.mismatchNote')}</p><button className="scouting-button scouting-primary" disabled={!staffId || submitting} onClick={() => void start()}>{submitting ? <Loader2 size={17} className="animate-spin" /> : <Binoculars size={17} />}{t('scouting.start')}</button></div>
        </>}
      </section>
      <section className="scouting-panel" aria-labelledby="scouting-results-heading"><div className="scouting-section-heading"><div><h3 id="scouting-results-heading"><Users size={19} />{t('scouting.results')}</h3><p>{t('scouting.accessNote')}</p></div><span>{data.total} {t('scouting.reports')}</span></div>
        {data.lastCompleted?.count === 0 && <p className="scouting-note">{t('scouting.noCandidates')}</p>}
        {!data.reports.length ? <div className="scouting-empty"><Binoculars size={34} /><h4>{t('scouting.empty')}</h4><p>{t('scouting.emptyHint')}</p></div> : <div className="scouting-table-scroll"><table><thead><tr>{['player', 'quality', 'value', 'suitability', 'access'].map(key => <th key={key}>{t(`scouting.${key}`)}</th>)}</tr></thead><tbody>{data.reports.map(report => {
          const unlocked = report.expiresAt != null && Date.parse(report.expiresAt) > now;
          return <tr key={report.id}><td><button className="scouting-player" onClick={() => onSelectPlayer(report.player)}>{report.player.name}</button><small>{report.player.position?.code} · {report.player.age} {t('scouting.age')} · {report.player.nationality as string}</small><small>{report.player.club?.name ?? t('scouting.scope_FREE')}</small></td><td><strong className="scouting-ovr">{report.player.ovr}</strong></td><td>{formatCurrency(report.player.market_value)}</td><td><span className={report.suitable ? 'scouting-match' : 'scouting-miss'}>{report.suitable ? <CheckCircle2 size={14} /> : <Search size={14} />}{t(report.suitable ? 'scouting.matched' : 'scouting.unmatched')}</span><small>{date(report.completedAt)}</small></td><td><span className={unlocked ? 'scouting-match' : 'scouting-locked'}>{unlocked ? <Clock3 size={14} /> : <LockKeyhole size={14} />}{unlocked ? remaining(report.expiresAt!) : t('scouting.expired')}</span><small>{report.expiresAt && date(report.expiresAt)}</small><button className="scouting-button" onClick={() => onSelectPlayer(report.player)}>{t('scouting.viewPlayer')}</button></td></tr>;
        })}</tbody></table></div>}
        {data.totalPages > 1 && <nav className="scouting-pagination" aria-label={t('scouting.results')}><button className="scouting-button" disabled={page === 1 || loading || submitting} onClick={() => { setLoading(true); setPage(p => p - 1); }}>{t('scouting.previous')}</button><span>{page} / {data.totalPages}</span><button className="scouting-button" disabled={page >= data.totalPages || loading || submitting} onClick={() => { setLoading(true); setPage(p => p + 1); }}>{t('scouting.next')}</button></nav>}
      </section>
    </>}
    <PlayerSkillFilterModal isOpen={filterOpen} onClose={() => setFilterOpen(false)} filterOptions={options} currentValues={filters} hideStatus styleOptions={data?.playStyles} currentStyleId={styleId} onStyleApply={setStyleId} onApply={value => { setFilters(value); setFilterOpen(false); }} onReset={() => { setFilters({ attributes: {} }); setStyleId(''); }} />
  </div>;
}
