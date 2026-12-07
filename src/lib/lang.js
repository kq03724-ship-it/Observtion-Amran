import { useEffect, useState } from 'react';

const KEY = 'refiq-lang';
const initial = () => { try { const l = localStorage.getItem(KEY); return l === 'en' || l === 'ar' ? l : 'ar'; } catch { return 'ar'; } };

/** Shared Arabic/English switch: sets <html lang/dir> so the whole page flips between RTL and LTR. */
export function useLang(titles) {
  const [lang, setLang] = useState(initial);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    if (titles) document.title = titles[lang];
    try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
  }, [lang, titles]);
  return [lang, () => setLang(l => (l === 'ar' ? 'en' : 'ar'))];
}

/** Today's date (local time) as YYYY-MM-DD. */
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
/** Dates shown with Western digits in both languages, as on the original site. */
export const fmtDate = (iso, lang) => (iso ? new Date(iso.length === 10 ? iso + 'T00:00' : iso)
  .toLocaleDateString(lang === 'ar' ? 'ar-OM-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
