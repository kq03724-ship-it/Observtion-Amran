import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { T } from './i18n.js';
import { makeClient } from '../lib/supabase';
import { siteLabel } from '../lib/sites';
import { useLang } from '../lib/lang';
import { go, authLink, clearAuthLink } from '../lib/route';
import { gsap, reducedMotion, scrollTop, ScrollTrigger } from '../lib/motion';
import Icon from '../components/Icon.jsx';
import { LangButton } from '../components/Brand.jsx';
import Masthead, { Footband } from '../components/Masthead.jsx';
import Actions from './Actions.jsx';
import Login, { SetPassword } from './Login.jsx';
import Users from './Users.jsx';
import Overview from './Overview.jsx';
import AnalyticsPage from './AnalyticsPage.jsx';
import Reports, { NO_FILTER } from './Reports.jsx';
import ReportPanel from './ReportPanel.jsx';
import Inspections from './Inspections.jsx';
import Investigations from './Investigations.jsx';
import { riskLevel } from './RiskMatrix.jsx';
import { summarize } from './stats.js';
import './dashboard.css';

const sb = makeClient();
const TITLES = { ar: T.ar.title, en: T.en.title };
const PAGES = [
  { id: 'overview', icon: 'home' },
  { id: 'reports', icon: 'doc' },
  { id: 'actions', icon: 'check' },
  { id: 'inspections', icon: 'shield' },
  { id: 'investigations', icon: 'search' },
  { id: 'analytics', icon: 'chart' },
  { id: 'users', icon: 'user', admin: true },  // shown to active admins only
];

