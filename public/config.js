// رفيق · Refiq — connection to the separate "amran-hse-observation" Supabase project (never the Document Control one).
// These values are public by design: what they allow is decided by the database itself
// (Row Level Security and the submit_public_form function), not by keeping them secret.
window.HSE = {
  supabaseUrl: 'https://jcadjnsjtdabxpdleklp.supabase.co',
  supabaseKey: 'sb_publishable_KwRVCtkxgACkzO7xAidbrg_upC2zeqd',
  formToken: 'KHAZ3KSEOCkXcGI68ExWCtpG',  // public.form_links.token of the "all sites" QR form
  formUrl: 'https://amran-hse-observation.vercel.app/',  // public address of the form; the QR poster points here
  // Sites shown in the form and dashboard, in this order. A database site is matched by name (case-insensitive, "contains").
  siteFilter: ['NIMR', 'RIMA', 'WORKSHOP', 'ROAD'],
  // demo: true,  // preview only: fake data, nothing is sent. Never enable on the live site.
};
