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
  v_tool jsonb;
begin
  if not coalesce(public.company_verify_credentials(p_username, p_password), false) then
    raise exception 'Invalid credentials' using errcode = '28000';
  end if;

  if p_payload is null
     or jsonb_typeof(p_payload) is distinct from 'object'
     or p_payload->>'schemaVersion' is distinct from '2'
     or jsonb_typeof(p_payload->'categories') is distinct from 'array'
     or jsonb_typeof(p_payload->'tools') is distinct from 'array'
     or p_payload ? 'accounts'
     or coalesce(jsonb_array_length(p_payload->'categories'), 1001) > 100
     or coalesce(jsonb_array_length(p_payload->'tools'), 501) > 500
     or octet_length(p_payload::text) > 5242880 then
    raise exception 'Invalid AI work management snapshot' using errcode = '22023';
  end if;

  begin
    perform (p_payload->>'updatedAt')::timestamptz;
  exception when others then
    raise exception 'Invalid snapshot modification timestamp' using errcode = '22023';
  end;

  for v_tool in select value from jsonb_array_elements(p_payload->'tools')
  loop
    if jsonb_typeof(v_tool) is distinct from 'object'
       or not (v_tool ? 'rating')
       or not (
         jsonb_typeof(v_tool->'rating') = 'null'
         or (
           jsonb_typeof(v_tool->'rating') = 'number'
           and (v_tool->>'rating') ~ '^[1-5]$'
         )
       ) then
      raise exception 'Invalid AI tool rating' using errcode = '22023';
    end if;
  end loop;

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

revoke all on function public.ai_work_management_put_data(text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.ai_work_management_put_data(text, text, jsonb, timestamptz) to service_role;