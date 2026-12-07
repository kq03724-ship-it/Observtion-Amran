import LightRays from './LightRays.jsx';
import BlurText from './BlurText.jsx';

const TAG = {
  ar: { system: 'منصة رفيق لإدارة السلامة والصحة المهنية', motto: 'Safer Workplace … A Better Tomorrow' },
  en: { system: 'Refiq HSE Management Platform', motto: 'Safer Workplace … A Better Tomorrow' },
};

/** The navy masthead from the Refiq reference design: icon + REFIQ رفيق, the platform line, a plant photo fading in from the side. */
export default function Masthead({ lang, children, title, big }) {
  const t = TAG[lang];
  return (
    <header className={`mast${big ? ' big' : ''}`}>
      <div className="mast-photo" aria-hidden="true" />
      <LightRays color="#7fb0ff" speed={0.3} spread={0.8} length={1.1} intensity={0.45} origin={lang === 'ar' ? 0.15 : 0.85} />
      <div className="mast-inner">
        <a className="mast-brand" href="#/" aria-label={lang === 'ar' ? 'رفيق، الرئيسية' : 'Refiq home'}>
          <img src="./brand/refiq-icon-160.png" width="56" height="56" alt="" />
          <span className="mast-name"><b><span lang="en">REFIQ</span><i aria-hidden="true" /><span lang="ar">رفيق</span></b><small lang="en">HSE Management System</small></span>
        </a>
        <div className="mast-line"><b>{t.system}</b><small lang="en">{t.motto}</small></div>
        <div className="mast-actions">{children}</div>
      </div>
      {title && <div className="mast-title"><BlurText as="h1" key={title} text={title} /></div>}
    </header>
  );
}

const FOOT = {
  ar: ['بيئة عمل أكثر أماناً', 'متابعة دقيقة وشفافة', 'التزام بالمعايير'],
  en: ['A safer workplace', 'Clear, accurate follow-up', 'Commitment to standards'],
};

export function Footband({ lang }) {
  return (
    <footer className="footband">
      <b lang="en">REFIQ – Your Trusted Partner in HSE Excellence</b>
      <ul>{FOOT[lang].map(x => <li key={x}>{x}</li>)}</ul>
      <span className="footband-logo"><img src="./logo-amran.webp" width="96" height="36" alt="AMRAN Establishment L.L.C · Since 1978" /></span>
    </footer>
  );
}

/** White module card with the navy title bar used across the reference design. */
export function Panel({ icon, title, tools, children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`panel-card ${className}`} {...rest}>
      <div className="panel-bar">
        <h2>{icon}{title}</h2>
        {tools && <div className="panel-tools">{tools}</div>}
      </div>
      <div className="panel-body">{children}</div>
    </Tag>
  );
}
