import { useState } from 'react';
import { Brand, LangButton } from '../components/Brand.jsx';
import BlurText from '../components/BlurText.jsx';
import StarBorder from '../components/StarBorder.jsx';
import LightRays from '../components/LightRays.jsx';
import { HSE } from '../lib/supabase';

export default function Login({ sb, t, lang, toggleLang, onIn, linkError }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(linkError ? t('linkBad') : '');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  // Emails a link to choose a new password. The same message shows whether or not the email exists.
  async function forgot() {
    setErr(''); setInfo('');
    if (!email.trim()) { setErr(t('forgotNeedEmail')); return; }
    setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: HSE.formUrl || window.location.href.split('#')[0] });
    setBusy(false);
    if (error && /rate|seconds/i.test(error.message)) { setErr(t('usrErr').rate_limit); return; }
    setInfo(t('forgotSent'));
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) { setErr(`${t('loginFail')} — ${error.message}`); return; }
    setPw(''); onIn();
  }

  return (
    <div className="login-page">
      <div className="page-rays"><LightRays color="#3b82f6" speed={0.35} intensity={0.7} origin={0.5} /></div>
      <form className="login" onSubmit={submit} noValidate={false}>
        <div className="login-top"><Brand lang={lang} tag={t('tag')} /><LangButton lang={lang} onToggle={toggleLang} /></div>
        <BlurText as="h1" key={lang} text={t('loginTitle')} />
        <label className="fld"><span>{t('email')}</span>
          <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} dir="ltr" /></label>
        <label className="fld"><span>{t('password')}</span>
          <input type="password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)} dir="ltr" /></label>
        <StarBorder color="#fff" radius={14} className="login-btn" innerClassName="btn amber" disabled={busy}>{busy ? t('loggingIn') : t('login')}</StarBorder>
        <p className="err" role="alert">{err}</p>
        {info && <p className="note ok-text" role="status">{info}</p>}
        <button type="button" className="link-btn forgot" onClick={forgot} disabled={busy}>{t('forgot')}</button>
        <p className="note">{t('loginNote')}</p>
        <a className="back-link" href="#/">{t('home')}</a>
      </form>
    </div>
  );
}

/** Shown after opening an invitation or password-reset email: the link has signed the person in; now they choose a password. */
export function SetPassword({ sb, t, lang, toggleLang, onDone }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (pw.length < 8) { setErr(t('pwShort')); return; }
    if (pw !== pw2) { setErr(t('pwMismatch')); return; }
    setBusy(true); setErr('');
    const { error } = await sb.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setPw(''); setPw2(''); onDone();
  }

  return (
    <div className="login-page">
      <div className="page-rays"><LightRays color="#3b82f6" speed={0.35} intensity={0.7} origin={0.5} /></div>
      <form className="login" onSubmit={submit}>
        <div className="login-top"><Brand lang={lang} tag={t('tag')} /><LangButton lang={lang} onToggle={toggleLang} /></div>
        <BlurText as="h1" key={lang} text={t('setPwTitle')} />
        <p className="note">{t('setPwNote')}</p>
        <label className="fld"><span>{t('newPw')}</span>
          <input type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={e => setPw(e.target.value)} dir="ltr" /></label>
        <label className="fld"><span>{t('newPw2')}</span>
          <input type="password" autoComplete="new-password" required minLength={8} value={pw2} onChange={e => setPw2(e.target.value)} dir="ltr" /></label>
        <StarBorder color="#fff" radius={14} className="login-btn" innerClassName="btn amber" disabled={busy}>{busy ? t('loggingIn') : t('setPwSave')}</StarBorder>
        <p className="err" role="alert">{err}</p>
      </form>
    </div>
  );
}
