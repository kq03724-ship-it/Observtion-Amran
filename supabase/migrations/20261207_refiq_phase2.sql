-- Refiq phase 2: inspection checklists, inspections, investigations (RCA).
-- Additive only. Staff read via RLS; all writes go through SECURITY DEFINER functions gated by is_hse_staff().

create table if not exists public.inspection_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 120),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.inspection_ref_seq;
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('INS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.inspection_ref_seq')::text, 4, '0')),
  template_id uuid references public.inspection_templates(id),
  template_title text not null,
  site_id uuid references public.sites(id),
  area text,
  inspector_name text not null,
  inspected_on date not null default current_date,
  results jsonb not null default '[]'::jsonb check (jsonb_typeof(results) = 'array'),
  total int not null default 0,
  passed int not null default 0,
  failed int not null default 0,
  note text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists inspections_on_idx on public.inspections(inspected_on desc);

create sequence if not exists public.investigation_ref_seq;
create table if not exists public.investigations (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.investigation_ref_seq')::text, 4, '0')),
  observation_id uuid references public.observations(id),
  title text not null check (length(trim(title)) between 3 and 200),
  site_id uuid references public.sites(id),
  incident_date date,
  description text,
  team text,
  whys jsonb not null default '[]'::jsonb check (jsonb_typeof(whys) = 'array'),
  root_cause text,
  cause_category text check (cause_category in ('People','Equipment','Procedure','Environment','Management','Other')),
  status text not null default 'Open' check (status in ('Open','Completed')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists investigations_obs_idx on public.investigations(observation_id);

alter table public.inspection_templates enable row level security;
alter table public.inspections enable row level security;
alter table public.investigations enable row level security;
drop policy if exists tpl_staff on public.inspection_templates;
create policy tpl_staff on public.inspection_templates for select to authenticated using (public.is_hse_staff());
drop policy if exists ins_staff on public.inspections;
create policy ins_staff on public.inspections for select to authenticated using (public.is_hse_staff());
drop policy if exists inv_staff on public.investigations;
create policy inv_staff on public.investigations for select to authenticated using (public.is_hse_staff());

-- Create or edit a checklist. p_items: [{"id":"...","text":"..."}]
create or replace function public.save_inspection_template(p_id uuid, p_title text, p_items jsonb, p_active boolean default true)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid; clean jsonb;
begin
  if not public.is_hse_staff() then raise exception 'Not allowed'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Add at least one item'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', coalesce(nullif(e->>'id',''), gen_random_uuid()::text), 'text', left(trim(e->>'text'), 300))), '[]'::jsonb)
    into clean from jsonb_array_elements(p_items) e where length(trim(coalesce(e->>'text',''))) > 0;
  if jsonb_array_length(clean) = 0 then raise exception 'Add at least one item'; end if;
  if p_id is null then
    insert into public.inspection_templates(title, items, active, created_by) values (trim(p_title), clean, coalesce(p_active, true), (select auth.uid())) returning id into v;
  else
    update public.inspection_templates set title = trim(p_title), items = clean, active = coalesce(p_active, true), updated_at = now() where id = p_id returning id into v;
    if v is null then raise exception 'Checklist not found'; end if;
  end if;
  return v;
end $$;

