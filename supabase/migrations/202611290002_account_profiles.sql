begin;

create or replace function public.new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 'New user'), 150),
    case when lower(btrim(new.raw_user_meta_data ->> 'role')) = 'employer' then 'employer' else 'worker' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.new_user() from public, anon, authenticated;

create or replace trigger workora_new_user
after insert on auth.users
for each row execute function public.new_user();

-- Accounts created before the signup trigger was installed still need a Workora profile.
insert into public.profiles (id, full_name, role, created_at)
select
  account.id,
  left(coalesce(nullif(btrim(account.raw_user_meta_data ->> 'full_name'), ''), 'New user'), 150),
  case when lower(btrim(account.raw_user_meta_data ->> 'role')) = 'employer' then 'employer' else 'worker' end,
  coalesce(account.created_at, now())
from auth.users as account
where not exists (select 1 from public.profiles where id = account.id)
on conflict (id) do nothing;

commit;
