import { useEffect, useRef, useState } from 'react';
import { STEPS, UI } from './steps.js';
import { HSE } from '../lib/supabase';
import { pub } from '../lib/publicClient';
import { pickSites } from '../lib/sites';
import { useLang, today, fmtDate } from '../lib/lang';
import { remember } from '../lib/history';
import Icon from '../components/Icon.jsx';
import { LangButton } from '../components/Brand.jsx';
import Masthead, { Footband, Panel } from '../components/Masthead.jsx';
import BlurText from '../components/BlurText.jsx';
import StarBorder from '../components/StarBorder.jsx';
import './form.css';

const MAX = 10 * 1024 * 1024;  // the evidence bucket's limit
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf';
const TITLES = { ar: UI.ar.title, en: UI.en.title };
const sb = pub;
const mb = n => (n < 1048576 ? Math.ceil(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB');
// The home screen and the QR poster open the card with ?type=safe or ?type=unsafe already chosen.
const TYPE = { safe: 'Safe Act', unsafe: 'Unsafe Act' };

const blank = (form, preset = '') => ({ site_id: form?.site?.id || '', location: '', department: '', classification: preset,
  severity: preset === 'Safe Act' ? 'Low' : '', date: today(),
  findings: '', evidence: null, status: '', observer: '' });

/** Big phone photos are scaled down so they fit the 10 MB limit and upload faster on mobile data. */
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size <= 3 * 1024 * 1024) return file;
  const url = URL.createObjectURL(file), img = new Image();
  img.src = url;
  await img.decode();
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
  return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
}

