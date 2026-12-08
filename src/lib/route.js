import { useEffect, useState } from 'react';

// Hash routes work the same in a browser and inside the Android/iPhone app (Capacitor serves local files).
//   #/                    home
//   #/new[?type=safe]     observation card
//   #/dashboard[/page]    supervisor area: overview | analytics | reports

// Links in Supabase emails (invitation / password reset) open the site as #access_token=…&type=invite (or #error=…).
// Remember what kind of link it was for this tab, then show the supervisor area, where the sign-in client reads the
// token and asks the person to choose a password.
const AUTH_KEY = 'refiq-auth-link';
const isAuthHash = h => /^#\/?(access_token|error|error_code|error_description)=/.test(h);
if (isAuthHash(window.location.hash)) {
  const p = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''));
  try { sessionStorage.setItem(AUTH_KEY, p.get('access_token') ? (p.get('type') || 'link') : 'error'); } catch { /* storage off: link still signs in */ }
}
export const authLink = () => { try { return sessionStorage.getItem(AUTH_KEY); } catch { return null; } };
export const clearAuthLink = () => { try { sessionStorage.removeItem(AUTH_KEY); } catch { /* nothing to clear */ } };

const parse = () => {
  if (isAuthHash(window.location.hash)) return { name: 'dashboard', sub: '', search: new URLSearchParams() };
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'admin') parts[0] = 'dashboard';  // old links
  const search = new URLSearchParams(qs || window.location.search);
  return { name: parts[0] || 'home', sub: parts[1] || '', search };
};

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = path => { window.location.hash = path; };
