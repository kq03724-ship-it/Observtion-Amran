import { DONE } from './i18n.js';

const DAY = 864e5;
export const ageDays = (r, now = Date.now()) => Math.max(0, Math.floor((now - new Date(r.created_at)) / DAY));
export const findingDay = r => r.submission?.payload?.finding_date || r.created_at.slice(0, 10);
// Severity as the reporter chose it on the card (Low/Medium/High); the supervisor's risk matrix result is r.risk_level.
export const severity = r => r.risk_level || r.submission?.payload?.reported_severity || '';
export const department = r => r.submission?.payload?.department || '';
export const isLate = (a, today = new Date().toISOString().slice(0, 10)) => a.status !== 'Done' && a.due_date < today;
export const kind = r => (r.type === 'Unsafe Act' ? 'unsafe' : r.type === 'Safe Act' ? 'safe' : 'other');

/** Every number the overview and analysis pages show, computed once from the loaded reports. */
export function summarize(reports, lang, months = 6, actions = []) {
  const loc = lang === 'ar' ? 'ar-OM-u-nu-latn' : 'en';
  const now = Date.now();
  const open = reports.filter(r => !DONE.includes(r.status));
  const count = (k, v) => reports.filter(r => r[k] === v).length;
  const unsafe = count('type', 'Unsafe Act'), closed = count('status', 'Closed');

  const trend = [], base = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const m = new Date(base.getFullYear(), base.getMonth() - i, 1);
    trend.push({ key: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`, label: m.toLocaleString(loc, { month: 'short' }), unsafe: 0, safe: 0, other: 0 });
  }
  reports.forEach(r => { const m = trend.find(x => x.key === r.created_at.slice(0, 7)); if (m) m[kind(r)]++; });

  const siteMap = {};
  reports.forEach(r => {
    const k = r.site?.name || '—';
    const s = (siteMap[k] ||= { name: k, value: 0, part: 0, open: 0, aging: [0, 0, 0, 0] });
    s.value++; if (r.type === 'Unsafe Act') s.part++;
    if (!DONE.includes(r.status)) { s.open++; const a = ageDays(r, now); s.aging[a <= 7 ? 0 : a <= 14 ? 1 : a <= 30 ? 2 : 3]++; }
  });
  const sites = Object.values(siteMap).sort((a, b) => b.value - a.value);

  const tally = (list, keyOf) => {
    const m = {};
    list.forEach(r => { const k = keyOf(r); if (k) m[k] = (m[k] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const states = tally(reports, r => r.status);
  const types = tally(reports, r => r.type);
  const places = tally(reports, r => (r.location || '').trim()).slice(0, 8);
  const days = Array.from({ length: 7 }, (_, i) => ({
    key: String(i), label: new Date(2024, 0, 7 + i).toLocaleString(loc, { weekday: 'short' }), unsafe: 0, safe: 0, other: 0 }));
  reports.forEach(r => { days[new Date(findingDay(r) + 'T00:00').getDay()][kind(r)]++; });
  const oldest = [...open].sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(0, 6);

  const sev = ['High', 'Medium', 'Low'].map(k => [k, reports.filter(r => severity(r) === k).length]);
  const today = new Date().toISOString().slice(0, 10);
  const ca = {
    total: actions.length,
    open: actions.filter(a => a.status === 'Open').length,
    progress: actions.filter(a => a.status === 'In Progress').length,
    done: actions.filter(a => a.status === 'Done').length,
    late: actions.filter(a => isLate(a, today)).length,
    onTime: (() => { const d = actions.filter(a => a.status === 'Done' && a.completed_at); return d.length ? Math.round(d.filter(a => a.completed_at.slice(0, 10) <= a.due_date).length / d.length * 100) : 0; })(),
  };

  return {
    sev, high: sev[0][1], ca,
    total: reports.length, unsafe, safe: count('type', 'Safe Act'), fresh: count('status', 'New'),
    working: count('status', 'Under Review') + count('status', 'Action Assigned'), closed, open: open.length,
    closure: reports.length ? Math.round((closed / reports.length) * 100) : 0,
    unsafeShare: reports.length ? Math.round((unsafe / reports.length) * 100) : 0,
    avgAge: open.length ? Math.round(open.reduce((s, r) => s + ageDays(r, now), 0) / open.length) : 0,
    trend, sites, states, types, places, days, oldest,
  };
}
