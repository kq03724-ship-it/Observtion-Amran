import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { T } from './i18n.js';
import { makeClient } from '../lib/supabase';
import { siteLabel } from '../lib/sites';
import { useLang } from '../lib/lang';
import { go } from '../lib/route';
import { gsap, reducedMotion, scrollTop, ScrollTrigger } from '../lib/motion';
import Icon from '../components/Icon.jsx';
import { Brand, LangButton } from '../components/Brand.jsx';
import LightRays from '../components/LightRays.jsx';
import BlurText from '../components/BlurText.jsx';
import Login from './Login.jsx';
import Overview from './Overview.jsx';
import AnalyticsPage from './AnalyticsPage.jsx';
import Reports, { NO_FILTER } from './Reports.jsx';
import ReportPanel from './ReportPanel.jsx';
import { summarize } from './stats.js';
import './dashboard.css';

const sb = makeClient();
const TITLES = { ar: T.ar.title, en: T.en.title };
const PAGES = [
  { id: 'overview', icon: 'shield' },
  { id: 'analytics', icon: 'chart' },
  { id: 'reports', icon: 'doc' },
];

export default function Dashboard({ page }) {
  const [lang, toggleLang] = useLang(TITLES);
  const t = k => T[lang][k];
  const word = (group, v) => T[lang][group][v] || v;  // database values are English; show them in the chosen language
  const current = PAGES.some(p => p.id === page) ? page : 'overview';

  const [session, setSession] = useState(undefined);  // undefined = still checking
  const [reports, setReports] = useState([]);
  const [files, setFiles] = useState({});
  const [who, setWho] = useState('');
  const [roleNote, setRoleNote] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(NO_FILTER);
  const [open, setOpen] = useState(null);
  const body = useRef(null);

  const load = useCallback(async () => {
    if (!sb) { setSession(null); return; }
    const { data: { session } } = await sb.auth.getSession();
    setSession(session);
    if (!session) return;
    setBusy(true); setLoadErr('');
    const [obs, att, me] = await Promise.all([
      sb.from('observations')
        .select('id, ref, type, location, description, reporter_name, status, created_at, site:sites(name), submission:employee_form_submissions!observations_submission_id_fkey(payload)')
        .order('created_at', { ascending: false }),
      sb.from('attachments').select('entity_id, path, file_name').eq('entity_type', 'observation'),
      sb.from('profiles').select('role, active, full_name').eq('id', session.user.id).maybeSingle(),
    ]);
    setBusy(false);
    if (obs.error) { setLoadErr(obs.error.message); return; }
    const byReport = {};
    (att.data || []).forEach(a => (byReport[a.entity_id] ||= []).push(a));
    const p = me.data;
    setReports(obs.data.map(r => (r.site ? { ...r, site: { ...r.site, name: siteLabel(r.site.name) } } : r)));
    setFiles(byReport);
    setWho(p?.full_name || session.user.email);
    setRoleNote(!(p && p.active && ['admin', 'supervisor'].includes(p.role)));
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

  const s = useMemo(() => summarize(reports, lang), [reports, lang]);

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
    return '';
  }

  if (session === undefined) return <div className="boot" aria-busy="true" />;
  if (!session) return <Login sb={sb} t={t} lang={lang} toggleLang={toggleLang} onIn={load} />;

  const common = { reports, files, t, word, lang, onOpen: setOpen, goto };

  return (
    <div className="dash">
      <nav className="rail" aria-label={t('heading')}>
        <a className="rail-brand" href="#/" aria-label={t('home')}><img src="/brand/refiq-icon-160.png" alt="" width="44" height="44" /></a>
        {PAGES.map(p => (
          <a key={p.id} href={`#/dashboard/${p.id}`} className={`rail-link${p.id === current ? ' on' : ''}`} aria-current={p.id === current ? 'page' : undefined}>
            <Icon name={p.icon} /><span>{t('nav')[p.id]}</span>
          </a>
        ))}
      </nav>

      <div className="dash-col">
        <header className="dash-hero">
          <LightRays color="#5b9cff" speed={0.35} spread={0.75} length={1.1} intensity={0.6} origin={lang === 'ar' ? 0.85 : 0.15} />
          <div className="dash-wrap">
            <div className="dash-top">
              <Brand lang={lang} tag={t('tag')} />
              <div className="who">
                <span className="who-name" dir="auto">{who}</span>
                <button type="button" className="chip icon-only" onClick={load} aria-busy={busy} aria-label={t('refresh')} title={t('refresh')}><Icon name="refresh" className={busy ? 'spin' : ''} /></button>
                <a className="chip icon-only" href="/poster.html" target="_blank" rel="noreferrer" aria-label={t('poster')} title={t('poster')}><Icon name="qr" /></a>
                <LangButton lang={lang} onToggle={toggleLang} />
                <button type="button" className="chip" onClick={() => sb.auth.signOut().then(load)}><Icon name="out" />{t('signOut')}</button>
              </div>
            </div>
            <BlurText as="h1" key={lang + current} text={t('nav')[current]} />
            <p className="sub">{t('subtitle')}</p>
          </div>
        </header>

        <main className="dash-wrap dash-main" ref={body}>
          {roleNote && <p className="note warn" role="status">{t('roleNote')}</p>}
          {loadErr && <p className="note bad" role="alert">{t('loadFail')}: {loadErr}</p>}
          {current === 'overview' && <Overview s={s} {...common} />}
          {current === 'analytics' && <AnalyticsPage {...common} />}
          {current === 'reports' && <Reports {...common} f={f} setF={setF} />}
        </main>
      </div>

      {open && <ReportPanel r={open} files={files[open.id] || []} t={t} word={word} lang={lang}
        onClose={() => setOpen(null)} onStatus={changeStatus} onFile={openFile} />}
    </div>
  );
}
