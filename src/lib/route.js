import { useEffect, useState } from 'react';

// Hash routes work the same in a browser and inside the Android/iPhone app (Capacitor serves local files).
//   #/                    home
//   #/new[?type=safe]     observation card
//   #/dashboard[/page]    supervisor area: overview | analytics | reports
const parse = () => {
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
