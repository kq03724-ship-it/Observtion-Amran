import { HSE } from './supabase.js';

const RULES = Array.isArray(HSE.siteFilter) ? HSE.siteFilter : [];

/** Keeps only the configured sites (in the configured order, under the configured names). Falls back to the full list if none match. */
export function pickSites(list) {
  if (!RULES.length) return list;
  const out = [];
  RULES.forEach(label => {
    const hit = list.find(s => String(s.name).toLowerCase().includes(label.toLowerCase()));
    if (hit) out.push({ ...hit, name: label });
  });
  return out.length ? out : list;
}

/** Display name for a site coming from the database. */
export const siteLabel = name => RULES.find(l => String(name).toLowerCase().includes(l.toLowerCase())) || name;
