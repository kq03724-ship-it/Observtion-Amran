-- Refiq (رفيق) · public tracking by reference number. Project: REFIQ only. Additive; safe to re-run.
-- Anyone holding a reference number sees only its stage and dates: no names, no text, no files.
create or replace function public.track_observation(p_ref text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ref', o.ref,
    'status', o.status,
    'received_at', o.created_at,
    'log', coalesce((select jsonb_agg(jsonb_build_object('status', e.to_status, 'at', e.created_at) order by e.created_at)
                     from public.observation_events e where e.observation_id = o.id and e.kind = 'status' and e.to_status is not null), '[]'::jsonb),
    'actions_total', (select count(*) from public.corrective_actions c where c.observation_id = o.id),
    'actions_done', (select count(*) from public.corrective_actions c where c.observation_id = o.id and c.status = 'Done'))
  from public.observations o
  where length(trim(p_ref)) between 4 and 40 and upper(o.ref) = upper(trim(p_ref))
  limit 1;
$$;
revoke all on function public.track_observation(text) from public;
grant execute on function public.track_observation(text) to anon, authenticated;
