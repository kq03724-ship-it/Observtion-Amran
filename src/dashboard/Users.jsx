import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Panel } from '../components/Masthead.jsx';
import Icon from '../components/Icon.jsx';
import CountUp from '../components/CountUp.jsx';
import { fmtDate } from '../lib/lang';

// Database role values stay as they are ('viewer' = view-only: sees all data, changes nothing).
export const ROLES = ['admin', 'supervisor', 'viewer'];
const EMPTY = { full_name: '', email: '', role: 'viewer', password: '' };

/** A random password: 12 characters, no look-alike letters, from the browser's secure generator. */
export function newPassword() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const n = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(n, x => abc[x % abc.length]).join('');
}

/**
 * Admin-only page: invite users and set their role or switch them off.
 * Everything goes through the "admin-users" server function, which holds the service key and re-checks that the caller is an admin.
 */
export default function Users({ sb, t, lang, onSessionEnd }) {
  const [users, setUsers] = useState(null);  // null = loading
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState('');      // '' | 'invite' | user id being saved
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [pw, setPw] = useState({ id: '', value: '' });  // row whose new password is being set
  const endRef = useRef(onSessionEnd);
  endRef.current = onSessionEnd;  // a ref, so a new parent callback never re-runs the loading effect
  const errText = code => t('usrErr')[code] || t('usrErr').server;

  const call = useCallback(async body => {
    const { data, error } = await sb.functions.invoke('admin-users', { body });
    if (!error) return { data };
    let code = error.name === 'FunctionsFetchError' ? 'network' : 'server';
    try { code = (await error.context.clone().json()).error || code; } catch { /* no JSON body */ }
    if (error.context?.status === 401) code = 'signin';
    // The saved login is no longer valid on the server: go back to the sign-in screen.
    if (code === 'signin') endRef.current?.();
    return { error: code };
  }, [sb]);

  const refresh = useCallback(async () => {
    const r = await call({ action: 'list' });
    if (r.error) { setMsg({ kind: 'bad', text: errText(r.error) }); setUsers(u => u || []); return; }
    setUsers(r.data.users);
  }, [call]);  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { refresh(); }, [refresh]);

  async function invite(e) {
    e.preventDefault();
    setBusy('invite'); setMsg({ kind: '', text: '' });
    const r = await call({ action: 'invite', ...form });
    setBusy('');
    if (r.error) { setMsg({ kind: 'bad', text: errText(r.error) }); return; }
    setMsg({ kind: 'ok', text: `${form.password ? t('usrCreated') : t('usrInvited')} ${form.email.trim()}` });
    setForm(EMPTY);
    refresh();
  }

  async function update(u, patch) {
    if (patch.active === false && !window.confirm(t('usrConfirmOff'))) return;
    setBusy(u.id); setMsg({ kind: '', text: '' });
    const r = await call({ action: 'update', id: u.id, ...patch });
    setBusy('');
    if (r.error) { setMsg({ kind: 'bad', text: errText(r.error) }); return; }
    setUsers(list => list.map(x => (x.id === u.id ? { ...x, ...patch } : x)));
    setMsg({ kind: 'ok', text: `${t('usrSaved')} — ${u.full_name || u.email}` });
  }

  async function sendLink(u) {
    setBusy(u.id); setMsg({ kind: '', text: '' });
    const r = await call({ action: 'send_link', id: u.id });
    setBusy('');
    setMsg(r.error ? { kind: 'bad', text: errText(r.error) } : { kind: 'ok', text: `${t('usrLinkSent')} ${u.email}` });
  }

  async function savePassword(e, u) {
    e.preventDefault();
    setBusy(u.id); setMsg({ kind: '', text: '' });
    const r = await call({ action: 'set_password', id: u.id, password: pw.value });
    setBusy('');
    if (r.error) { setMsg({ kind: 'bad', text: errText(r.error) }); return; }
    setPw({ id: '', value: '' });
    setMsg({ kind: 'ok', text: `${t('usrPwSaved')} ${u.email}` });
  }

  const list = users || [];
  const count = role => list.filter(u => u.role === role && u.active).length;

  return (
    <>
      <div className="stats four">
        {[[t('usrStats')[0], list.length, '--blue'], [t('usrStats')[1], count('admin'), '--purple'], [t('usrStats')[2], count('supervisor'), '--amber'], [t('usrStats')[3], count('viewer'), '--green']].map(([l, v, c]) => (
          <div className="tile" key={l} style={{ '--c': `var(${c})` }}><CountUp value={v} /><span>{l}</span></div>
        ))}
      </div>

      <Panel icon={<Icon name="user" />} title={t('usrInvite')}>
        <form className="usr-form" onSubmit={invite}>
          <label className="fld"><span>{t('usrName')}</span>
            <input required minLength={2} maxLength={80} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} dir="auto" autoComplete="off" /></label>
          <label className="fld"><span>{t('usrEmail')}</span>
            <input type="email" required maxLength={200} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} dir="ltr" autoComplete="off" /></label>
          <label className="fld"><span>{t('usrRole')}</span>
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              {ROLES.map(r => <option key={r} value={r}>{t('usrRoles')[r]}</option>)}
            </select></label>
          <label className="fld usr-pw"><span>{t('usrPw')}</span>
            <span className="pw-row">
              <input type="text" minLength={8} maxLength={72} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} dir="ltr" autoComplete="new-password" />
              <button type="button" className="btn ghost sm" onClick={() => setForm({ ...form, password: newPassword() })}>{t('usrGen')}</button>
            </span></label>
          <button type="submit" className="btn primary sm usr-send" disabled={busy === 'invite'}>
            {busy === 'invite' ? t('usrSending') : form.password ? t('usrCreate') : t('usrSend')}</button>
        </form>
        <p className="usr-help">{form.password ? t('usrPwNote') : t('usrInviteNote')}</p>
        <p className="usr-help">{t('usrRoleHelp')}</p>
      </Panel>

      {msg.text && <p className={`note ${msg.kind}`} role={msg.kind === 'bad' ? 'alert' : 'status'}>{msg.text}</p>}

      <Panel icon={<Icon name="shield" />} title={t('usrList')}>
        {users === null ? <p className="empty" aria-busy="true">{t('usrLoading')}</p> : list.length ? (
          <div className="table-wrap">
            <table className="data usr-table">
              <thead><tr><th scope="col">{t('usrName')}</th><th scope="col">{t('usrEmail')}</th><th scope="col">{t('usrRole')}</th>
                <th scope="col">{t('usrStatus')}</th><th scope="col">{t('usrLast')}</th><th scope="col">{t('usrTools')}</th></tr></thead>
              <tbody>
                {list.map(u => (<Fragment key={u.id}>
                  <tr className={u.active ? '' : 'usr-off'} aria-busy={busy === u.id}>
                    <td dir="auto"><b>{u.full_name || '—'}</b>{u.me && <span className="badge usr-you">{t('usrYou')}</span>}</td>
                    <td dir="ltr" className="usr-mail">{u.email}</td>
                    <td>
                      <select className="usr-role" value={u.role} aria-label={`${t('usrRole')} — ${u.full_name || u.email}`}
                        disabled={u.me || busy === u.id} onChange={e => update(u, { role: e.target.value })}>
                        {ROLES.map(r => <option key={r} value={r}>{t('usrRoles')[r]}</option>)}
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${!u.active ? 'unsafe' : u.pending ? 'medium' : 'low'}`}>
                        {!u.active ? t('usrDisabled') : u.pending ? t('usrPending') : t('usrActive')}
                      </span>
                    </td>
                    <td>{u.last_sign_in_at ? fmtDate(u.last_sign_in_at, lang) : '—'}</td>
                    <td className="usr-tools">
                      {!u.me && (
                        <button type="button" className={`btn sm ${u.active ? 'ghost' : 'primary'}`} disabled={busy === u.id}
                          onClick={() => update(u, { active: !u.active })}>{u.active ? t('usrDisable') : t('usrEnable')}</button>
                      )}
                      {u.active && (
                        <button type="button" className="btn sm ghost" disabled={busy === u.id} onClick={() => sendLink(u)}>{t('usrLink')}</button>
                      )}
                      {u.active && pw.id !== u.id && (
                        <button type="button" className="btn sm ghost" disabled={busy === u.id} onClick={() => setPw({ id: u.id, value: newPassword() })}>{t('usrSetPw')}</button>
                      )}
                    </td>
                  </tr>
                  {pw.id === u.id && (
                    <tr className="usr-pw-row"><td colSpan={6}>
                      <form className="pw-row" onSubmit={e => savePassword(e, u)}>
                        <label className="sr-only" htmlFor={`pw-${u.id}`}>{t('usrSetPw')} — {u.email}</label>
                        <input id={`pw-${u.id}`} type="text" required minLength={8} maxLength={72} dir="ltr" autoComplete="new-password"
                          value={pw.value} onChange={e => setPw({ ...pw, value: e.target.value })} />
                        <button type="button" className="btn ghost sm" onClick={() => setPw({ ...pw, value: newPassword() })}>{t('usrGen')}</button>
                        <button type="submit" className="btn primary sm" disabled={busy === u.id}>{t('usrPwSave')}</button>
                        <button type="button" className="btn ghost sm" onClick={() => setPw({ id: '', value: '' })}>{t('cancel')}</button>
                      </form>
                      <p className="usr-help">{t('usrPwGive')}</p>
                    </td></tr>
                  )}
                </Fragment>))}
              </tbody>
            </table>
          </div>
        ) : <p className="empty">{t('usrNone')}</p>}
      </Panel>
    </>
  );
}
