// Reports sent from this phone, kept only on this device so staff can see their own reference numbers.
const KEY = 'refiq-sent';
export function sentList() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function remember(entry) {
  try { localStorage.setItem(KEY, JSON.stringify([entry, ...sentList()].slice(0, 20))); } catch { /* storage full or private mode */ }
}