export default function Dashboard({ page }) {
  const [lang, toggleLang] = useLang(TITLES);
  const t = k => T[lang][k];
  const word = (group, v) => T[lang][group][v] || v;  // database values are English; show them in the chosen language

  const [session, setSession] = useState(undefined);  // undefined = still checking
  const [reports, setReports] = useState([]);
  const [files, setFiles] = useState({});
  const [who, setWho] = useState('');
  const [role, setRole] = useState('');            // admin | supervisor | viewer, '' = no active role
  const [link, setLink] = useState(authLink);  // set when the page was opened from an invitation / reset email
  const [loadErr, setLoadErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(NO_FILTER);
  const [open, setOpen] = useState(null);
  const [actions, setActions] = useState([]);     // corrective actions (phase 1 table)
  const [log, setLog] = useState([]);             // status history (phase 1 table)
  const [ready, setReady] = useState(true);       // false until the phase 1 migration has been run
  const [sites, setSites] = useState([]);
  const [tpls, setTpls] = useState([]);           // inspection checklists (phase 2)
  const [insp, setInsp] = useState([]);
  const [invs, setInvs] = useState([]);
  const [ready2, setReady2] = useState(true);     // false until the phase 2 tables exist
  const [invFor, setInvFor] = useState(null);     // report id to start an investigation from
  const body = useRef(null);
  const pages = PAGES.filter(p => !p.admin || role === 'admin');
  const current = pages.some(p => p.id === page) ? page : 'overview';
  const canEdit = role === 'admin' || role === 'supervisor';

  const load = useCallback(async () => {
    if (!sb) { setSession(null); return; }
    const { data: { session } } = await sb.auth.getSession();
    setSession(session);
    if (!session) return;
    setBusy(true); setLoadErr('');
    const [obs, att, me, ca, lg, st, tp, ins, inv] = await Promise.all([
      sb.from('observations')
        .select('id, ref, type, location, description, reporter_name, status, created_at, severity, likelihood, risk_score, risk_level, site:sites(name), submission:employee_form_submissions!observations_submission_id_fkey(payload)')
        .order('created_at', { ascending: false }),
      sb.from('attachments').select('entity_id, path, file_name').eq('entity_type', 'observation'),
      sb.from('profiles').select('role, active, full_name').eq('id', session.user.id).maybeSingle(),
      sb.from('corrective_actions').select('id, observation_id, title, owner_name, owner_email, due_date, status, note, completed_at, created_at').order('due_date'),
      sb.from('observation_events').select('observation_id, to_status, created_at').eq('kind', 'status').order('created_at'),
      sb.from('sites').select('id, name, active').order('name'),
      sb.from('inspection_templates').select('id, title, items, active, created_at').order('title'),
      sb.from('inspections').select('id, ref, template_id, template_title, area, inspector_name, inspected_on, results, total, passed, failed, note, created_at, site:sites(name)').order('inspected_on', { ascending: false }),
      sb.from('investigations').select('id, ref, observation_id, title, site_id, incident_date, description, team, whys, root_cause, cause_category, status, created_at, closed_at, site:sites(name)').order('created_at', { ascending: false }),
    ]);
    setSites((st.data || []).filter(x => x.active !== false).map(x => ({ ...x, name: siteLabel(x.name) })));
    setReady2(!tp.error && !ins.error && !inv.error);
    setTpls(tp.data || []);
    setInsp((ins.data || []).map(i => (i.site ? { ...i, site: { name: siteLabel(i.site.name) } } : i)));
    setInvs((inv.data || []).map(i => (i.site ? { ...i, site: { name: siteLabel(i.site.name) } } : i)));
    setReady(!ca.error);
    setActions(ca.data || []);
    setLog((lg.data || []).map(e => ({ observation_id: e.observation_id, status: e.to_status, changed_at: e.created_at })));
    setBusy(false);
    if (obs.error) { setLoadErr(obs.error.message); return; }
    const byReport = {};
    (att.data || []).forEach(a => (byReport[a.entity_id] ||= []).push(a));
    const p = me.data;
    setReports(obs.data.map(r => (r.site ? { ...r, site: { ...r.site, name: siteLabel(r.site.name) } } : r)));
    setFiles(byReport);
    setWho(p?.full_name || session.user.email);
    setRole(p && p.active && ['admin', 'supervisor', 'viewer'].includes(p.role) ? p.role : '');
  }, []);

  useEffect(() => { load(); }, [load]);

  // Page change inside the dashboard: a short cross-fade of the content area only (navigation stays put).
  useLayoutEffect(() => {
    scrollTop();
    if (!body.current || reducedMotion()) return;
    const tw = gsap.fromTo(body.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity',
      onComplete: () => ScrollTrigger.refresh() });
    return () => tw.kill();
  }, [current, session]);
  useEffect(() => { const id = setTimeout(() => ScrollTrigger.refresh(), 150); return () => clearTimeout(id); }, [reports.length, lang]);


  const s = useMemo(() => summarize(reports, lang, 6, actions), [reports, lang, actions]);

  const goto = (id, filter) => {
    if (filter) setF({ ...NO_FILTER, ...filter });
    go(`/dashboard/${id}`);
  };

  /** Evidence is private: open it through a short-lived signed link. */
  async function openFile(path) {
    const win = window.open('', '_blank');
    if (win) win.opener = null;
    const { data, error } = await sb.storage.from('evidence').createSignedUrl(path, 600);
    if (error) { win?.close(); setLoadErr(error.message); return; }
    if (win) win.location = data.signedUrl; else window.location.href = data.signedUrl;
  }

  async function changeStatus(r, status, comment) {
    const { error } = await sb.rpc('set_observation_status', { p_id: r.id, p_status: status, p_comment: comment || '' });
    if (error) return error.message;
    setReports(list => list.map(x => (x.id === r.id ? { ...x, status } : x)));
    setOpen(o => (o && o.id === r.id ? { ...o, status } : o));
    setLog(l => [...l, { observation_id: r.id, status, changed_at: new Date().toISOString() }]);
    return '';
  }

  // Corrective actions go through the database's own functions (only active admins and supervisors may call them).
  async function addAction(r, a) {
    const { error } = await sb.rpc('add_corrective_action', { p_observation: r.id, p_title: a.title, p_owner_name: a.owner_name, p_owner_email: a.owner_email || '', p_due: a.due_date });
    if (error) return error.message;
    await load();  // the report may also move to "Action Assigned"
    setOpen(o => (o && o.id === r.id && ['New', 'Under Review'].includes(o.status) ? { ...o, status: 'Action Assigned' } : o));
    return '';
  }
  async function setActionStatus(id, status) {
    const { error } = await sb.rpc('set_action_status', { p_id: id, p_status: status, p_note: '' });
    if (error) return error.message;
    setActions(list => list.map(a => (a.id === id ? { ...a, status, completed_at: status === 'Done' ? new Date().toISOString() : null } : a)));
    return '';
  }

  async function setRisk(r, severity, likelihood) {
    const { error } = await sb.rpc('set_observation_risk', { p_id: r.id, p_severity: severity, p_likelihood: likelihood });
    if (error) return error.message;
    const patch = { severity, likelihood, risk_score: severity * likelihood, risk_level: riskLevel(severity, likelihood) };
    setReports(list => list.map(x => (x.id === r.id ? { ...x, ...patch } : x)));
    setOpen(o => (o && o.id === r.id ? { ...o, ...patch } : o));
    return '';
  }

  // Phase 2: checklists, inspections and investigations, all written through the database's staff-only functions.
  async function saveTemplate(v) {
    const { error } = await sb.rpc('save_inspection_template', { p_id: v.id, p_title: v.title, p_items: v.items, p_active: v.active });
    if (error) return error.message;
    await load(); return '';
  }
  async function submitInspection(v) {
    const { data, error } = await sb.rpc('submit_inspection', { p_template: v.template, p_site: v.site, p_area: v.area, p_inspector: v.inspector, p_date: v.date, p_results: v.results, p_note: v.note });
    if (error) return { error: error.message };
    await load(); return { ref: data };
  }
  async function saveInvestigation(v) {
    const { error } = await sb.rpc('save_investigation', { p_id: v.id, p_observation: v.observation_id || null, p_title: v.title, p_site: v.site_id || null,
      p_date: v.incident_date || null, p_description: v.description, p_team: v.team, p_whys: v.whys, p_root_cause: v.root_cause, p_category: v.cause_category || null, p_status: v.status });
    if (error) return error.message;
    await load(); return '';
  }

  function endSession() { sb.auth.signOut({ scope: 'local' }).finally(load); }

  if (session === undefined) return <div className="boot" aria-busy="true" />;
  if (session && link && link !== 'error') {
    return <SetPassword sb={sb} t={t} lang={lang} toggleLang={toggleLang} onDone={() => { clearAuthLink(); setLink(null); go('/dashboard'); load(); }} />;
  }
  if (!session) return <Login sb={sb} t={t} lang={lang} toggleLang={toggleLang} linkError={link === 'error'}
    onIn={() => { clearAuthLink(); setLink(null); load(); }} />;

  const byObs = actions.reduce((m, a) => ((m[a.observation_id] ||= []).push(a), m), {});
  const common = { reports, files, t, word, lang, onOpen: setOpen, goto, actions, byObs, ready, invs, insp };

  return (
    <div className="dash">
      <nav className="rail" aria-label={t('heading')}>
        <a className="rail-brand" href="#/" aria-label={t('home')}><img src="./brand/refiq-icon-160.png" alt="" width="44" height="44" /></a>
        {pages.map(p => (
          <a key={p.id} href={`#/dashboard/${p.id}`} className={`rail-link${p.id === current ? ' on' : ''}`} aria-current={p.id === current ? 'page' : undefined}>
            <Icon name={p.icon} /><span>{t('nav')[p.id]}</span>
          </a>
        ))}
      </nav>

      <div className="dash-col">
        <Masthead lang={lang} title={t('nav')[current]}>
          <span className="who-name" dir="auto">{who}</span>
          <button type="button" className="chip icon-only" onClick={load} aria-busy={busy} aria-label={t('refresh')} title={t('refresh')}><Icon name="refresh" className={busy ? 'spin' : ''} /></button>
          <a className="chip icon-only" href="./poster.html" target="_blank" rel="noreferrer" aria-label={t('poster')} title={t('poster')}><Icon name="qr" /></a>
          <LangButton lang={lang} onToggle={toggleLang} />
          <button type="button" className="chip" onClick={() => sb.auth.signOut().then(load)}><Icon name="out" />{t('signOut')}</button>
        </Masthead>

        <main className="dash-wrap dash-main" ref={body}>
          {!busy && !role && who && <p className="note warn" role="status">{t('roleNote')}</p>}
          {role === 'viewer' && <p className="note" role="status">{t('readOnly')}</p>}
          {loadErr && <p className="note bad" role="alert">{t('loadFail')}: {loadErr}</p>}
          {current === 'overview' && <Overview s={s} {...common} />}
          {current === 'analytics' && <AnalyticsPage {...common} />}
          {current === 'users' && role === 'admin' && <Users sb={sb} t={t} lang={lang} onSessionEnd={endSession} />}
          {current === 'reports' && <Reports {...common} f={f} setF={setF} />}
          {current === 'actions' && <Actions {...common} onStatus={setActionStatus} canEdit={canEdit} />}
          {current === 'inspections' && <Inspections t={t} lang={lang} ready={ready2} sites={sites} templates={tpls} inspections={insp} who={who}
            onSaveTemplate={saveTemplate} onSubmit={submitInspection} canEdit={canEdit} />}
          {current === 'investigations' && <Investigations t={t} word={word} lang={lang} ready={ready2} sites={sites} reports={reports} investigations={invs}
            onSave={saveInvestigation} preset={invFor} clearPreset={() => setInvFor(null)} onOpen={setOpen} canEdit={canEdit} />}
        </main>
        <Footband lang={lang} />
      </div>

      {open && <ReportPanel r={open} files={files[open.id] || []} t={t} word={word} lang={lang} ready={ready}
        acts={byObs[open.id] || []} log={log.filter(l => l.observation_id === open.id)}
        onClose={() => setOpen(null)} onStatus={changeStatus} onFile={openFile} onAddAction={a => addAction(open, a)} onActionStatus={setActionStatus}
        onRisk={(sv, lk) => setRisk(open, sv, lk)} invs={invs.filter(i => i.observation_id === open.id)} ready2={ready2}
        onInvestigate={() => { setInvFor(open.id); setOpen(null); go('/dashboard/investigations'); }} canEdit={canEdit} />}
    </div>
  );
}
