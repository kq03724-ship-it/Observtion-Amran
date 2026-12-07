import { useMemo, useState } from 'react';
import { Card, Columns, Bars } from './charts.jsx';
import { summarize, findingDay, ageDays } from './stats.js';
import { DONE } from './i18n.js';
import { fmtDate } from '../lib/lang';
import Reveal from '../components/Reveal.jsx';
import { RiskMatrix } from './RiskMatrix.jsx';

const RANGES = [3, 6, 12];
const STATE_COLOR = { New: '--amber', 'Under Review': '--purple', 'Action Assigned': '--purple', Closed: '--green', Rejected: '--gray' };

export default function AnalyticsPage({ reports, actions, t, word, lang, onOpen, goto }) {
  const [months, setMonths] = useState(6);
  const [site, setSite] = useState('');
  const sites = useMemo(() => [...new Set(reports.map(r => r.site?.name).filter(Boolean))].sort(), [reports]);
  const scoped = useMemo(() => {
    const from = new Date(); from.setMonth(from.getMonth() - (months - 1), 1);
    const start = from.toISOString().slice(0, 7);
    return reports.filter(r => r.created_at.slice(0, 7) >= start && (!site || r.site?.name === site));
  }, [reports, months, site]);
  const scopedIds = useMemo(() => new Set(scoped.map(r => r.id)), [scoped]);
  const s = useMemo(() => summarize(scoped, lang, months, actions.filter(a => scopedIds.has(a.observation_id))), [scoped, lang, months, actions, scopedIds]);
  const series = [{ key: 'unsafe', color: '--red', label: t('unsafe') }, { key: 'safe', color: '--blue-500', label: t('safe') }, { key: 'other', color: '--gray', label: t('other') }];
  const buckets = t('buckets');

  return (
    <>
      <Reveal className="scope" y={10}>
        <div className="seg" role="group" aria-label={t('period')}>
          {RANGES.map(m => <button type="button" key={m} aria-pressed={m === months} className={m === months ? 'on' : ''} onClick={() => setMonths(m)}>{m} {t('months')}</button>)}
        </div>
        <select aria-label={t('allSites')} value={site} onChange={e => setSite(e.target.value)}>
          <option value="">{t('allSites')}</option>
          {sites.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <span className="scope-n">{s.total} {t('reports')}</span>
      </Reveal>

      <div className="mini-stats">
        {[[t('stats')[0], s.total], [t('stats')[1], s.unsafe], [t('stats')[2], s.safe], [t('openNow'), s.open], [t('closure'), s.closure + '%'], [t('avgAge'), `${s.avgAge} ${t('days')}`]].map(([l, v]) => (
          <div className="mini" key={l}><b>{v}</b><span>{l}</span></div>
        ))}
      </div>

      <div className="viz-grid">
        <Card wide t={t} title={t('trendN')} table={{ head: ['', ...series.map(x => x.label)], rows: s.trend.map(m => [m.label, m.unsafe, m.safe, m.other]) }}>
          <Columns data={s.trend} series={series} label={t('trendN')} height={240} />
        </Card>
        <Card t={t} title={t('bySite')} table={{ head: [t('site'), t('stats')[0], t('unsafe'), t('openNow')], rows: s.sites.map(x => [x.name, x.value, x.part, x.open]) }}>
          <Bars items={s.sites} onPick={name => goto('reports', { site: name })} />
          <div className="legend"><span><i style={{ background: 'var(--red)' }} />{t('unsafe')}</span><span><i style={{ background: 'var(--blue-500)' }} />{t('stats')[0]}</span></div>
        </Card>
        <Card t={t} title={t('byStatus')} table={{ head: [t('status'), t('stats')[0]], rows: s.states.map(([k, c]) => [word('states', k), c]) }}>
          <Bars items={s.states.map(([k, c]) => ({ name: word('states', k), value: c, color: STATE_COLOR[k] || '--gray' }))} />
        </Card>
        <Card wide t={t} title={t('riskMatrix')}>
          <RiskMatrix reports={scoped} t={t} />
        </Card>
        <Card t={t} title={t('bySeverity')} table={{ head: [t('severity'), t('stats')[0]], rows: s.sev.map(([k, c]) => [word('sev', k), c]) }}>
          <Bars items={s.sev.map(([k, c]) => ({ name: word('sev', k), value: c, color: { High: '--red', Medium: '--amber', Low: '--green' }[k] }))} />
        </Card>
        <Card t={t} title={t('caByStatus')} table={{ head: [t('caStatus'), t('stats')[0]], rows: [[t('caOpen'), s.ca.open + s.ca.progress], [t('caLate'), s.ca.late], [t('caDone'), s.ca.done], [t('onTime'), s.ca.onTime + '%']] }}>
          <Bars items={[{ name: word('caStates', 'Open'), value: s.ca.open, color: '--amber' }, { name: word('caStates', 'In Progress'), value: s.ca.progress, color: '--purple' },
            { name: t('caLate'), value: s.ca.late, color: '--red' }, { name: word('caStates', 'Done'), value: s.ca.done, color: '--green' }]} />
          <p className="muted small">{t('onTime')}: {s.ca.onTime}%</p>
        </Card>
        <Card t={t} title={t('byDay')} table={{ head: ['', ...series.map(x => x.label)], rows: s.days.map(d => [d.label, d.unsafe, d.safe, d.other]) }}>
          <Columns data={s.days} series={series} label={t('byDay')} height={180} />
        </Card>
        <Card t={t} title={t('places')} table={{ head: [t('location'), t('stats')[0]], rows: s.places }}>
          <Bars items={s.places.map(([k, c]) => ({ name: k, value: c, color: '--navy-700' }))} />
        </Card>
        <Card wide t={t} title={t('aging')} table={{ head: [t('site'), ...buckets], rows: s.sites.map(x => [x.name, ...x.aging]) }}>
          <div className="heat" role="table" aria-label={t('aging')}>
            <div className="heat-row head" role="row"><span role="columnheader">{t('site')}</span>{buckets.map(b => <span role="columnheader" key={b}>{b} {t('days')}</span>)}</div>
            {s.sites.map(x => {
              const max = Math.max(1, ...s.sites.flatMap(y => y.aging));
              return (
                <div className="heat-row" role="row" key={x.name}>
                  <span role="rowheader">{x.name}</span>
                  {x.aging.map((c, i) => <span role="cell" key={i} className="heat-cell" style={{ '--a': c / max, '--h': i }}>{c || ''}</span>)}
                </div>
              );
            })}
            {!s.sites.length && <p className="none">—</p>}
          </div>
        </Card>
        <Card wide t={t} title={t('oldest')}>
          {s.oldest.length ? (
            <ul className="oldest">
              {s.oldest.map(r => (
                <li key={r.id}><button type="button" onClick={() => onOpen(r)}>
                  <b dir="ltr">{r.ref}</b><span dir="auto">{r.description}</span>
                  <span className="age">{ageDays(r)} {t('days')}</span><span className="when">{fmtDate(findingDay(r), lang)}</span>
                  <span className="state">{word('states', r.status)}</span>
                </button></li>
              ))}
            </ul>
          ) : <p className="none">{t('noneOpen')}</p>}
        </Card>
      </div>
    </>
  );
}
