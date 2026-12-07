import Icon from './Icon.jsx';

/** The Refiq app icon and name, with the original AMRAN logo (shown as supplied, on a white plate so its colours stay true). */
export function Brand({ lang, tag }) {
  return (
    <div className="brand">
      <img className="app-icon" src="./brand/refiq-icon-160.png" width="52" height="52" alt="" />
      <span className="brand-name">
        <b>{lang === 'ar' ? 'رفيق' : 'Refiq'}</b>
        <small>{tag}</small>
      </span>
      <span className="logo-plate"><img src="./logo-amran.webp" width="118" height="44" alt="AMRAN Establishment L.L.C · Since 1978" /></span>
    </div>
  );
}

export function LangButton({ lang, onToggle }) {
  return (
    <button type="button" className="chip" onClick={onToggle} lang={lang === 'ar' ? 'en' : 'ar'}
      aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}>
      <Icon name="globe" />{lang === 'ar' ? 'English' : 'عربي'}
    </button>
  );
}
