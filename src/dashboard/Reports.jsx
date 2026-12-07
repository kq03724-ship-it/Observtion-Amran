import { useMemo } from 'react';
import { STATES } from './i18n.js';
import { findingDay } from './stats.js';
import { exportCsv } from './csv.js';
import Icon from '../components/Icon.jsx';
import Reveal from '../components/Reveal.jsx';
import { ReportRow } from './Overview.jsx';

export const NO_FILTER = { tab: '', q: '', type: '', site: '', from: '', to: '' };

export default function Reports({ reports, files, f, setF, t, word, lang, onOpen }) {
  const setFilter = (k, v) => setF(x => ({ ...x, [k]: v }));
  const types = useMemo(() => [...new Set(reports.map(r => r.type).filter(Boolean))].sort(), [reports]);
  const siteNames = useMemo(() => [...new Set(reports.map(r => r.site?.name).filter(Boolean))].sort(), [reports]);
  const n = v => reports.filter(r => r.status === v).length;

  const rows = useMemo(() => {
    const needle = f.q.trim().toLowerCase();
    return reports.filter(r => {
      const day = findingDay(r);
      return (!f.tab || r.status === f.tab) && (!f.type || r.type === f.type) && (!f.site || r.site?.name === f.site) &&
        (!f.from || day >= f.from) && (!f.to || day <= f.to) &&
        (!needle || `${r.ref} ${r.location} ${r.description} ${r.reporter_name} ${r.site?.name}`.toLowerCase().includes(needle));
    });
  }, [reports, f]);
  const filtered = Object.entries(f).some(([k, v]) => k !== 'tab' && v);

  return (
    <Reveal as="section" className="board" y={12}>
      <div className="board-head">
        <h3>{t('allReports')}</h3>
        <button type="button" className="btn primary sm" onClick={() => exportCsv(rows, lang, word)}><Icon name="down" />{t('excel')}</button>
      </div>
      <div className="tabs" role="tablist" aria-label={t('status')}>
        {['', ...STATES].map(v => (
          <button type="button" role="tab" aria-selected={v === f.tab} key={v} className={`tab${v === f.tab ? ' on' : ''}`} onClick={() => setFilter('tab', v)}>
            {v ? word('states', v) : t('all')}<small>{v ? n(v) : reports.length}</small>
          </button>
        ))}
      </div>
      <div className="filters">
        <label className="search"><Icon name="search" /><input type="search" placeholder={t('search')} aria-label={t('search')} value={f.q} onChange={e => setFilter('q', e.target.value)} /></label>
        <select aria-label={t('allTypes')} value={f.type} onChange={e => setFilter('type', e.target.value)}>
          <option value="">{t('allTypes')}</option>
          {types.map(v => <option key={v} value={v}>{word('types', v)}</option>)}
        </select>
        <select aria-label={t('allSites')} value={f.site} onChange={e => setFilter('site', e.target.value)}>
          <option value="">{t('allSites')}</option>
          {siteNames.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <label className="dt"><span>{t('from')}</span><input type="date" value={f.from} max={f.to || undefined} onChange={e => setFilter('from', e.target.value)} /></label>
        <label className="dt"><span>{t('to')}</span><input type="date" value={f.to} min={f.from || undefined} onChange={e => setFilter('to', e.target.value)} /></label>
        {filtered && <button type="button" className="btn ghost light" onClick={() => setF(x => ({ ...NO_FILTER, tab: x.tab }))}>{t('clear')}</button>}
      </div>
      <p className="count-line" aria-live="polite">{t('shown')} {rows.length} {t('of')} {reports.length} {t('reports')}</p>
      <div className="list">
        {rows.map(r => <ReportRow key={r.id} r={r} t={t} word={word} lang={lang} onOpen={onOpen} files={files[r.id]?.length || 0} />)}
      </div>
      {rows.length === 0 && <img className="illus" src="./illustrations/empty-observations.svg" alt="" width="220" height="165" />}
      {rows.length === 0 && <p className="empty">{reports.length ? t('noMatch') : t('empty')}</p>}
    </Reveal>
  );
}
