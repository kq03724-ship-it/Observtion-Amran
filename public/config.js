// رفيق · Refiq — connection to the separate "REFIQ" Supabase project (never the Document Control one).
// These values are public by design: what they allow is decided by the database itself
// (Row Level Security and its functions), not by keeping them secret.
window.HSE = {
  supabaseUrl: 'https://hxclqfcgrosljqihrhbz.supabase.co',
  supabaseKey: 'sb_publishable_S4SE2XGKkJwc5aNWHutWZw_3_bwGoZU',
  formToken: '5EKCCwQJlD4vI04w8IOnn2MB',  // public.form_links: "Rafiq QR poster (all sites)"
  formUrl: 'https://kq03724-ship-it.github.io/Observtion-Amran/',  // public web address of Refiq (GitHub Pages); the QR poster points here
  // Sites shown in the form and dashboard, in this order. A database site is matched by name (case-insensitive, "contains").
  siteFilter: ['NIMR', 'RIMA', 'WORKSHOP', 'ROAD'],
  // demo: true,  // preview only: fake data, nothing is sent. Never enable on the live app.
};
