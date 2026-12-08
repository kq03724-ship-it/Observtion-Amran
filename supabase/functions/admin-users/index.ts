// Refiq (رفيق) · user management for admins. Project: REFIQ only.
// The service_role key lives here on the server and never reaches the browser.
// Every request is checked: the caller must be signed in AND be an active admin in public.profiles.
//
// Actions (POST JSON body):
//   { action: 'list' }
//   { action: 'invite', email, full_name, role, password? } role: admin | supervisor | viewer (view-only)
//                                                          with a password: the account is created ready to use, no email is sent
//   { action: 'update', id, role?, active?, full_name? }
//   { action: 'send_link', id }                            emails a link to set a new password
//   { action: 'set_password', id, password }               sets a new password directly (8 to 72 characters)
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://kq03724-ship-it.github.io/Observtion-Amran/';
const ROLES = ['admin', 'supervisor', 'viewer'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const fail = (status: number, code: string) => reply(status, { error: code });

// Projects on the new API keys get a secret key (sb_secret_…) in SUPABASE_SECRET_KEYS; older ones only have the legacy service_role JWT.
function serverKey() {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
    const k = keys.default || Object.values(keys)[0];
    if (typeof k === 'string' && k) return k;
  } catch { /* fall back below */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), {
  auth: { autoRefreshToken: false, persistSession: false },
});

const passOk = (v: unknown) => typeof v === 'string' && v.length >= 8 && v.length <= 72;
const cleanName = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);

async function activeAdmins(exceptId?: string) {
  let q = admin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin').eq('active', true);
  if (exceptId) q = q.neq('id', exceptId);
  const { count } = await q;
  return count ?? 0;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail(405, 'method');

  // 1. Who is calling? (verified against Supabase Auth, not trusted from the browser)
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return fail(401, 'signin');
  const { data: who, error: whoErr } = await admin.auth.getUser(jwt);
  if (whoErr || !who?.user) { console.error('admin-users auth', whoErr?.status, whoErr?.message); return fail(401, 'signin'); }
  const me = who.user.id;

  // 2. Only an active admin may continue.
  const { data: mine } = await admin.from('profiles').select('role, active').eq('id', me).maybeSingle();
  if (!mine || !mine.active || mine.role !== 'admin') return fail(403, 'not_admin');

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail(400, 'bad_request'); }

  try {
    switch (body.action) {
      case 'list': {
        const [{ data: profs, error: pe }, { data: au, error: ue }] = await Promise.all([
          admin.from('profiles').select('id, full_name, role, active, created_at'),
          admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
        ]);
        if (pe || ue) throw pe || ue;
        const byId = new Map((au?.users || []).map(u => [u.id, u]));
        const users = (profs || []).map(p => {
          const u = byId.get(p.id);
          return { ...p, email: u?.email || '', last_sign_in_at: u?.last_sign_in_at || null, invited_at: u?.invited_at || null,
            pending: !u?.last_sign_in_at, me: p.id === me };
        }).sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));
        return reply(200, { users });
      }

      case 'invite': {
        const email = String(body.email ?? '').trim().toLowerCase();
        const full_name = cleanName(body.full_name);
        const role = String(body.role ?? '');
        if (!EMAIL.test(email) || email.length > 200) return fail(400, 'bad_email');
        if (full_name.length < 2) return fail(400, 'bad_name');
        if (!ROLES.includes(role)) return fail(400, 'bad_role');
        const withPassword = body.password !== undefined && body.password !== '';
        if (withPassword && !passOk(body.password)) return fail(400, 'bad_password');
        // The built-in Supabase mailer only delivers to the project's own team, so an admin can also set the first password here.
        const { data, error } = withPassword
          ? await admin.auth.admin.createUser({ email, password: body.password as string, email_confirm: true, user_metadata: { full_name } })
          : await admin.auth.admin.inviteUserByEmail(email, { redirectTo: SITE, data: { full_name } });
        if (error) {
          if (/already|registered|exists/i.test(error.message)) return fail(409, 'exists');
          if (/rate|limit/i.test(error.message)) return fail(429, 'rate_limit');
          throw error;
        }
        const { error: pe } = await admin.from('profiles').upsert({ id: data.user.id, full_name, role, active: true });
        if (pe) throw pe;
        return reply(200, { ok: true, id: data.user.id });
      }

      case 'update': {
        const id = String(body.id ?? '');
        const { data: cur } = await admin.from('profiles').select('role, active, full_name').eq('id', id).maybeSingle();
        if (!cur) return fail(404, 'not_found');
        const next = {
          role: body.role === undefined ? cur.role : String(body.role),
          active: body.active === undefined ? cur.active : body.active === true,
          full_name: body.full_name === undefined ? cur.full_name : cleanName(body.full_name),
        };
        if (!ROLES.includes(next.role)) return fail(400, 'bad_role');
        if (body.full_name !== undefined && next.full_name.length < 2) return fail(400, 'bad_name');
        // An admin cannot lock themselves out, and the system always keeps at least one active admin.
        if (id === me && (next.role !== 'admin' || !next.active)) return fail(400, 'self');
        if (cur.role === 'admin' && cur.active && (next.role !== 'admin' || !next.active) && (await activeAdmins(id)) < 1) return fail(400, 'last_admin');
        const { error } = await admin.from('profiles').update(next).eq('id', id);
        if (error) throw error;
        if (next.active !== cur.active) {
          // A disabled account cannot sign in at all (not only "sees nothing"); enabling lifts the block.
          const { error: be } = await admin.auth.admin.updateUserById(id, { ban_duration: next.active ? 'none' : '876000h' });
          if (be) throw be;
        }
        return reply(200, { ok: true });
      }

      case 'send_link': {
        const id = String(body.id ?? '');
        const { data: u, error } = await admin.auth.admin.getUserById(id);
        if (error || !u?.user?.email) return fail(404, 'not_found');
        const { error: re } = await admin.auth.resetPasswordForEmail(u.user.email, { redirectTo: SITE });
        if (re) return fail(/rate|limit|seconds/i.test(re.message) ? 429 : 500, /rate|limit|seconds/i.test(re.message) ? 'rate_limit' : 'server');
        return reply(200, { ok: true });
      }

      case 'set_password': {
        const id = String(body.id ?? '');
        if (!passOk(body.password)) return fail(400, 'bad_password');
        const { error } = await admin.auth.admin.updateUserById(id, { password: body.password as string });
        if (error) return fail(/not.*found|invalid/i.test(error.message) ? 404 : 500, /not.*found|invalid/i.test(error.message) ? 'not_found' : 'server');
        return reply(200, { ok: true });
      }

      default:
        return fail(400, 'bad_request');
    }
  } catch (e) {
    console.error('admin-users', body.action, e);
    return fail(500, 'server');
  }
});
