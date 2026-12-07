import { createClient } from '@supabase/supabase-js';
import { demoClient } from './demo.js';

// Connection details live in /config.js (public by design; the database's own rules decide what is allowed).
export const HSE = window.HSE || {};
export const isDemo = !!HSE.demo;
export const makeClient = options =>
  isDemo ? demoClient() : HSE.supabaseUrl && HSE.supabaseKey ? createClient(HSE.supabaseUrl, HSE.supabaseKey, options) : null;
