import Reveal from '../components/Reveal.jsx';
import CountUp from '../components/CountUp.jsx';
import { Card, Columns, Bars, Ring } from './charts.jsx';
import { kind } from './stats.js';
import { fmtDate } from '../lib/lang';

const TILE = ['--blue', '--red', '--blue-500', '--amber', '--purple', '--green'];

export function StatTiles({ s, t }) {
  const v = [s.total, s.unsafe, s.safe, s.fresh, s.working, s.closed];
  return (
    <section className="stats" aria-label={t('stats')[0]}>
      {v.map((c, i) => (
        <Reveal className="tile" style={{ '--c': `var(${TILE[i]})` }} key={i} delay={i * 0.05} y={14}>
          <CountUp value={c} /><span>{t('stats')[i]}</span>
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

export default function Overview({ s, reports, files, t, word, lang, onOpen, goto }) {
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
      <Reveal as="section" className="board">
        <div className="board-head"><h3>{t('latest')}</h3><button type="button" className="viz-toggle" onClick={() => goto('reports')}>{t('allReports')}</button></div>
        <div className="list">
          {reports.slice(0, 6).map(r => <ReportRow key={r.id} r={r} t={t} word={word} lang={lang} onOpen={onOpen} files={files[r.id]?.length || 0} />)}
        </div>
        {!reports.length && <img className="illus" src="/illustrations/empty-observations.svg" alt="" width="220" height="165" />}
        {!reports.length && <p className="empty">{t('empty')}</p>}
      </Reveal>
    </>
  );
}
