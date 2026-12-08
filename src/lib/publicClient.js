import { makeClient } from './supabase';

// One anonymous client for staff screens (form + tracking): it never stores a login on the phone,
// and it leaves invitation/reset links in the address bar for the dashboard's sign-in client to read.
export const pub = makeClient({ auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'refiq-public' } });
