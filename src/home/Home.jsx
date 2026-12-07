import { useMemo, useState } from 'react';
import { useLang, fmtDate } from '../lib/lang';
import { sentList } from '../lib/history';
import Icon from '../components/Icon.jsx';
import { LangButton } from '../components/Brand.jsx';
import StarBorder from '../components/StarBorder.jsx';
import Masthead, { Footband, Panel } from '../components/Masthead.jsx';
import Track, { TRACK_TEXT } from '../components/Track.jsx';
import Reveal from '../components/Reveal.jsx';
import './home.css';

const S = {
  ar: { title: 'رفيق · نظام إدارة السلامة', h1: 'شاهدت شيئاً في الموقع؟', lede: 'سجّل ملاحظتك، وتصل مباشرة إلى فريق السلامة في مؤسسة عمران.',
    report: 'تسجيل البلاغات', start: 'ملاحظة جديدة',
    unsafe: 'سلوك غير آمن', unsafeHint: 'تصرّف أو حالة قد تؤدي إلى ضرر', safe: 'سلوك آمن', safeHint: 'تصرّف إيجابي ينبغي تشجيعه',
    mine: 'بلاغاتي من هذا الجهاز', none: 'لم ترسل أي بلاغ من هذا الجهاز بعد.', track: 'تتبّع', staff: 'دخول فريق السلامة',
    types: { 'Unsafe Act': 'سلوك غير آمن', 'Safe Act': 'سلوك آمن' } },
  en: { title: 'Refiq · HSE Management System', h1: 'Spotted something on site?', lede: 'Record your observation and it goes straight to the AMRAN HSE team.',
    report: 'Report an observation', start: 'New observation',
    unsafe: 'Unsafe Act', unsafeHint: 'A behavior or condition that may lead to harm', safe: 'Safe Act', safeHint: 'A positive behavior that should be encouraged',
    mine: 'My reports from this device', none: 'No reports sent from this device yet.', track: 'Track', staff: 'HSE team login',
    types: {} },
};
const TITLES = { ar: S.ar.title, en: S.en.title };

export default function Home() {
  const [lang, toggleLang] = useLang(TITLES);
  const s = S[lang];
  const mine = useMemo(sentList, []);
  const [trackRef, setTrackRef] = useState('');

  return (
    <div className="home">
      <Masthead lang={lang} big title={s.h1}>
        <LangButton lang={lang} onToggle={toggleLang} />
        <a className="chip" href="#/dashboard"><Icon name="user" />{s.staff}</a>
      </Masthead>

      <main className="home-grid">
        <Panel className="home-report" icon={<Icon name="doc" />} title={s.report}>
          <p className="lede">{s.lede}</p>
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
          <StarBorder as="a" href="#/new" color="#f5a524" radius={14} className="home-cta" innerClassName="btn primary big">
            <Icon name="doc" />{s.start}
          </StarBorder>
        </Panel>

        <Reveal as="div" className="home-side">
          <Panel icon={<Icon name="search" />} title={TRACK_TEXT[lang].title}>
            <Track lang={lang} key={trackRef} initial={trackRef} />
          </Panel>
          <Panel icon={<Icon name="flag" />} title={s.mine}>
            {mine.length ? (
              <ul className="mine">
                {mine.map(m => (
                  <li key={m.ref}>
                    <span className={`dot ${m.type === 'Unsafe Act' ? 'unsafe' : 'safe'}`} aria-hidden="true" />
                    <b dir="ltr">{m.ref}</b>
                    <span>{s.types[m.type] || m.type}{m.site ? `، ${m.site}` : ''}<time dateTime={m.at}>{fmtDate(m.at, lang)}</time></span>
                    <button type="button" className="link-btn" onClick={() => setTrackRef(m.ref)}>{s.track}</button>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">{s.none}</p>}
          </Panel>
        </Reveal>
      </main>
      <Footband lang={lang} />
    </div>
  );
}
