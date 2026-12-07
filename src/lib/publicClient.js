import { makeClient } from './supabase';

// One anonymous client for staff screens (form + tracking): it never stores a login on the phone.
export const pub = makeClient({ auth: { persistSession: false, autoRefreshToken: false, storageKey: 'refiq-public' } });
