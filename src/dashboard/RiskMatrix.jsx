import { useState } from 'react';

/** Same thresholds as the database's generated risk_level column. */
export const riskLevel = (s, l) => (!s || !l ? '' : s * l >= 15 ? 'High' : s * l >= 8 ? 'Medium' : 'Low');
const N = [1, 2, 3, 4, 5];

/** 5×5 matrix: rows = severity (5 at the top), columns = likelihood. Each cell shows how many reports sit there. */
export function RiskMatrix({ reports, t }) {
  const count = {};
  let assessed = 0;
  reports.forEach(r => { if (r.severity && r.likelihood) { assessed++; const k = `${r.severity}-${r.likelihood}`; count[k] = (count[k] || 0) + 1; } });
  return (
    <div className="rm">
      <div className="rm-grid" role="table" aria-label={t('riskMatrix')}>
        <div role="row" className="rm-row">
          <span className="rm-corner" role="columnheader">{t('severity')} ↓ / {t('likelihood')} →</span>
          {N.map(l => <span key={l} className="rm-h" role="columnheader" title={t('likScale')[l - 1]}><b>{l}</b><small>{t('likScale')[l - 1]}</small></span>)}
        </div>
        {[...N].reverse().map(s => (
          <div role="row" className="rm-row" key={s}>
            <span className="rm-h side" role="rowheader" title={t('sevScale')[s - 1]}><b>{s}</b><small>{t('sevScale')[s - 1]}</small></span>
            {N.map(l => {
              const n = count[`${s}-${l}`] || 0;
              return <span role="cell" key={l} className={`rm-cell ${riskLevel(s, l).toLowerCase()}${n ? ' has' : ''}`}
                aria-label={`${t('severity')} ${s}, ${t('likelihood')} ${l}: ${n}`}>{n || ''}</span>;
            })}
          </div>
        ))}
      </div>
      <p className="rm-foot">{assessed} {t('riskAssessed')} · {t('riskHint')}</p>
    </div>
  );
}

/** Severity × likelihood picker for one report. */
export function RiskBox({ r, t, word, onSave, ro }) {
  const [s, setS] = useState(r.severity || '');
  const [l, setL] = useState(r.likelihood || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const lvl = riskLevel(+s, +l);
  const changed = +s !== (r.severity || 0) || +l !== (r.likelihood || 0);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const msg = await onSave(+s, +l);
    setBusy(false); setErr(msg);
  }
  return (
    <form className="panel-sec risk-box" onSubmit={save}>
      <h3>{t('risk')}</h3>
      <div className="row2">
        <label><span>{t('severity')}</span>
          <select required disabled={ro} value={s} onChange={e => setS(e.target.value)}>
            <option value="">—</option>
            {N.map(n => <option key={n} value={n}>{n} · {t('sevScale')[n - 1]}</option>)}
          </select></label>
        <label><span>{t('likelihood')}</span>
          <select required disabled={ro} value={l} onChange={e => setL(e.target.value)}>
            <option value="">—</option>
            {N.map(n => <option key={n} value={n}>{n} · {t('likScale')[n - 1]}</option>)}
          </select></label>
      </div>
      <div className="risk-out">
        {lvl ? <><span className={`badge ${lvl.toLowerCase()}`}>{word('sev', lvl)}</span><span>{t('riskScore')}: <b>{s * l}</b> / 25</span></>
          : <span className="muted">{t('riskNone')}</span>}
        {!ro && <button type="submit" className="btn primary sm" disabled={busy || !lvl || !changed}>{t('riskSave')}</button>}
      </div>
      <p className="err" role="alert">{err}</p>
    </form>
  );
}
