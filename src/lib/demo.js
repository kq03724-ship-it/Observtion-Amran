// Preview-only stand-in for Supabase, used when config.js says `demo: true` (e.g. the hosted preview, which cannot reach the network).
// The real deployment never sets that flag and keeps talking to the real database.
const SITES = ['NIMR', 'RIMA', 'WORKSHOP', 'ROAD'];
const TYPES = ['Unsafe Act', 'Safe Act', 'Unsafe Act', 'Unsafe Condition', 'Safe Act', 'Near Miss'];
const STATUS = ['New', 'Under Review', 'Closed', 'Action Assigned', 'Closed', 'New', 'Closed'];
const reports = Array.from({ length: 30 }, (_, i) => ({
  id: String(i + 1), ref: `DEMO-${String(i + 1).padStart(3, '0')}`, type: TYPES[i % TYPES.length], location: `Loading Bay ${(i % 5) + 1}`,
  description: i % 2 ? 'Operator wore full PPE while handling pallets.' : 'Forklift driver moving pallets without a fastened seatbelt.',
  reporter_name: 'Ahmed Ali / 10452', status: STATUS[(i * 3) % STATUS.length], created_at: new Date(Date.now() - ((i * 17) % 170) * 864e5).toISOString(),
  site: { name: SITES[(i * 7) % SITES.length] }, submission: { payload: { finding_date: '2026-11-10', resolution_state: 'Open' } },
}));
const query = result => {
  const q = { select: () => q, order: () => q, eq: () => q, maybeSingle: () => q, then: (ok, no) => Promise.resolve(result).then(ok, no) };
  return q;
};
export function demoClient() {
  const session = { user: { id: 'demo', email: 'demo@amran' } };
  return {
    auth: { getSession: async () => ({ data: { session } }), signInWithPassword: async () => ({ error: null }), signOut: async () => ({}) },
    from: table => query({ data: table === 'observations' ? reports : table === 'profiles' ? { role: 'admin', active: true, full_name: 'Demo admin' } : [], error: null }),
    rpc: async name => name === 'get_public_form'
      ? { data: { sites: [{ id: 's1', name: 'NIMR' }, { id: 's2', name: 'RIMA' }, { id: 's3', name: 'WORKSHOP' }, { id: 's4', name: 'ROAD' }], upload_key: 'demo' } }
      : { data: 'DEMO-0042', error: null },
    storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ error: { message: 'Preview mode: files are not stored.' } }) }) },
  };
}
