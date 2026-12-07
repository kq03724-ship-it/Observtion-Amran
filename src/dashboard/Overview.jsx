import Reveal from '../components/Reveal.jsx';
import CountUp from '../components/CountUp.jsx';
import { Card, Columns, Bars, Ring } from './charts.jsx';
import { kind, severity, isLate } from './stats.js';
import { fmtDate } from '../lib/lang';

const TILE = ['--blue', '--green', '--amber', '--red', '--purple', '--blue-500'];

export function StatTiles({ s, t }) {
  const v = [[s.total, t('stats')[0]], [s.closed, t('stats')[5]], [s.open, t('openTiles')], [s.high, t('high')], [s.unsafe, t('stats')[1]], [s.safe, t('stats')[2]]];
  return (
    <section className="stats" aria-label={t('stats')[0]}>
      {v.map(([c, l], i) => (
        <Reveal className="tile" style={{ '--c': `var(${TILE[i]})` }} key={l} delay={i * 0.05} y={14}>
          <CountUp value={c} /><span>{l}</span>
        </Reveal>
      ))}
    </section>
  );
}

export function ReportRow({ r, t, word, lang, onOpen, files }) {
  return (
    <article className={`obs st-${r.status.replace(/\s/g, '')}`}>
      <button type="button" className="obs-btn" onClick={() => onOpen(r)} aria-label={`${t('details')} ${r.ref}`}>
        <header>
          <span className="ref" dir="ltr">{r.ref}</span>
          <span className={`badge ${kind(r)}`}>{word('types', r.type)}</span>
          {severity(r) && <span className={`badge ${severity(r).toLowerCase()}`}>{word('sev', severity(r))}</span>}
          <span className="state">{word('states', r.status)}</span>
        </header>
        <div className="desc" dir="auto">{r.description}</div>
        <div className="meta">
          <span dir="auto">{[r.site?.name, r.location].filter(Boolean).join('، ')}</span>
          <span>{fmtDate(r.submission?.payload?.finding_date || r.created_at, lang)}</span>
          {files > 0 && <span className="clip">📎 {files}</span>}
        </div>
      </button>
    </article>
  );
}

export default function Overview({ s, reports, files, t, word, lang, onOpen, goto, actions, ready }) {
  const byId = Object.fromEntries(reports.map(r => [r.id, r]));
  const pending = actions.filter(a => a.status !== 'Done').slice(0, 5);
  const series = [{ key: 'unsafe', color: '--red', label: t('unsafe') }, { key: 'safe', color: '--blue-500', label: t('safe') }, { key: 'other', color: '--gray', label: t('other') }];
  return (
    <>
      <StatTiles s={s} t={t} />
      <div className="kpis">
        <Reveal className="kpi" y={14}><Ring value={s.closure} color="--green" label={t('closure')} /><div><CountUp value={s.closure} suffix="%" /><span>{t('closure')}</span></div></Reveal>
        <Reveal className="kpi" y={14} delay={0.05}><Ring value={s.unsafeShare} color="--red" label={t('byType')} /><div><CountUp value={s.unsafeShare} suffix="%" /><span>{t('byType')}</span></div></Reveal>
        <Reveal className="kpi" y={14} delay={0.1}><span className="kpi-big"><CountUp value={s.avgAge} /></span><div><b className="unit">{t('days')}</b><span>{t('avgAge')}</span></div></Reveal>
      </div>
      <div className="viz-grid">
        <Card t={t} title={t('trend')} table={{ head: ['', ...series.map(x => x.label)], rows: s.trend.map(m => [m.label, m.unsafe, m.safe, m.other]) }}>
          <Columns data={s.trend} series={series} label={t('trend')} />
        </Card>
        <Card t={t} title={t('bySite')} table={{ head: [t('site'), t('stats')[0], t('unsafe')], rows: s.sites.map(x => [x.name, x.value, x.part]) }}
          action={<button type="button" className="viz-toggle" onClick={() => goto('analytics')}>{t('more')}</button>}>
          <Bars items={s.sites} onPick={name => goto('reports', { site: name })} />
        </Card>
      </div>
      {ready && (
        <Reveal as="section" className="board">
          <div className="board-head"><h3>{t('caTitle')}</h3><button type="button" className="viz-toggle" onClick={() => goto('actions')}>{t('more')}</button></div>
          {pending.length ? (
            <div className="table-wrap"><table className="data">
              <thead><tr><th scope="col">{t('caReport')}</th><th scope="col">{t('caAction')}</th><th scope="col">{t('caOwner')}</th><th scope="col">{t('caDue')}</th><th scope="col">{t('caStatus')}</th></tr></thead>
              <tbody>{pending.map(a => (
                <tr key={a.id} className={isLate(a) ? 'late' : ''}>
                  <td>{byId[a.observation_id] ? <button type="button" className="link-btn" dir="ltr" onClick={() => onOpen(byId[a.observation_id])}>{byId[a.observation_id].ref}</button> : '—'}</td>
                  <td dir="auto">{a.title}</td><td dir="auto">{a.owner_name}</td>
                  <td>{fmtDate(a.due_date, lang)}{isLate(a) && <span className="late-tag">{t('caOverdue')}</span>}</td>
                  <td><span className={`ca-st ${a.status.replace(' ', '')}`}>{word('caStates', a.status)}</span></td>
                </tr>))}</tbody>
            </table></div>
          ) : <p className="empty">{t('caNone')}</p>}
        </Reveal>
      )}
      <Reveal as="section" className="board">
        <div className="board-head"><h3>{t('latest')}</h3><button type="button" className="viz-toggle" onClick={() => goto('reports')}>{t('allReports')}</button></div>
        <div className="list">
          {reports.slice(0, 6).map(r => <ReportRow key={r.id} r={r} t={t} word={word} lang={lang} onOpen={onOpen} files={files[r.id]?.length || 0} />)}
        </div>
        {!reports.length && <img className="illus" src="./illustrations/empty-observations.svg" alt="" width="220" height="165" />}
        {!reports.length && <p className="empty">{t('empty')}</p>}
      </Reveal>
    </>
  );
}
