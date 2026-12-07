import { useEffect, useState } from 'react';
import { pub } from '../lib/publicClient';
import { fmtDate } from '../lib/lang';
import Icon from './Icon.jsx';

// The four stages of a report, from the database's own workflow (Rejected ends it early).
const STAGES = ['New', 'Under Review', 'Action Assigned', 'Closed'];
export const TRACK_TEXT = {
  ar: { title: 'تتبع البلاغات', ph: 'رقم البلاغ، مثال: RFQ-2026-0001', go: 'تتبّع', busy: 'جارٍ البحث…', none: 'لا يوجد بلاغ بهذا الرقم. تأكد من الرقم كما ظهر لك بعد الإرسال.',
    fail: 'تعذّر الاتصال. حاول مجدداً.', notReady: 'خدمة التتبّع غير مفعّلة بعد في قاعدة البيانات.',
    stages: ['تم الاستلام', 'المعالجة', 'الإجراء التصحيحي', 'تم الإغلاق'], rejected: 'مرفوض', actions: 'إجراءات تصحيحية منجزة' },
  en: { title: 'Track a report', ph: 'Report number, e.g. RFQ-2026-0001', go: 'Track', busy: 'Searching…', none: 'No report has this number. Check it against the number shown after you submitted.',
    fail: 'Could not connect. Try again.', notReady: 'Tracking is not switched on in the database yet.',
    stages: ['Received', 'In progress', 'Corrective action', 'Closed'], rejected: 'Rejected', actions: 'corrective actions done' },
};

/** Stage timeline from a status history: [{ status, at }], plus the date the report was received. */
export function Timeline({ status, receivedAt, log = [], lang }) {
  const t = TRACK_TEXT[lang];
  const reached = STAGES.indexOf(status === 'Rejected' ? 'New' : status);
  const at = s => (s === 'New' ? receivedAt : log.find(l => l.status === s)?.at);
  return (
    <ol className="timeline" aria-label={t.title}>
      {STAGES.map((s, i) => {
        const done = status !== 'Rejected' && i <= reached;
        const last = status === 'Rejected' && i === 3;
        return (
          <li key={s} className={done ? 'done' : last ? 'rejected' : ''} aria-current={i === reached ? 'step' : undefined}>
            <span className="tl-dot">{done ? <Icon name="check" /> : last ? <Icon name="close" /> : null}</span>
            <b>{last ? t.rejected : t.stages[i]}</b>
            <time>{done && at(s) ? fmtDate(at(s), lang) : ''}</time>
          </li>
        );
      })}
    </ol>
  );
}

export default function Track({ lang, initial = '' }) {
  const t = TRACK_TEXT[lang];
  const [ref, setRef] = useState(initial);
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function find(e) {
    e?.preventDefault();
    if (!ref.trim() || !pub) return;
    setBusy(true); setMsg(''); setRes(null);
    const { data, error } = await pub.rpc('track_observation', { p_ref: ref.trim() });
    setBusy(false);
    if (error) { setMsg(/function|schema cache|PGRST202/i.test(error.message) ? t.notReady : t.fail); return; }
    if (!data) { setMsg(t.none); return; }
    setRes(data);
  }

  useEffect(() => { if (initial) find(); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="track">
      <form className="track-form" onSubmit={find} role="search">
        <label className="search"><Icon name="search" />
          <input dir="ltr" value={ref} onChange={e => setRef(e.target.value)} placeholder={t.ph} aria-label={t.ph} autoComplete="off" spellCheck="false" /></label>
        <button type="submit" className="btn primary sm" disabled={busy || !ref.trim()}>{busy ? t.busy : t.go}</button>
      </form>
      <p className="err" role="status">{msg}</p>
      {res && (
        <div className="track-res">
          <span className="ref-pill" dir="ltr">#{res.ref}</span>
          <Timeline status={res.status} receivedAt={res.received_at} log={res.log} lang={lang} />
          {res.actions_total > 0 && <p className="muted">{res.actions_done} / {res.actions_total} {t.actions}</p>}
        </div>
      )}
    </div>
  );
}