-- Record a completed inspection. p_results: [{"id":"item id","result":"ok|fail|na","note":"..."}]
create or replace function public.submit_inspection(p_template uuid, p_site uuid, p_area text, p_inspector text, p_date date, p_results jsonb, p_note text)
returns text language plpgsql security definer set search_path = public as $$
declare tpl public.inspection_templates; clean jsonb; r text;
begin
  if not public.is_hse_staff() then raise exception 'Not allowed'; end if;
  select * into tpl from public.inspection_templates where id = p_template;
  if not found then raise exception 'Checklist not found'; end if;
  if length(trim(coalesce(p_inspector,''))) < 2 then raise exception 'Inspector name is required'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', i->>'id', 'text', i->>'text',
           'result', coalesce(x->>'result','na'), 'note', left(coalesce(x->>'note',''), 500)) order by n), '[]'::jsonb)
    into clean
    from jsonb_array_elements(tpl.items) with ordinality t(i, n)
    left join lateral (select e from jsonb_array_elements(p_results) e where e->>'id' = i->>'id' limit 1) s(x) on true;
  if exists (select 1 from jsonb_array_elements(clean) e where e->>'result' not in ('ok','fail','na')) then raise exception 'Invalid result'; end if;
  insert into public.inspections(template_id, template_title, site_id, area, inspector_name, inspected_on, results, total, passed, failed, note, created_by)
  values (tpl.id, tpl.title, p_site, nullif(trim(p_area),''), trim(p_inspector), coalesce(p_date, current_date), clean,
          (select count(*) from jsonb_array_elements(clean) e where e->>'result' <> 'na'),
          (select count(*) from jsonb_array_elements(clean) e where e->>'result' = 'ok'),
          (select count(*) from jsonb_array_elements(clean) e where e->>'result' = 'fail'),
          nullif(trim(p_note),''), (select auth.uid()))
  returning ref into r;
  return r;
end $$;

-- Create (p_id null) or update an investigation.
create or replace function public.save_investigation(p_id uuid, p_observation uuid, p_title text, p_site uuid, p_date date,
  p_description text, p_team text, p_whys jsonb, p_root_cause text, p_category text, p_status text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid; w jsonb;
begin
  if not public.is_hse_staff() then raise exception 'Not allowed'; end if;
  if coalesce(p_status,'Open') not in ('Open','Completed') then raise exception 'Invalid status'; end if;
  if p_status = 'Completed' and length(trim(coalesce(p_root_cause,''))) < 3 then raise exception 'Root cause is required to complete'; end if;
  select coalesce(jsonb_agg(left(trim(e #>> '{}'), 400)), '[]'::jsonb) into w
    from jsonb_array_elements(coalesce(p_whys, '[]'::jsonb)) e where length(trim(coalesce(e #>> '{}',''))) > 0;
  if p_id is null then
    insert into public.investigations(observation_id, title, site_id, incident_date, description, team, whys, root_cause, cause_category, status, created_by, closed_at)
    values (p_observation, trim(p_title), p_site, p_date, nullif(trim(p_description),''), nullif(trim(p_team),''), w, nullif(trim(p_root_cause),''), p_category, coalesce(p_status,'Open'), (select auth.uid()),
            case when p_status = 'Completed' then now() end)
    returning id into v;
  else
    update public.investigations set observation_id = p_observation, title = trim(p_title), site_id = p_site, incident_date = p_date,
      description = nullif(trim(p_description),''), team = nullif(trim(p_team),''), whys = w, root_cause = nullif(trim(p_root_cause),''),
      cause_category = p_category, status = coalesce(p_status,'Open'), updated_at = now(),
      closed_at = case when p_status = 'Completed' then coalesce(closed_at, now()) else null end
    where id = p_id returning id into v;
    if v is null then raise exception 'Investigation not found'; end if;
  end if;
  if p_observation is not null then
    insert into public.observation_events(observation_id, kind, comment, actor)
    values (p_observation, 'investigation', 'Investigation ' || coalesce(p_status,'Open') || ': ' || trim(p_title), (select auth.uid()));
  end if;
  return v;
end $$;

revoke all on function public.save_inspection_template(uuid, text, jsonb, boolean) from public, anon;
revoke all on function public.submit_inspection(uuid, uuid, text, text, date, jsonb, text) from public, anon;
revoke all on function public.save_investigation(uuid, uuid, text, uuid, date, text, text, jsonb, text, text, text) from public, anon;
grant execute on function public.save_inspection_template(uuid, text, jsonb, boolean) to authenticated;
grant execute on function public.submit_inspection(uuid, uuid, text, text, date, jsonb, text) to authenticated;
grant execute on function public.save_investigation(uuid, uuid, text, uuid, date, text, text, jsonb, text, text, text) to authenticated;
