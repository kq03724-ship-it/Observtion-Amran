import { useMemo } from 'react';
import { useLang, fmtDate } from '../lib/lang';
import { sentList } from '../lib/history';
import Icon from '../components/Icon.jsx';
import { Brand, LangButton } from '../components/Brand.jsx';
import BlurText from '../components/BlurText.jsx';
import StarBorder from '../components/StarBorder.jsx';
import LightRays from '../components/LightRays.jsx';
import Strata from '../components/Strata.jsx';
import Reveal from '../components/Reveal.jsx';
import './home.css';

const S = {
  ar: { title: 'رفيق · بطاقة ملاحظة السلامة', tag: 'بطاقة ملاحظة السلامة', h1: 'شاهدت شيئاً في الموقع؟',
    lede: 'سجّل ملاحظتك، وتصل مباشرة إلى فريق السلامة في مؤسسة عمران.', start: 'ملاحظة جديدة',
    unsafe: 'سلوك غير آمن', unsafeHint: 'تصرّف أو حالة قد تؤدي إلى ضرر', safe: 'سلوك آمن', safeHint: 'تصرّف إيجابي ينبغي تشجيعه',
    mine: 'بلاغاتي من هذا الجهاز', none: 'لم ترسل أي بلاغ من هذا الجهاز بعد.', foot: 'كل ملاحظة تصنع بيئة عمل أكثر أماناً', staff: 'دخول فريق السلامة',
    types: { 'Unsafe Act': 'سلوك غير آمن', 'Safe Act': 'سلوك آمن' } },
  en: { title: 'Refiq · HSE Observation Card', tag: 'HSE Observation Card', h1: 'Spotted something on site?',
    lede: 'Record your observation and it goes straight to the AMRAN HSE team.', start: 'New observation',
    unsafe: 'Unsafe Act', unsafeHint: 'A behavior or condition that may lead to harm', safe: 'Safe Act', safeHint: 'A positive behavior that should be encouraged',
    mine: 'My reports from this device', none: 'No reports sent from this device yet.', foot: 'Every report makes a safer workplace', staff: 'HSE team login',
    types: {} },
};
const TITLES = { ar: S.ar.title, en: S.en.title };

export default function Home() {
  const [lang, toggleLang] = useLang(TITLES);
  const s = S[lang];
  const mine = useMemo(sentList, []);
  return (
    <div className="home">
      <section className="home-hero">
        <div className="home-rays"><LightRays color="#5b9cff" speed={0.35} spread={0.8} length={1.2} intensity={0.7} origin={lang === 'ar' ? 0.2 : 0.8} /></div>
        <div className="home-wrap">
          <header className="top"><Brand lang={lang} tag={s.tag} /><LangButton lang={lang} onToggle={toggleLang} /></header>
          <div className="home-stage">
          <div className="home-copy">
            <BlurText as="h1" key={lang} text={s.h1} />
            <p>{s.lede}</p>
            <StarBorder as="a" href="#/new" color="#f5a524" radius={18} className="home-cta" innerClassName="btn primary big">
              <Icon name="doc" />{s.start}
            </StarBorder>
          </div>
          <div className="home-art"><img src="/brand/refiq-icon-clean.png" width="397" height="424" alt="" /></div>
          </div>
        </div>
        <Strata />
      </section>

      <main className="home-wrap home-body">
        <div className="quick">
          <a className="quick-card unsafe" href="#/new?type=unsafe">
            <span className="quick-ic"><Icon name="warn" /></span>
            <span><b>{s.unsafe}</b><small>{s.unsafeHint}</small></span>
          </a>
          <a className="quick-card safe" href="#/new?type=safe">
            <span className="quick-ic"><Icon name="shield" /></span>
            <span><b>{s.safe}</b><small>{s.safeHint}</small></span>
          </a>
        </div>

        <Reveal as="section" className="mine" aria-labelledby="mine-h">
          <h2 id="mine-h">{s.mine}</h2>
          {mine.length ? (
            <ul>
              {mine.map(m => (
                <li key={m.ref}>
                  <span className={`dot ${m.type === 'Unsafe Act' ? 'unsafe' : 'safe'}`} aria-hidden="true" />
                  <b dir="ltr">{m.ref}</b>
                  <span>{s.types[m.type] || m.type}{m.site ? ` · ${m.site}` : ''}</span>
                  <time dateTime={m.at}>{fmtDate(m.at, lang)}</time>
                </li>
              ))}
            </ul>
          ) : <p className="muted-light">{s.none}</p>}
        </Reveal>

        <footer className="home-foot">
          <p>{s.foot}</p>
          <a className="staff" href="#/dashboard">{s.staff}</a>
        </footer>
      </main>
    </div>
  );
}
