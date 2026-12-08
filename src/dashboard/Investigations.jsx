import { useEffect, useMemo, useState } from 'react';
import { Panel } from '../components/Masthead.jsx';
import Icon from '../components/Icon.jsx';
import CountUp from '../components/CountUp.jsx';
import { Card, Bars } from './charts.jsx';
import { fmtDate } from '../lib/lang';

export const CATS = ['People', 'Equipment', 'Procedure', 'Environment', 'Management', 'Other'];

/** Incident investigations with a 5-Whys root cause analysis, optionally linked to a report. */
export default function Investigations({ t, word, lang, ready, sites, reports, investigations, onSave, preset, clearPreset, onOpen, canEdit = true }) {
  const [edit, setEdit] = useState(null);  // null = list, {} = new, row = editing
  const byId = useMemo(() => Object.fromEntries(reports.map(r => [r.id, r])), [reports]);

  // Arriving from a report's "Start investigation": open a new one linked to it.
  useEffect(() => {
    if (!preset) return;
    const r = byId[preset];
    const site = r && sites.find(s => s.name === r.site?.name);
    setEdit({ observation_id: preset, title: r ? `${r.ref} — ${r.location}` : '', site_id: site?.id || '', description: r?.description || '' });
    clearPreset();
  }, [preset]);  // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <p className="note warn" role="status">{t('p2NotReady')}</p>;

  const open = investigations.filter(i => i.status === 'Open').length;
  const cats = CATS.map(c => [c, investigations.filter(i => i.cause_category === c).length]).filter(([, n]) => n);

  return (
    <>
      <div className="stats four">
        {[[t('stats')[0], investigations.length, '--blue'], [t('invOpen'), open, '--amber'], [t('invDone'), investigations.length - open, '--green'], [t('invByCat'), cats.length, '--purple']].map(([l, v, c]) => (
          <div className="tile" key={l} style={{ '--c': `var(${c})` }}><CountUp value={v} /><span>{l}</span></div>
        ))}
      </div>
      <div className="page-tools">
        {canEdit && !edit && <button type="button" className="btn primary sm" onClick={() => setEdit({})}>+ {t('invNew')}</button>}
      </div>

      {edit && <InvForm key={edit.id || 'new'} t={t} word={word} inv={edit} sites={sites} reports={reports} ro={!canEdit}
        onCancel={() => setEdit(null)} onSave={async v => { const msg = await onSave(v); if (!msg) setEdit(null); return msg; }} />}

      <div className="viz-grid">
        <Panel icon={<Icon name="search" />} title={t('nav').investigations} className="wide-panel">
          {investigations.length ? (
            <ul className="inv-list">
              {investigations.map(i => {
                const r = byId[i.observation_id];
                return (
                  <li key={i.id}>
                    <button type="button" className="inv-row" onClick={() => setEdit(i)} aria-label={`${t('invEdit')} ${i.ref}`}>
                      <span className="ins-ref" dir="ltr">{i.ref}</span>
                      <span className="ins-main"><b dir="auto">{i.title}</b>
                        <small>{[i.site?.name, i.incident_date && fmtDate(i.incident_date, lang), i.cause_category && word('invCats', i.cause_category)].filter(Boolean).join(' · ')}</small>
                        {i.root_cause && <small className="inv-root" dir="auto">{t('invRoot')}: {i.root_cause}</small>}</span>
                      <span className={`badge ${i.status === 'Open' ? 'medium' : 'low'}`}>{word('invStates', i.status)}</span>
                    </button>
                    {r && <button type="button" className="link-btn inv-link" dir="ltr" onClick={() => onOpen(r)}>{r.ref}</button>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <>
              <img className="illus" src="./illustrations/empty-observations.svg" alt="" width="220" height="165" />
              <p className="empty">{t('invNone')}</p>
            </>
          )}
        </Panel>
        {cats.length > 0 && (
          <Card wide t={t} title={t('invByCat')} table={{ head: [t('invCat'), t('stats')[0]], rows: cats.map(([c, n]) => [word('invCats', c), n]) }}>
            <Bars items={cats.map(([c, n]) => ({ name: word('invCats', c), value: n }))} />
          </Card>
        )}
      </div>
    </>
  );
}

function InvForm({ t, word, inv, sites, reports, onSave, onCancel, ro }) {
  const today = new Date().toISOString().slice(0, 10);
  const [v, setV] = useState({
    title: inv.title || '', observation_id: inv.observation_id || '', site_id: inv.site_id || '', incident_date: inv.incident_date || '',
    description: inv.description || '', team: inv.team || '', root_cause: inv.root_cause || '', cause_category: inv.cause_category || '', status: inv.status || 'Open',
  });
  const [whys, setWhys] = useState(() => { const w = [...(inv.whys || [])]; while (w.length < 5) w.push(''); return w; });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const f = k => e => setV({ ...v, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (v.status === 'Completed' && v.root_cause.trim().length < 3) { setErr(t('invRootNeeded')); return; }
    setBusy(true);
    setErr(await onSave({ id: inv.id || null, ...v, whys: whys.map(w => w.trim()).filter(Boolean) }));
    setBusy(false);
  }
  return (
    <Panel icon={<Icon name="search" />} title={inv.id ? inv.ref : t('invNew')}>
      <form className="ca-form inv-form" onSubmit={save}>
        <fieldset className="bare" disabled={ro}>
        <label><span>{t('invTitle')}</span><input dir="auto" required minLength={3} maxLength={200} value={v.title} onChange={f('title')} /></label>
        <div className="row2">
          <label><span>{t('invReport')}</span>
            <select value={v.observation_id} onChange={f('observation_id')}>
              <option value="">{t('invNoReport')}</option>
              {reports.map(r => <option key={r.id} value={r.id}>{r.ref} · {r.location}</option>)}
            </select></label>
          <label><span>{t('site')}</span>
            <select value={v.site_id} onChange={f('site_id')}>
              <option value="">—</option>
              {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></label>
          <label><span>{t('invDate')}</span><input type="date" max={today} value={v.incident_date} onChange={f('incident_date')} /></label>
          <label><span>{t('invTeam')}</span><input dir="auto" maxLength={300} value={v.team} onChange={f('team')} /></label>
        </div>
        <label><span>{t('invDesc')}</span><textarea dir="auto" maxLength={3000} value={v.description} onChange={f('description')} /></label>
        <fieldset className="whys">
          <legend>{t('invWhys')}</legend>
          {whys.map((w, i) => (
            <label key={i}><span>{t('invWhy')} {i + 1}</span>
              <input dir="auto" maxLength={400} value={w} onChange={e => setWhys(list => list.map((x, j) => (j === i ? e.target.value : x)))} /></label>
          ))}
        </fieldset>
        <label><span>{t('invRoot')}</span><textarea dir="auto" maxLength={1000} value={v.root_cause} onChange={f('root_cause')} /></label>
        <div className="row2">
          <label><span>{t('invCat')}</span>
            <select value={v.cause_category} onChange={f('cause_category')}>
              <option value="">—</option>
              {CATS.map(c => <option key={c} value={c}>{word('invCats', c)}</option>)}
            </select></label>
          <label><span>{t('status')}</span>
            <select value={v.status} onChange={f('status')}>
              {['Open', 'Completed'].map(s => <option key={s} value={s}>{word('invStates', s)}</option>)}
            </select></label>
        </div>
        </fieldset>
        <p className="err" role="alert">{err}</p>
        <div className="row"><button type="button" className="btn ghost" onClick={onCancel}>{t(ro ? 'close' : 'cancel')}</button>
          {!ro && <button type="submit" className="btn primary sm" disabled={busy}>{t('invSave')}</button>}</div>
      </form>
    </Panel>
  );
}
