-- AI Work Management cloud snapshot. Access only through the authenticated Edge Function.
begin;

create table public.ai_work_management_data (
  username text primary key references public.planner_credentials(username) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint ai_work_management_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint ai_work_management_payload_size check (octet_length(payload::text) <= 5242880)
);

alter table public.ai_work_management_data enable row level security;
revoke all on public.ai_work_management_data from public, anon, authenticated;

create or replace function public.ai_work_management_get_data(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if not coalesce(public.company_verify_credentials(p_username, p_password), false) then
    raise exception 'Invalid credentials' using errcode = '28000';
  end if;

  select jsonb_build_object('payload', payload, 'updated_at', updated_at)
    into v_result
    from public.ai_work_management_data
   where username = p_username;

  return v_result;
end;
$function$;

create or replace function public.ai_work_management_put_data(
  p_username text,
  p_password text,
  p_payload jsonb,
  p_expected_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_updated_at timestamptz := clock_timestamp();
begin
  if not coalesce(public.company_verify_credentials(p_username, p_password), false) then
    raise exception 'Invalid credentials' using errcode = '28000';
  end if;

  if p_payload is null
     or jsonb_typeof(p_payload) is distinct from 'object'
     or p_payload->>'schemaVersion' is distinct from '1'
     or jsonb_typeof(p_payload->'categories') is distinct from 'array'
     or jsonb_typeof(p_payload->'tools') is distinct from 'array'
     or jsonb_typeof(p_payload->'accounts') is distinct from 'array'
     or coalesce(jsonb_array_length(p_payload->'categories'), 1001) > 100
     or coalesce(jsonb_array_length(p_payload->'tools'), 501) > 500
     or coalesce(jsonb_array_length(p_payload->'accounts'), 1001) > 1000
     or octet_length(p_payload::text) > 5242880 then
    raise exception 'Invalid AI work management snapshot' using errcode = '22023';
  end if;

  begin
    perform (p_payload->>'updatedAt')::timestamptz;
  exception when others then
    raise exception 'Invalid snapshot modification timestamp' using errcode = '22023';
  end;

  if p_expected_updated_at is null then
    insert into public.ai_work_management_data(username, payload, updated_at)
    values (p_username, p_payload, v_updated_at)
    on conflict (username) do nothing
    returning updated_at into v_updated_at;

    if not found then
      raise exception 'Cloud snapshot changed; reload before uploading' using errcode = '40001';
    end if;
  else
    update public.ai_work_management_data
       set payload = p_payload, updated_at = v_updated_at
     where username = p_username
       and updated_at = p_expected_updated_at
    returning updated_at into v_updated_at;

    if not found then
      raise exception 'Cloud snapshot changed; reload before uploading' using errcode = '40001';
    end if;
  end if;

  return jsonb_build_object('saved', true, 'updated_at', v_updated_at);
end;
$function$;

revoke all on function public.ai_work_management_get_data(text, text) from public, anon, authenticated;
revoke all on function public.ai_work_management_put_data(text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.ai_work_management_get_data(text, text) to service_role;
grant execute on function public.ai_work_management_put_data(text, text, jsonb, timestamptz) to service_role;

commit;
