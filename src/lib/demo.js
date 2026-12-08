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
    ...(i % 3 !== 2 ? { severity: (i % 5) + 1, likelihood: ((i * 3) % 5) + 1 } : {}),
    submission: { payload: { finding_date: new Date(Date.now() - ((i * 17) % 170 + 1) * day).toISOString().slice(0, 10), resolution_state: 'Open',
      reported_severity: TYPES[i % TYPES.length] === 'Safe Act' ? 'Low' : RISK[i % RISK.length], department: DEPTS[i % DEPTS.length] } },
  })),
  attachments: [], profiles: [{ id: 'demo', role: 'admin', active: true, full_name: 'Demo admin' }],
  corrective_actions: [], observation_events: [],
  sites: SITES.map((n, i) => ({ id: 's' + i, name: n, active: true })),
  inspection_templates: [
    { id: 't1', title: 'Demo checklist · Housekeeping', active: true, items: ['Walkways clear', 'Materials stored safely', 'Spill kit available', 'Waste bins not overflowing'].map((x, k) => ({ id: 't1-' + k, text: x })) },
    { id: 't2', title: 'Demo checklist · Vehicle pre-start', active: true, items: ['Seatbelt works', 'Lights and horn work', 'Tyres in good condition', 'Fire extinguisher present', 'No fluid leaks'].map((x, k) => ({ id: 't2-' + k, text: x })) },
  ],
  inspections: [], investigations: [],
};
db.observations.forEach(o => { if (o.severity) { o.risk_score = o.severity * o.likelihood; o.risk_level = o.risk_score >= 15 ? 'High' : o.risk_score >= 8 ? 'Medium' : 'Low'; } });
for (let i = 0; i < 6; i++) {
  const tpl = db.inspection_templates[i % 2];
  const results = tpl.items.map((it, k) => ({ ...it, result: (i + k) % 4 === 0 ? 'fail' : (i + k) % 7 === 0 ? 'na' : 'ok', note: (i + k) % 4 === 0 ? 'Demo note' : '' }));
  db.inspections.push({ id: 'i' + i, ref: `INS-DEMO-${i + 1}`, template_id: tpl.id, template_title: tpl.title, area: `Area ${i + 1}`, inspector_name: 'Demo inspector',
    inspected_on: new Date(Date.now() - i * 9 * day).toISOString().slice(0, 10), results, total: results.filter(r => r.result !== 'na').length,
    passed: results.filter(r => r.result === 'ok').length, failed: results.filter(r => r.result === 'fail').length, note: '', site: { name: SITES[i % 4] } });
}
['People', 'Procedure', 'Equipment'].forEach((c, i) => db.investigations.push({ id: 'v' + i, ref: `INV-DEMO-${i + 1}`, observation_id: String(i * 3 + 1),
  title: `Demo investigation ${i + 1}`, site_id: 's' + i, site: { name: SITES[i] }, incident_date: new Date(Date.now() - (i + 2) * 6 * day).toISOString().slice(0, 10),
  description: 'Demo description.', team: 'Demo team', whys: ['Demo why 1', 'Demo why 2'], root_cause: i ? 'Demo root cause' : '', cause_category: i ? c : null,
  status: i ? 'Completed' : 'Open', created_at: new Date(Date.now() - i * day).toISOString() }));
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
  db.profiles[0].role = window.HSE?.demoRole || 'admin';  // lets the preview show the view-only role too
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
      if (name === 'set_observation_risk') {
        const o = db.observations.find(x => x.id === args.p_id);
        Object.assign(o, { severity: args.p_severity, likelihood: args.p_likelihood, risk_score: args.p_severity * args.p_likelihood });
        return { data: null, error: null };
      }
      if (name === 'save_inspection_template') {
        const items = args.p_items.map((x, k) => ({ id: x.id || 'n' + Date.now() + k, text: x.text }));
        if (args.p_id) Object.assign(db.inspection_templates.find(x => x.id === args.p_id), { title: args.p_title, items, active: args.p_active });
        else db.inspection_templates.push({ id: 'n' + Date.now(), title: args.p_title, items, active: args.p_active });
        return { data: 'x', error: null };
      }
      if (name === 'submit_inspection') {
        const tpl = db.inspection_templates.find(x => x.id === args.p_template);
        const results = tpl.items.map(it => ({ ...it, ...(args.p_results.find(r => r.id === it.id) || { result: 'na', note: '' }) }));
        const ref = `INS-DEMO-${db.inspections.length + 1}`;
        db.inspections.unshift({ id: 'i' + Date.now(), ref, template_id: tpl.id, template_title: tpl.title, area: args.p_area, inspector_name: args.p_inspector,
          inspected_on: args.p_date, results, total: results.filter(r => r.result !== 'na').length, passed: results.filter(r => r.result === 'ok').length,
          failed: results.filter(r => r.result === 'fail').length, note: args.p_note, site: db.sites.find(x => x.id === args.p_site) || null });
        return { data: ref, error: null };
      }
      if (name === 'save_investigation') {
        const row = { observation_id: args.p_observation, title: args.p_title, site_id: args.p_site, site: db.sites.find(x => x.id === args.p_site) || null,
          incident_date: args.p_date, description: args.p_description, team: args.p_team, whys: args.p_whys, root_cause: args.p_root_cause,
          cause_category: args.p_category, status: args.p_status };
        if (args.p_id) Object.assign(db.investigations.find(x => x.id === args.p_id), row);
        else db.investigations.unshift({ id: 'v' + Date.now(), ref: `INV-DEMO-${db.investigations.length + 1}`, created_at: new Date().toISOString(), ...row });
        return { data: 'x', error: null };
      }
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
    // Stand-in for the admin-users server function, so the Users page can be tried without a backend.
    functions: {
      invoke: async (name, { body }) => {
        const users = db.demo_users ||= [
          { id: 'demo', email: 'demo@amran', full_name: 'Demo admin', role: 'admin', active: true, last_sign_in_at: new Date().toISOString(), pending: false, me: true },
          { id: 'u2', email: 'supervisor@example.com', full_name: 'Site supervisor', role: 'supervisor', active: true, last_sign_in_at: null, pending: true },
        ];
        const fail = code => ({ data: null, error: { name: 'FunctionsHttpError', message: 'non-2xx', context: { status: 400, json: async () => ({ error: code }), clone() { return this; } } } });
        const okPw = v => typeof v === 'string' && v.length >= 8 && v.length <= 72;
        if (name !== 'admin-users') return fail('bad_request');
        if (body.action === 'list') return { data: { users: users.map(u => ({ ...u })) }, error: null };
        if (body.action === 'invite') {
          const email = String(body.email || '').trim().toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return fail('bad_email');
          if (String(body.full_name || '').trim().length < 2) return fail('bad_name');
          if (body.password && !okPw(body.password)) return fail('bad_password');
          if (users.some(u => u.email === email)) return fail('exists');
          users.push({ id: 'u' + Date.now(), email, full_name: body.full_name.trim(), role: body.role, active: true, last_sign_in_at: null, pending: true });
          return { data: { ok: true }, error: null };
        }
        const u = users.find(x => x.id === body.id);
        if (!u) return fail('not_found');
        if (body.action === 'update') {
          if (u.me && ((body.role && body.role !== 'admin') || body.active === false)) return fail('self');
          ['full_name', 'role', 'active'].forEach(k => { if (k in body) u[k] = body[k]; });
          return { data: { ok: true }, error: null };
        }
        if (body.action === 'send_link') return { data: { ok: true }, error: null };
        if (body.action === 'set_password') return okPw(body.password) ? { data: { ok: true }, error: null } : fail('bad_password');
        return fail('bad_request');
      },
    },
    storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ error: { message: 'Preview mode: files are not stored.' } }) }) },
  };
}
