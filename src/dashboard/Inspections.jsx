import { useMemo, useState } from 'react';
import { Panel } from '../components/Masthead.jsx';
import Icon from '../components/Icon.jsx';
import CountUp from '../components/CountUp.jsx';
import { fmtDate } from '../lib/lang';

const pct = i => (i.total ? Math.round((i.passed / i.total) * 100) : 0);
const RES = ['ok', 'fail', 'na'];

/** Inspection checklists (templates), running an inspection against one, and the log of past inspections. */
export default function Inspections({ t, lang, ready, sites, templates, inspections, who, onSaveTemplate, onSubmit, canEdit = true }) {
  const [tab, setTab] = useState('log');          // log | new | lists
  const [editing, setEditing] = useState(null);   // template being edited, or {} for a new one
  const [saved, setSaved] = useState('');
  const avg = inspections.length ? Math.round(inspections.reduce((s, i) => s + pct(i), 0) / inspections.length) : 0;
  const fails = inspections.reduce((s, i) => s + i.failed, 0);
  const active = templates.filter(x => x.active);

  if (!ready) return <p className="note warn" role="status">{t('p2NotReady')}</p>;

  return (
    <>
      <div className="stats four">
        {[[t('insList'), inspections.length, '--blue'], [t('insAvg'), avg, '--green', '%'], [t('insFails'), fails, '--red'], [t('insTemplates'), active.length, '--purple']].map(([l, v, c, suf]) => (
          <div className="tile" key={l} style={{ '--c': `var(${c})` }}><CountUp value={v} suffix={suf || ''} /><span>{l}</span></div>
        ))}
      </div>

      <div className="page-tools">
        <div className="seg" role="group" aria-label={t('nav').inspections}>
          {[['log', t('insList')], ['lists', t('insTemplates')]].map(([k, l]) => (
            <button type="button" key={k} className={tab === k ? 'on' : ''} aria-pressed={tab === k} onClick={() => { setTab(k); setEditing(null); }}>{l}</button>
          ))}
        </div>
        {canEdit && tab !== 'new' && active.length > 0 && <button type="button" className="btn primary sm" onClick={() => { setTab('new'); setSaved(''); }}>+ {t('insNew')}</button>}
        {canEdit && tab === 'lists' && !editing && <button type="button" className="btn primary sm" onClick={() => setEditing({})}>+ {t('insTplNew')}</button>}
      </div>
      {saved && <p className="note ok" role="status">{t('insSaved')} <b dir="ltr">{saved}</b></p>}

      {tab === 'new' && (
        <RunForm t={t} sites={sites} templates={active} who={who}
          onCancel={() => setTab('log')}
          onSubmit={async v => { const r = await onSubmit(v); if (r.ref) { setSaved(r.ref); setTab('log'); } return r.error || ''; }} />
      )}

      {tab === 'log' && (
        <Panel icon={<Icon name="shield" />} title={t('insList')}>
          {inspections.length ? (
            <ul className="ins-list">
              {inspections.map(i => (
                <li key={i.id}>
                  <details>
                    <summary>
                      <span className="ins-ref" dir="ltr">{i.ref}</span>
                      <span className="ins-main"><b dir="auto">{i.template_title}</b>
                        <small>{[i.site?.name, i.area].filter(Boolean).join(' · ')} · {fmtDate(i.inspected_on, lang)} · <span dir="auto">{i.inspector_name}</span></small></span>
                      <span className={`ins-pct ${pct(i) >= 90 ? 'good' : pct(i) >= 70 ? 'mid' : 'bad'}`}>{pct(i)}%</span>
                      {i.failed > 0 && <span className="late-tag">{i.failed} {t('insFailed')}</span>}
                    </summary>
                    <ol className="ins-items">
                      {i.results.map(x => (
                        <li key={x.id} className={x.result}>
                          <span dir="auto">{x.text}</span><span className={`res ${x.result}`}>{t('insRes')[x.result]}</span>
                          {x.note && <small dir="auto">{x.note}</small>}
                        </li>
                      ))}
                    </ol>
                    {i.note && <p className="ins-note" dir="auto">{i.note}</p>}
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <img className="illus" src="./illustrations/empty-observations.svg" alt="" width="220" height="165" />
              <p className="empty">{templates.length ? t('insNone') : t('insTplNone')}</p>
              {canEdit && !templates.length && <p className="center"><button type="button" className="btn primary sm" onClick={() => { setTab('lists'); setEditing({}); }}>+ {t('insTplNew')}</button></p>}
            </>
          )}
        </Panel>
      )}

      {tab === 'lists' && (
        <>
          {editing && <TemplateForm t={t} tpl={editing} onCancel={() => setEditing(null)}
            onSave={async v => { const msg = await onSaveTemplate(v); if (!msg) setEditing(null); return msg; }} />}
          <Panel icon={<Icon name="doc" />} title={t('insTemplates')}>
            {templates.length ? (
              <ul className="tpl-list">
                {templates.map(x => (
                  <li key={x.id} className={x.active ? '' : 'off'}>
                    <div><b dir="auto">{x.title}</b><small>{x.items.length} {t('insItems')}{!x.active && ` · ${t('insTplActive')}: ✕`}</small></div>
                    {canEdit && <button type="button" className="btn ghost sm" onClick={() => setEditing(x)}>{t('insTplEdit')}</button>}
                  </li>
                ))}
              </ul>
            ) : <p className="empty">{t('insTplNone')}</p>}
          </Panel>
        </>
      )}
    </>
  );
}

function TemplateForm({ t, tpl, onSave, onCancel }) {
  const [title, setTitle] = useState(tpl.title || '');
  const [text, setText] = useState((tpl.items || []).map(i => i.text).join('\n'));
  const [active, setActive] = useState(tpl.active ?? true);
  const [err, setErr] = useState('');
  async function save(e) {
    e.preventDefault();
    const old = tpl.items || [];
    const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
    // keep the id of an unchanged line so past results still match
    const items = lines.map(line => ({ id: old.find(o => o.text === line)?.id || '', text: line }));
    if (!items.length) { setErr(t('insTplItems')); return; }
    setErr(await onSave({ id: tpl.id || null, title: title.trim(), items, active }));
  }
  return (
    <Panel icon={<Icon name="doc" />} title={tpl.id ? t('insTplEdit') : t('insTplNew')}>
      <form className="ca-form" onSubmit={save}>
        <label><span>{t('insTplTitle')}</span><input dir="auto" required minLength={2} maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label><span>{t('insTplItems')}</span><textarea dir="auto" required rows={8} value={text} onChange={e => setText(e.target.value)} /></label>
        <label className="check"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /><span>{t('insTplActive')}</span></label>
        <p className="err" role="alert">{err}</p>
        <div className="row"><button type="button" className="btn ghost" onClick={onCancel}>{t('cancel')}</button><button type="submit" className="btn primary sm">{t('save')}</button></div>
      </form>
    </Panel>
  );
}

function RunForm({ t, sites, templates, who, onSubmit, onCancel }) {
  const today = new Date().toISOString().slice(0, 10);
  const [tplId, setTplId] = useState(templates[0]?.id || '');
  const tpl = useMemo(() => templates.find(x => x.id === tplId), [templates, tplId]);
  const [head, setHead] = useState({ site: '', area: '', inspector: who || '', date: today, note: '' });
  const [res, setRes] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (id, patch) => setRes(r => ({ ...r, [id]: { result: 'ok', note: '', ...r[id], ...patch } }));
  const missing = tpl ? tpl.items.filter(i => !res[i.id]?.result).length : 0;

  async function submit(e) {
    e.preventDefault();
    if (missing) { setErr(`${missing} / ${tpl.items.length}`); return; }
    setBusy(true);
    const msg = await onSubmit({ template: tplId, site: head.site || null, area: head.area.trim(), inspector: head.inspector.trim(), date: head.date,
      results: tpl.items.map(i => ({ id: i.id, result: res[i.id].result, note: (res[i.id].note || '').trim() })), note: head.note.trim() });
    setBusy(false); setErr(msg);
  }
  return (
    <Panel icon={<Icon name="shield" />} title={t('insNew')}>
      <form className="ca-form run-form" onSubmit={submit}>
        <div className="row2">
          <label><span>{t('insPick')}</span>
            <select required value={tplId} onChange={e => { setTplId(e.target.value); setRes({}); }}>
              {templates.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select></label>
          <label><span>{t('site')}</span>
            <select value={head.site} onChange={e => setHead({ ...head, site: e.target.value })}>
              <option value="">—</option>
              {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></label>
          <label><span>{t('insArea')}</span><input dir="auto" maxLength={160} value={head.area} onChange={e => setHead({ ...head, area: e.target.value })} /></label>
          <label><span>{t('insDate')}</span><input type="date" required max={today} value={head.date} onChange={e => setHead({ ...head, date: e.target.value })} /></label>
          <label><span>{t('insInspector')}</span><input dir="auto" required minLength={2} maxLength={120} value={head.inspector} onChange={e => setHead({ ...head, inspector: e.target.value })} /></label>
        </div>
        {tpl && (
          <ol className="run-items">
            {tpl.items.map(i => {
              const cur = res[i.id]?.result;
              return (
                <li key={i.id} className={cur || ''}>
                  <span className="run-q" dir="auto">{i.text}</span>
                  <div className="seg res-seg" role="radiogroup" aria-label={i.text}>
                    {RES.map(k => (
                      <button type="button" key={k} role="radio" aria-checked={cur === k} className={cur === k ? `on ${k}` : ''} onClick={() => set(i.id, { result: k })}>{t('insRes')[k]}</button>
                    ))}
                  </div>
                  {cur === 'fail' && <input className="run-note" dir="auto" maxLength={500} placeholder={t('insItemNote')} aria-label={t('insItemNote')}
                    value={res[i.id]?.note || ''} onChange={e => set(i.id, { note: e.target.value })} />}
                </li>
              );
            })}
          </ol>
        )}
        <label><span>{t('insNote')}</span><textarea dir="auto" maxLength={1000} value={head.note} onChange={e => setHead({ ...head, note: e.target.value })} /></label>
        <p className="err" role="alert">{err}</p>
        <div className="row"><button type="button" className="btn ghost" onClick={onCancel}>{t('cancel')}</button>
          <button type="submit" className="btn primary sm" disabled={busy}>{t('insSubmit')}</button></div>
      </form>
    </Panel>
  );
}
