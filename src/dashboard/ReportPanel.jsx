import { useEffect, useRef, useState } from 'react';
import { STATES, DONE } from './i18n.js';
import { fmtDate } from '../lib/lang';
import { gsap, reducedMotion } from '../lib/motion';
import Icon from '../components/Icon.jsx';

/** Side panel with one report's full details, its evidence and the status change (with the required closing comment). */
export default function ReportPanel({ r, files, t, word, lang, onClose, onStatus, onFile }) {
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
        <dl>
          {row(t('site'), r.site?.name)}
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
        <form className="status-form" onSubmit={save}>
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
        </form>
      </aside>
    </div>
  );
}