export default function FormPage({ preset }) {
  const PRESET = TYPE[preset] || TYPE[new URLSearchParams(window.location.search).get('type')] || '';
  const [lang, toggleLang] = useLang(TITLES);
  const u = UI[lang];
  const [form, setForm] = useState(null);          // the public form definition from get_public_form
  const [loadError, setLoadError] = useState(null);
  const [data, setData] = useState(() => blank(null, PRESET));
  const [step, setStep] = useState(0);
  const [sentRef, setSentRef] = useState(null);
  const [thumb, setThumb] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [sendErr, setSendErr] = useState('');
  const [sending, setSending] = useState(false);
  const focusNext = useRef(false);
  const n = STEPS.length;

  const sites = form ? pickSites(form.site ? [form.site] : form.sites || []) : [];
  // Choosing "Safe Act" pre-selects Low severity (it can still be changed).
  const set = (k, v) => setData(d => ({ ...d, [k]: v, ...(k === 'classification' && v === 'Safe Act' && !d.severity ? { severity: 'Low' } : {}) }));

  function valid(i, d = data) {
    const k = STEPS[i].key, v = d[k];
    if (k === 'evidence') return true;  // optional
    if (k === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= today();
    if (k === 'location' && !d.site_id) return false;
    return String(v).trim() !== '';
  }
  const firstGap = () => { const i = STEPS.findIndex((_, j) => !valid(j)); return i < 0 ? n : i; };

  useEffect(() => {
    let live = true;
    (async () => {
      let res;
      if (!sb) res = { error: { message: 'No connection settings' } };
      else if (!HSE.formToken) res = { error: { message: 'The form link is not set in config.js yet' } };
      else {
        // supabase.rpc() returns a thenable builder without .catch(), so use try/await.
        try { res = await sb.rpc('get_public_form', { p_token: HSE.formToken }); }
        catch (e) { res = { error: e }; }
      }
      if (!live) return;
      if (res.error || !res.data || res.data.require_login) { setLoadError(res.error?.message || ''); return; }
      setForm(res.data);
      setData(d => ({ ...d, site_id: res.data.site?.id || '' }));
    })();
    return () => { live = false; };
  }, []);

  // After a step change, put the cursor in the field (or bring the card into view for the file step).
  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    const card = document.getElementById('card'), f = card?.querySelector('#f');
    if (f && f.type !== 'file' && f.type !== 'radio') f.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [step, sentRef]);

  const go = d => {
    if (d > 0 && !valid(step)) return;
    focusNext.current = true;
    setStep(s => Math.min(Math.max(s + d, 0), n));
  };

  async function pickFile(file) {
    if (!file) return;
    if (!ACCEPT.split(',').includes(file.type)) { setFileErr(u.badType); return; }
    file = await shrink(file).catch(() => file);
    if (file.size > MAX) { setFileErr(u.tooBig); return; }
    if (thumb) URL.revokeObjectURL(thumb);
    setThumb(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
    setFileErr('');
    set('evidence', file);
  }

  function dropFile() {
    if (thumb) URL.revokeObjectURL(thumb);
    setThumb(''); set('evidence', null);
  }

  async function submit() {
    setSending(true); setSendErr('');
    try {
      const paths = [], names = [];
      if (data.evidence) {
        const ext = (data.evidence.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
        const path = `public/${form.upload_key}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
        const up = await sb.storage.from('evidence').upload(path, data.evidence, { contentType: data.evidence.type });
        if (up.error) throw up.error;
        paths.push(path); names.push(data.evidence.name);
      }
      const res = await sb.rpc('submit_public_form', {
        p_token: HSE.formToken, p_paths: paths, p_file_names: names,
        p_payload: {
          obs_type: data.classification, site_id: data.site_id, location: data.location.trim(), finding_date: data.date,
          description: data.findings.trim(), resolution_state: data.status, reporter_name: data.observer.trim(),
          reported_severity: data.severity, ...(data.department.trim() ? { department: data.department.trim() } : {}),
        },
      });
      if (res.error) throw res.error;
      setSentRef(res.data);
      remember({ ref: String(res.data), at: new Date().toISOString(), type: data.classification, site: siteName(data.site_id) || '' });
      focusNext.current = true;
    } catch (e) {
      setSendErr(`${u.notSent} (${e.message || e})`);
    }
    setSending(false);
  }

  function again() {
    if (thumb) URL.revokeObjectURL(thumb);
    setThumb('');
    setData(d => ({ ...blank(form, PRESET), site_id: d.site_id, observer: d.observer }));  // keep site and name for the next report
    setSentRef(null); setSendErr(''); focusNext.current = true; setStep(0);
  }

  const done = sentRef || step === n, reach = firstGap();
  const siteName = id => sites.find(x => x.id === id)?.name;

  function shown(s) {
    const v = data[s.key];
    if (s.key === 'location') {
      const text = [siteName(data.site_id), v.trim(), data.department.trim()].filter(Boolean).join('، ');
      return text ? <span className="v" dir="auto">{text}</span> : <span className="v empty">—</span>;
    }
    if (!v) return <span className="v empty">—</span>;
    if (s.options) { const o = s.options.find(o => o.value === v); return <span className={`badge ${o.cls}`}>{o[lang]}</span>; }
    if (s.key === 'date') return <span className="v">{fmtDate(v, lang)}</span>;
    return <span className="v" dir="auto">{s.key === 'evidence' ? v.name : v}</span>;
  }

  function field(s) {
    const v = data[s.key];
    const enter = e => { if (e.key === 'Enter') { e.preventDefault(); go(1); } };
    const qid = `q-${s.key}`;
    if (s.type === 'location') return (
      <>
        {!form.site && (
          <div className="opts sites" role="radiogroup" aria-label={u.site}>
            {sites.map(x => (
              <label className="opt site" key={x.id}>
                <input type="radio" name="site" value={x.id} checked={x.id === data.site_id} onChange={() => set('site_id', x.id)} />
                <span>{x.name}</span>
              </label>
            ))}
          </div>
        )}
        <input type="text" id="f" aria-labelledby={qid} dir="auto" maxLength={s.max} placeholder={s.ph[lang]} autoComplete="off"
          value={data.location} onChange={e => set('location', e.target.value)} onKeyDown={enter} />
        <input type="text" className="sub-input" dir="auto" maxLength={80} placeholder={s.dept[lang]} aria-label={s.dept[lang]} autoComplete="off"
          value={data.department} onChange={e => set('department', e.target.value)} onKeyDown={enter} />
      </>
    );
    if (s.type === 'text') return (
      <input type="text" id="f" aria-labelledby={qid} dir="auto" maxLength={s.max} placeholder={s.ph[lang]} autoComplete="name"
        value={v} onChange={e => set(s.key, e.target.value)} onKeyDown={enter} />
    );
    if (s.type === 'textarea') return (
      <>
        <textarea id="f" aria-labelledby={qid} dir="auto" maxLength={s.max} placeholder={s.ph[lang]} value={v}
          onChange={e => set(s.key, e.target.value)} />
        <span className="count" aria-hidden="true">{v.length} / {s.max}</span>
      </>
    );
    if (s.type === 'date') {
      const d = valid(step) ? new Date(data.date + 'T00:00') : null;
      return (
        <div className="daterow">
          <input type="date" id="f" aria-labelledby={qid} max={today()} value={v} onChange={e => set('date', e.target.value)} />
          <div className="cal" aria-hidden="true">
            <small>{d ? d.toLocaleString(lang === 'ar' ? 'ar-OM-u-nu-latn' : 'en', { month: 'short', year: 'numeric' }) : ''}</small>
            <b>{d ? d.getDate() : ''}</b>
          </div>
        </div>
      );
    }
    if (s.type === 'choice') return (
      <div className="opts" role="radiogroup" aria-labelledby={qid}>
        {s.options.map(o => (
          <label className={`opt ${o.cls}`} key={o.value}>
            <input type="radio" name={s.key} value={o.value} checked={v === o.value} onChange={() => set(s.key, o.value)} />
            <Icon name={o.icon} /><span>{o[lang]}</span>
          </label>
        ))}
      </div>
    );
    return v ? (
      <div className="file">
        {thumb ? <img src={thumb} alt="" /> : <span className="doc"><Icon name="doc" /></span>}
        <span className="meta"><b dir="auto">{v.name}</b><small>{mb(v.size)} · ≤ 10 MB</small></span>
        <span className="ok"><Icon name="check" /></span>
        <button type="button" className="icon-btn" aria-label={u.remove} title={u.remove} onClick={dropFile}><Icon name="close" /></button>
      </div>
    ) : (
      <>
        <label className="drop">
          <input type="file" id="f" accept={ACCEPT} aria-labelledby={qid} onChange={e => pickFile(e.target.files[0])} />
          <Icon name="upload" /><b>{u.addFile}</b><small>{u.fileHint}</small>
        </label>
        <p className="err" role="alert">{fileErr}</p>
      </>
    );
  }

  function card() {
    if (loadError !== null) return (
      <div className="done-box"><img className="illus" src="./illustrations/offline.svg" alt="" width="220" height="165" /><h1>{u.unavailable}</h1><p className="muted">{u.contact}{loadError ? <><br /><small dir="ltr">{loadError}</small></> : null}</p></div>
    );
    if (!form) return <div className="done-box"><span className="spinner" aria-hidden="true" /><p className="muted">{u.loading}</p></div>;
    if (sentRef) return (
      <div className="done-box">
        <img className="illus" src="./illustrations/submit-success.svg" alt="" width="240" height="180" />
        <div className="kicker">{u.report} <span dir="ltr">{sentRef}</span></div>
        <BlurText as="h1" key={'t' + lang} text={u.thanks} />
        <p className="muted">{u.reviewed}</p>
        <p className="stay">{u.stay}</p>
        <button type="button" className="btn primary" onClick={again} id="f">+ {u.again}</button>
      </div>
    );
    if (step === n) return (
      <>
        <div className="done-box">
          <div className="big-ok"><Icon name="check" /></div>
          <BlurText as="h1" key={'r' + lang} text={data.evidence ? u.readyAll : u.ready} />
          <p className="muted">{u.check}</p>
          <StarBorder color="#f5b324" radius={18} className="big-wrap" innerClassName="btn primary big" type="button" onClick={submit} disabled={sending} id="f">
            {sending ? u.sending : u.submit}
          </StarBorder>
          <p className="err" role="alert">{sendErr}</p>
        </div>
        <div className="nav"><button type="button" className="btn ghost" onClick={() => go(-1)}><span className="arr back">→</span> {u.back}</button></div>
      </>
    );
    const s = STEPS[step];
    const hint = (s.hints && s.hints[data[s.key]]) || s.hint;
    const next = step === n - 1 ? u.review : s.key === 'evidence' && !data.evidence ? u.skip : u.next;
    return (
      <>
        <div className="q"><span className={`q-ic ${s.icon}`}><Icon name={s.icon} /></span>
          <div><div className="kicker">{u.step} {step + 1} · {s.label[lang]}</div>
            <BlurText as="h1" id={`q-${s.key}`} key={step + lang} text={s.q[lang]} /></div>
        </div>
        <div className="field" key={s.key}>{field(s)}</div>
        <div className="hint"><Icon name="shield" /><p>{hint[lang]}</p></div>
        <div className="nav">
          <button type="button" className="btn ghost" hidden={!step} onClick={() => go(-1)}><span className="arr back">→</span> {u.back}</button>
          <button type="button" className="btn primary" disabled={!valid(step)} onClick={() => go(1)}>{next} <span className="arr">←</span></button>
        </div>
      </>
    );
  }

  return (
    <div className="form-page">
      <Masthead lang={lang}>
        <LangButton lang={lang} onToggle={toggleLang} />
        <a className="chip" href="#/"><Icon name="home" />{u.home}</a>
      </Masthead>
      <div className="wrap">
        <div className="progress" aria-hidden="true">
          <span>{sentRef ? u.sent : done ? u.complete : `${u.step} ${step + 1} ${u.of} ${n}`}</span>
          <span className="dashes">{STEPS.map((_, i) => <i key={i} className={done || i < step ? 'done' : i === step ? 'cur' : ''} />)}</span>
        </div>
        <main className="grid">
          <Panel className="card-panel" icon={<Icon name="doc" />} title={u.card}>
            <div className="card" id="card" aria-live="polite">{card()}</div>
          </Panel>
          <Panel as="aside" className="sum" icon={<Icon name="flag" />} title={u.summary} aria-label={u.summary}>
            <ol>
              {STEPS.map((s, i) => {
                const open = form && !sentRef && i <= reach;
                return (
                  <li key={s.key} className={`${i === step && !sentRef ? 'cur' : ''}${open || sentRef ? '' : ' locked'}`}>
                    <button type="button" disabled={!open} onClick={() => { focusNext.current = true; setStep(i); }}>
                      <span className="s-ic"><Icon name={s.icon} /></span>
                      <span className="s-txt"><small>{s.label[lang]}</small>{shown(s)}</span>
                      {(s.key === 'evidence' ? data.evidence : valid(i)) ? <span className="ok"><Icon name="check" /></span> : <span />}
                    </button>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </main>
        <p className="foot">{u.foot}</p>
      </div>
      <Footband lang={lang} />
    </div>
  );
}
