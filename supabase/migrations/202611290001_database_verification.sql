begin;

-- Profiles are the source of verification status for accounts and public listings.
-- Only trusted database operators can change that status.
revoke update (verification_status) on table public.profiles from public, anon, authenticated;
revoke insert (verification_status), update (verification_status)
  on table public.employer_profiles from public, anon, authenticated;

-- Retain previous requests and files for database operators.
revoke all on table public.verification_requests from public, anon, authenticated;
revoke execute on function public.review_verification(uuid, text) from public, anon, authenticated;
drop policy if exists verification_insert on public.verification_requests;
drop policy if exists verification_read on public.verification_requests;
drop policy if exists workora_doc_insert on storage.objects;
drop policy if exists workora_doc_read on storage.objects;

commit;
