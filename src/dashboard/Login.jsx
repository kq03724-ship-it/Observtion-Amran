import { useState } from 'react';
import { Brand, LangButton } from '../components/Brand.jsx';
import BlurText from '../components/BlurText.jsx';
import StarBorder from '../components/StarBorder.jsx';
import LightRays from '../components/LightRays.jsx';

export default function Login({ sb, t, lang, toggleLang, onIn }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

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
        <p className="note">{t('loginNote')}</p>
        <a className="back-link" href="#/">{t('home')}</a>
      </form>
    </div>
  );
}
