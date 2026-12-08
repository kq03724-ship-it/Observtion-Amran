import { useMemo, useState } from 'react';
import { Panel } from '../components/Masthead.jsx';
import Icon from '../components/Icon.jsx';
import CountUp from '../components/CountUp.jsx';
import { fmtDate } from '../lib/lang';
import { isLate } from './stats.js';

export const CA_STATES = ['Open', 'In Progress', 'Done'];

/** Every corrective action across all reports, with quick status changes. */
export default function Actions({ actions, reports, t, word, lang, onOpen, onStatus, ready, canEdit = true }) {
  const [fs, setFs] = useState('');
  const [err, setErr] = useState('');
  const byId = useMemo(() => Object.fromEntries(reports.map(r => [r.id, r])), [reports]);
  const today = new Date().toISOString().slice(0, 10);
  const rows = actions.filter(a => (fs === 'late' ? isLate(a, today) : !fs || a.status === fs));
  const cnt = k => (k === 'late' ? actions.filter(a => isLate(a, today)).length : actions.filter(a => a.status === k).length);

  if (!ready) return <p className="note warn" role="status">{t('caNotReady')}</p>;

  return (
    <>
      <div className="stats four">
        {[['', t('stats')[0], actions.length, '--blue'], ['Open', t('caOpen'), cnt('Open') + cnt('In Progress'), '--amber'], ['late', t('caLate'), cnt('late'), '--red'], ['Done', t('caDone'), cnt('Done'), '--green']].map(([k, l, v, c]) => (
          <button type="button" key={l} className={`tile as-btn${fs === k ? ' on' : ''}`} style={{ '--c': `var(${c})` }} onClick={() => setFs(k)} aria-pressed={fs === k}>
            <CountUp value={v} /><span>{l}</span>
          </button>
        ))}
      </div>
      <Panel icon={<Icon name="check" />} title={t('caTitle')}>
        <p className="err" role="alert">{err}</p>
        {rows.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th scope="col">{t('caReport')}</th><th scope="col">{t('caAction')}</th><th scope="col">{t('caOwner')}</th><th scope="col">{t('caDue')}</th><th scope="col">{t('caStatus')}</th></tr></thead>
              <tbody>
                {rows.map(a => {
                  const r = byId[a.observation_id];
                  const late = isLate(a, today);
                  return (
                    <tr key={a.id} className={late ? 'late' : ''}>
                      <td>{r ? <button type="button" className="link-btn" dir="ltr" onClick={() => onOpen(r)}>{r.ref}</button> : '—'}</td>
                      <td dir="auto">{a.title}</td>
                      <td dir="auto">{a.owner_name}</td>
                      <td>{fmtDate(a.due_date, lang)}{late && <span className="late-tag">{t('caOverdue')}</span>}</td>
                      <td>
                        <select className={`ca-st ${a.status.replace(' ', '')}`} value={a.status} aria-label={t('caStatus')} disabled={!canEdit}
                          onChange={async e => setErr(await onStatus(a.id, e.target.value))}>
                          {CA_STATES.map(v => <option key={v} value={v}>{word('caStates', v)}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <img className="illus" src="./illustrations/empty-observations.svg" alt="" width="220" height="165" />
            <p className="empty">{t('caNone')}</p>
          </>
        )}
      </Panel>
    </>
  );
}
