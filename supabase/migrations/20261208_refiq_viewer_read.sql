-- Refiq: give the "viewer" role read-only access (additive: new policies only, existing ones unchanged).
-- Writes still go through the functions that require is_hse_staff() (admin or supervisor).
create or replace function public.is_hse_reader()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active and p.role in ('admin','supervisor','viewer'));
$$;
revoke all on function public.is_hse_reader() from public, anon;
grant execute on function public.is_hse_reader() to authenticated;

create policy obs_reader  on public.observations             for select to authenticated using (public.is_hse_reader());
create policy att_reader  on public.attachments              for select to authenticated using (public.is_hse_reader());
create policy act_reader  on public.corrective_actions       for select to authenticated using (public.is_hse_reader());
create policy ev_reader   on public.observation_events       for select to authenticated using (public.is_hse_reader());
create policy subs_reader on public.employee_form_submissions for select to authenticated using (public.is_hse_reader());
create policy sites_reader on public.sites                   for select to authenticated using (public.is_hse_reader());
create policy tpl_reader  on public.inspection_templates     for select to authenticated using (public.is_hse_reader());
create policy ins_reader  on public.inspections              for select to authenticated using (public.is_hse_reader());
create policy inv_reader  on public.investigations           for select to authenticated using (public.is_hse_reader());
create policy evidence_reader_read on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and public.is_hse_reader());
