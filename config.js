// Connection to the "HSE Management System" Supabase project.
// These values are public by design: what they allow is decided by the database itself
// (Row Level Security and the submit_public_form function), not by keeping them secret.
window.HSE = {
  supabaseUrl: 'https://jcadjnsjtdabxpdleklp.supabase.co',
  supabaseKey: 'sb_publishable_KwRVCtkxgACkzO7xAidbrg_upC2zeqd',
  formToken: 'KHAZ3KSEOCkXcGI68ExWCtpG',  // the "HSE Observation — QR poster (all sites)" form link (public.form_links.token)
  formUrl: 'https://amran-hse-observation.vercel.app/',  // public web address of the form; the QR poster points here
  // Sites shown in the form and dashboard, in this order. A site from the database is matched by name (case-insensitive, "contains").
  siteFilter: ['NIMR', 'RIMA', 'WORKSHOP', 'ROAD'],
};
