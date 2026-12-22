begin;
create schema if not exists private;
create table if not exists private.limo_referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-F0-9]{12}$'),
  created_at timestamptz not null default now()
);
create table if not exists private.limo_referral_claims (
  referred_user_id uuid primary key references auth.users(id) on delete cascade,
  referrer_user_id uuid not null references auth.users(id) on delete cascade,
  referral_code text not null check (referral_code ~ '^[A-F0-9]{12}$'),
  created_at timestamptz not null default now(),
  premium_awarded_until timestamptz
);
create index if not exists limo_referral_claims_referrer_created_idx
  on private.limo_referral_claims(referrer_user_id, created_at desc);
alter table private.limo_referral_codes enable row level security;
alter table private.limo_referral_claims enable row level security;
revoke all on table private.limo_referral_codes from public, anon, authenticated;
revoke all on table private.limo_referral_claims from public, anon, authenticated;
create or replace function public.limo_get_referral_link()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_invited integer := 0;
  v_rewarded integer := 0;
  v_try integer;
begin
  if v_uid is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode = '28000'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid and not coalesce(p.is_suspended, false)) then
    raise exception 'ACCOUNT_UNAVAILABLE' using errcode = '42501';
  end if;
  select c.code into v_code from private.limo_referral_codes c where c.user_id = v_uid;
  if v_code is null then
    for v_try in 1..5 loop
      v_code := upper(substr(replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 12));
      insert into private.limo_referral_codes(user_id, code) values (v_uid, v_code) on conflict do nothing;
      select c.code into v_code from private.limo_referral_codes c where c.user_id = v_uid;
      exit when v_code is not null;
    end loop;
  end if;
  if v_code is null then raise exception 'REFERRAL_CODE_CREATE_FAILED'; end if;
  select count(*)::integer, count(*) filter (where c.premium_awarded_until is not null)::integer
    into v_invited, v_rewarded from private.limo_referral_claims c where c.referrer_user_id = v_uid;
  return jsonb_build_object('ok', true, 'code', v_code, 'invited_count', coalesce(v_invited, 0),
    'rewarded_count', coalesce(v_rewarded, 0), 'reward_days', coalesce(v_rewarded, 0));
end;
$function$;
create or replace function public.limo_claim_referral(p_code text)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_referrer uuid;
  v_created_at timestamptz;
  v_confirmed_at timestamptz;
  v_referrer_premium boolean;
  v_referrer_expires timestamptz;
  v_new_expiry timestamptz;
  v_claimed uuid;
  v_code text := upper(btrim(coalesce(p_code, '')));
begin
  if v_uid is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode = '28000'; end if;
  if v_code !~ '^[A-F0-9]{12}$' then return jsonb_build_object('ok', false, 'code', 'REFERRAL_CODE_INVALID'); end if;
  select u.created_at, u.confirmed_at into v_created_at, v_confirmed_at from auth.users u where u.id = v_uid;
  if v_created_at is null or v_created_at < now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'code', 'REFERRAL_WINDOW_CLOSED');
  end if;
  if v_confirmed_at is null then return jsonb_build_object('ok', false, 'code', 'REFERRAL_ACCOUNT_NOT_CONFIRMED'); end if;
  if not exists (select 1 from public.profiles p where p.id = v_uid and not coalesce(p.is_suspended, false)) then
    return jsonb_build_object('ok', false, 'code', 'REFERRAL_ACCOUNT_UNAVAILABLE');
  end if;
  select c.user_id into v_referrer from private.limo_referral_codes c where c.code = v_code for update;
  if v_referrer is null then return jsonb_build_object('ok', false, 'code', 'REFERRAL_CODE_INVALID'); end if;
  if v_referrer = v_uid then return jsonb_build_object('ok', false, 'code', 'REFERRAL_SELF_NOT_ALLOWED'); end if;
  select p.is_premium, p.premium_expires_at into v_referrer_premium, v_referrer_expires
    from public.profiles p where p.id = v_referrer and not coalesce(p.is_suspended, false) for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'REFERRER_UNAVAILABLE'); end if;
  insert into private.limo_referral_claims(referred_user_id, referrer_user_id, referral_code)
    values (v_uid, v_referrer, v_code)
    on conflict (referred_user_id) do nothing returning referred_user_id into v_claimed;
  if v_claimed is null then return jsonb_build_object('ok', false, 'code', 'REFERRAL_ALREADY_CLAIMED'); end if;
  if coalesce(v_referrer_premium, false) and v_referrer_expires is null then
    v_new_expiry := null;
  else
    v_new_expiry := greatest(coalesce(v_referrer_expires, now()), now()) + interval '1 day';
    update public.profiles set is_premium = true, premium_expires_at = v_new_expiry, updated_at = now() where id = v_referrer;
  end if;
  update private.limo_referral_claims set premium_awarded_until = v_new_expiry where referred_user_id = v_uid;
  return jsonb_build_object('ok', true, 'code', 'REFERRAL_REWARDED',
    'reward_days', case when v_new_expiry is null then 0 else 1 end, 'premium_expires_at', v_new_expiry);
end;
$function$;
revoke all on function public.limo_get_referral_link() from public, anon;
grant execute on function public.limo_get_referral_link() to authenticated;
revoke all on function public.limo_claim_referral(text) from public, anon;
grant execute on function public.limo_claim_referral(text) to authenticated;
insert into public.limo_schema_migrations(version, notes)
select '2.24.2', 'AI response line caps and single-use premium referral rewards'
where not exists (select 1 from public.limo_schema_migrations where version = '2.24.2');
commit;
