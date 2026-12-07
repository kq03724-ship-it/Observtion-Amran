// Preview-only stand-in for Supabase, used when config.js says `demo: true` (fake data, nothing leaves the browser).
// The real app never sets that flag and always talks to the real database.
const SITES = ['NIMR', 'RIMA', 'WORKSHOP', 'ROAD'];
const TYPES = ['Unsafe Act', 'Safe Act', 'Unsafe Act', 'Unsafe Condition', 'Safe Act', 'Near Miss'];
const STATUS = ['New', 'Under Review', 'Closed', 'Action Assigned', 'Closed', 'New', 'Closed'];
const RISK = ['High', 'Low', 'Medium', 'High', 'Low', 'Medium'];
const DEPTS = ['Maintenance', 'Operations', 'Transport', ''];
const day = 864e5;
const db = {
  observations: Array.from({ length: 30 }, (_, i) => ({
    id: String(i + 1), ref: `DEMO-${String(i + 1).padStart(3, '0')}`, type: TYPES[i % TYPES.length], location: `Loading Bay ${(i % 5) + 1}`,
    description: i % 2 ? 'Operator wore full PPE while handling pallets.' : 'Forklift driver moving pallets without a fastened seatbelt.',
    reporter_name: 'Demo reporter', status: STATUS[(i * 3) % STATUS.length], created_at: new Date(Date.now() - ((i * 17) % 170) * day).toISOString(),
    site: { name: SITES[(i * 7) % SITES.length] },
    submission: { payload: { finding_date: new Date(Date.now() - ((i * 17) % 170 + 1) * day).toISOString().slice(0, 10), resolution_state: 'Open',
      reported_severity: TYPES[i % TYPES.length] === 'Safe Act' ? 'Low' : RISK[i % RISK.length], department: DEPTS[i % DEPTS.length] } },
  })),
  attachments: [], profiles: [{ id: 'demo', role: 'admin', active: true, full_name: 'Demo admin' }],
  corrective_actions: [], observation_events: [],
};
db.observations.forEach((o, i) => {
  db.observation_events.push({ observation_id: o.id, kind: 'status', to_status: 'New', created_at: o.created_at });
  if (o.status !== 'New') db.observation_events.push({ observation_id: o.id, kind: 'status', to_status: 'Under Review', created_at: new Date(Date.parse(o.created_at) + day).toISOString() });
  if (['Action Assigned', 'Closed'].includes(o.status)) {
    db.observation_events.push({ observation_id: o.id, kind: 'status', to_status: 'Action Assigned', created_at: new Date(Date.parse(o.created_at) + 2 * day).toISOString() });
    db.corrective_actions.push({ id: 'ca' + i, observation_id: o.id, title: 'Brief the crew and fix the issue on site', owner_name: 'Demo owner',
      due_date: new Date(Date.parse(o.created_at) + 14 * day).toISOString().slice(0, 10), status: o.status === 'Closed' ? 'Done' : 'Open', completed_at: o.status === 'Closed' ? new Date(Date.parse(o.created_at) + 4 * day).toISOString() : null, created_at: o.created_at });
  }
  if (o.status === 'Closed') db.observation_events.push({ observation_id: o.id, kind: 'status', to_status: 'Closed', created_at: new Date(Date.parse(o.created_at) + 5 * day).toISOString() });
});

function table(name) {
  let rows = () => db[name] || [], filters = [], op = 'select', patch = null, single = false;
  const run = () => {
    const match = r => filters.every(([k, v]) => String(r[k]) === String(v));
    if (name === 'observations') return { data: db.observations.map(o => ({ ...o })), error: null };
    if (op === 'insert') { const row = { id: 'x' + Date.now(), created_at: new Date().toISOString(), status: 'Open', ...patch }; db[name].push(row); return { data: single ? row : [row], error: null }; }
    if (op === 'update') { const hit = rows().filter(match); hit.forEach(r => Object.assign(r, patch, patch.status === 'Done' ? { done_at: new Date().toISOString() } : {})); return { data: single ? hit[0] : hit, error: null }; }
    if (op === 'delete') { db[name] = rows().filter(r => !match(r)); return { data: null, error: null }; }
    const hit = rows().filter(match);
    return { data: single ? hit[0] || null : hit, error: null };
  };
  const q = {
    select: () => q, order: () => q, eq: (k, v) => { filters.push([k, v]); return q; }, in: () => q,
    maybeSingle: () => { single = true; return q; }, single: () => { single = true; return q; },
    insert: v => { op = 'insert'; patch = v; return q; }, update: v => { op = 'update'; patch = v; return q; }, delete: () => { op = 'delete'; return q; },
    then: (ok, no) => Promise.resolve(run()).then(ok, no),
  };
  return q;
}

export function demoClient() {
  const session = { user: { id: 'demo', email: 'demo@amran' } };
  return {
    auth: { getSession: async () => ({ data: { session } }), signInWithPassword: async () => ({ error: null }), signOut: async () => ({}) },
    from: table,
    rpc: async (name, args) => {
      if (name === 'get_public_form') return { data: { sites: SITES.map((n, i) => ({ id: 's' + i, name: n })), upload_key: 'demo' } };
      if (name === 'set_observation_status') {
        const o = db.observations.find(x => x.id === args.p_id); o.status = args.p_status;
        db.observation_events.push({ observation_id: o.id, kind: 'status', to_status: o.status, created_at: new Date().toISOString() });
        return { data: null, error: null };
      }
      if (name === 'add_corrective_action') {
        db.corrective_actions.push({ id: 'n' + Date.now(), observation_id: args.p_observation, title: args.p_title, owner_name: args.p_owner_name, owner_email: args.p_owner_email,
          due_date: args.p_due, status: 'Open', created_at: new Date().toISOString() });
        const o = db.observations.find(x => x.id === args.p_observation);
        if (['New', 'Under Review'].includes(o.status)) o.status = 'Action Assigned';
        return { data: 'x', error: null };
      }
      if (name === 'set_action_status') { const a = db.corrective_actions.find(x => x.id === args.p_id); a.status = args.p_status; a.completed_at = args.p_status === 'Done' ? new Date().toISOString() : null; return { data: null, error: null }; }
      if (name === 'track_observation') {
        const o = db.observations.find(x => x.ref.toUpperCase() === String(args.p_ref).trim().toUpperCase());
        if (!o) return { data: null, error: null };
        const acts = db.corrective_actions.filter(a => a.observation_id === o.id);
        return { data: { ref: o.ref, status: o.status, received_at: o.created_at,
          log: db.observation_events.filter(l => l.observation_id === o.id).map(l => ({ status: l.to_status, at: l.created_at })),
          actions_total: acts.length, actions_done: acts.filter(a => a.status === 'Done').length }, error: null };
      }
      return { data: 'DEMO-0042', error: null };
    },
    storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ error: { message: 'Preview mode: files are not stored.' } }) }) },
  };
}
