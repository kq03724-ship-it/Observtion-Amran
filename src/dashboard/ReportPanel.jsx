import { useEffect, useRef, useState } from 'react';
import { STATES, DONE } from './i18n.js';
import { fmtDate } from '../lib/lang';
import { gsap, reducedMotion } from '../lib/motion';
import Icon from '../components/Icon.jsx';
import { Timeline } from '../components/Track.jsx';
import { CA_STATES } from './Actions.jsx';
import { isLate, severity as sevOf } from './stats.js';
import { RiskBox } from './RiskMatrix.jsx';

/** Side panel with one report's full details, its evidence and the status change (with the required closing comment). */
export default function ReportPanel({ r, files, t, word, lang, onClose, onStatus, onFile, acts, log, ready, onAddAction, onActionStatus, onRisk, invs = [], ready2, onInvestigate, canEdit = true }) {
  const box = useRef(null);
  const [status, setStatus] = useState(r.status);
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const p = r.submission?.payload || {};
  const needComment = DONE.includes(status) && status !== r.status;

  useEffect(() => {
    const last = document.activeElement;
    box.current?.focus();
    if (!reducedMotion()) gsap.from(box.current, { x: lang === 'ar' ? -40 : 40, opacity: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
    const esc = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    document.documentElement.classList.add('lock');
    return () => { document.removeEventListener('keydown', esc); document.documentElement.classList.remove('lock'); last?.focus?.(); };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  async function save(e) {
    e.preventDefault();
    if (needComment && !comment.trim()) { setErr(t('closeComment')); return; }
    setSaving(true);
    const msg = await onStatus(r, status, comment.trim());
    setSaving(false);
    setErr(msg);
    if (!msg) setComment('');
  }

  const row = (label, value, auto) => value ? <div className="kv"><dt>{label}</dt><dd dir={auto ? 'auto' : undefined}>{value}</dd></div> : null;

  return (
    <div className="panel-back" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="panel" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="panel-title">
        <header>
          <div><small>{t('details')}</small><h2 id="panel-title" dir="ltr">{r.ref}</h2></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}><Icon name="close" /></button>
        </header>
        <span className={`badge ${r.type === 'Unsafe Act' ? 'unsafe' : r.type === 'Safe Act' ? 'safe' : ''}`}>{word('types', r.type)}</span>
        <p className="panel-desc" dir="auto">{r.description}</p>
        <div className="panel-sec"><h3>{t('track')}</h3>
          <Timeline status={r.status} receivedAt={r.created_at} log={log.map(l => ({ status: l.status, at: l.changed_at }))} lang={lang} /></div>
        <dl>
          {row(t('severity'), sevOf(r) && <span className={`badge ${sevOf(r).toLowerCase()}`}>{word('sev', sevOf(r))}</span>)}
          {row(t('site'), r.site?.name)}
          {row(t('department'), p.department, true)}
          {row(t('location'), r.location, true)}
          {row(t('date'), fmtDate(p.finding_date, lang))}
          {row(t('submitted'), fmtDate(r.created_at, lang))}
          {row(t('reporter'), r.reporter_name, true)}
          {row(t('reporterSaid'), p.resolution_state && word('said', p.resolution_state))}
        </dl>
        {files.length > 0 && (
          <div className="files"><h3>{t('evidence')}</h3>
            {files.map(a => (
              <button type="button" className="file-link" key={a.path} onClick={() => onFile(a.path)}>
                <Icon name="clip" /><span dir="auto">{a.file_name}</span>
              </button>
            ))}
          </div>
        )}
        <RiskBox key={r.id} r={r} t={t} word={word} onSave={onRisk} ro={!canEdit} />
        {ready2 && (
          <div className="panel-sec">
            <h3>{t('nav').investigations}</h3>
            {invs.map(i => <p key={i.id} className="inv-mini"><b dir="ltr">{i.ref}</b> <span dir="auto">{i.title}</span> <span className={`badge ${i.status === 'Open' ? 'medium' : 'low'}`}>{word('invStates', i.status)}</span></p>)}
            {canEdit && <button type="button" className="btn ghost add-ca inv-start" onClick={onInvestigate}>+ {t('invStart')}</button>}
          </div>
        )}
        {ready && <ActionsBox acts={acts} t={t} word={word} lang={lang} onAdd={onAddAction} onStatus={onActionStatus} ro={!canEdit} />}
        {canEdit && <form className="status-form" onSubmit={save}>
          <label><span>{t('status')}</span>
            <select value={status} onChange={e => { setStatus(e.target.value); setErr(''); }}>
              {STATES.map(v => <option key={v} value={v}>{word('states', v)}</option>)}
            </select>
          </label>
          {needComment && (
            <label><span>{t('closeComment')}</span>
              <textarea dir="auto" required maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} /></label>
          )}
          <p className="err" role="alert">{err}</p>
          <div className="row">
            <button type="button" className="btn ghost" onClick={onClose}>{t('cancel')}</button>
            <button type="submit" className="btn primary" disabled={saving || status === r.status}>{t('save')}</button>
          </div>
        </form>}
      </aside>
    </div>
  );
}

/** Corrective actions of one report: list with status, plus a short form to add one. */
function ActionsBox({ acts, t, word, lang, onAdd, onStatus, ro }) {
  const blank = { title: '', owner_name: '', owner_email: '', due_date: '' };
  const [n, setN] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  const today = new Date().toISOString().slice(0, 10);

  async function add(e) {
    e.preventDefault();
    const msg = await onAdd({ title: n.title.trim(), owner_name: n.owner_name.trim(), owner_email: n.owner_email.trim(), due_date: n.due_date });
    setErr(msg);
    if (!msg) { setN(blank); setAdding(false); }
  }
  return (
    <div className="panel-sec">
      <h3>{t('caTitle')}</h3>
      {acts.length ? (
        <ul className="ca-list">
          {acts.map(a => (
            <li key={a.id} className={isLate(a, today) ? 'late' : ''}>
              <div><b dir="auto">{a.title}</b>
                <small><span dir="auto">{a.owner_name}</span> · {fmtDate(a.due_date, lang)}{isLate(a, today) && <span className="late-tag">{t('caOverdue')}</span>}</small></div>
              <select className={`ca-st ${a.status.replace(' ', '')}`} value={a.status} aria-label={t('caStatus')} disabled={ro} onChange={async e => setErr(await onStatus(a.id, e.target.value))}>
                {CA_STATES.map(v => <option key={v} value={v}>{word('caStates', v)}</option>)}
              </select>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{t('caNone')}</p>}
      {adding ? (
        <form className="ca-form" onSubmit={add}>
          <label><span>{t('caAction')}</span><textarea dir="auto" required maxLength={300} value={n.title} onChange={e => setN({ ...n, title: e.target.value })} /></label>
          <div className="row2">
            <label><span>{t('caOwner')}</span><input dir="auto" required minLength={2} maxLength={120} value={n.owner_name} onChange={e => setN({ ...n, owner_name: e.target.value })} /></label>
            <label><span>{t('caDue')}</span><input type="date" required min={today} value={n.due_date} onChange={e => setN({ ...n, due_date: e.target.value })} /></label>
          </div>
          <label><span>{t('caEmail')}</span><input type="email" dir="ltr" maxLength={200} value={n.owner_email} onChange={e => setN({ ...n, owner_email: e.target.value })} /></label>
          <div className="row"><button type="button" className="btn ghost" onClick={() => setAdding(false)}>{t('cancel')}</button><button type="submit" className="btn primary sm">{t('caSave')}</button></div>
        </form>
      ) : !ro && <button type="button" className="btn ghost add-ca" onClick={() => setAdding(true)}>+ {t('caAdd')}</button>}
      <p className="err" role="alert">{err}</p>
    </div>
  );
}
