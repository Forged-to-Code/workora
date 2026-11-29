# Workora — Wispr Flow × Scaler Hackathon MVP

**Don't Type for a Job. Speak for Your Future.**

## Quick demo (no account, packages or API key)
Open `Workora_Demo.html` in a browser. It contains a standalone React demo bundle and 36 fictional listings, with local browser storage. If your browser blocks file-based storage, serve the folder locally (`python3 -m http.server 8080`) and visit `http://localhost:8080/Workora_Demo.html`. No genuine ID documents or passwords are needed. Use Login → Enter worker demo / employer demo / admin demo. This is a separate demo, not live authentication.

## Development (Node 22+)
```sh
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`. Vite reads `.env.local`; set `VITE_DEMO_MODE=true` for a fictional, local-storage demonstration. `npm run build` creates `dist/`. `npm run test` runs Vitest. `npx playwright install chromium` and `npm run test:e2e` run the browser test. Package registry access was unavailable during delivery; the modern Vite build and npm-based tests have not been executed. No lockfile is fabricated. The standalone HTML was separately transpiled and browser-smoke-tested with the available local React 16 UMD runtime; it is not intended for deployment or live authentication.

## Live backend configuration (staging first)
1. Create a Supabase project at https://supabase.com/dashboard. Copy the project URL and publishable key into `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` or `.env.local`. Set `VITE_DEMO_MODE=false`. Do not put service role or private keys in VITE variables. Browser auth uses Supabase JS session persistence and automatic token refresh; this Vite SPA does not use Next.js server helpers or middleware.
2. Install the Supabase CLI following https://supabase.com/docs/guides/local-development/cli/getting-started and run `supabase login`, `supabase link --project-ref YOUR_PROJECT_REF`, `supabase db push`. Alternatively inspect and run the migration in a fresh staging project's SQL editor. The SQL creates tables, RLS, storage policies, triggers, status-transition RPCs, PostGIS geometry, indexes, a public listing view and per-user function rate quotas. **Do not run against a production database without review.**
3. In Supabase, open Authentication → Sign In / Providers → Email. Keep the Email provider enabled and turn off Confirm email so new users are signed in immediately after registration. Under URL Configuration, set the Site URL and allowed redirect URLs for your site. The reset button requests a recovery email. The in-app password recovery callback is still pending. Configure SMTP for production.
4. Register a worker and employer through Workora. Roles are assigned from signup metadata only as worker or employer; admin must be provisioned by a trusted SQL editor operator: `update public.profiles set role='admin' where id='YOUR_ADMIN_AUTH_UUID';` Never expose that action to users.
5. Publish a test job from the employer account. The live mode deliberately begins with no jobs; fictional demo rows are never loaded into production. `supabase/seed.sql` documents the separation.

For an existing project, apply the [account profile migration](supabase/migrations/202611290002_account_profiles.sql) in the Supabase SQL Editor. It creates missing Workora profiles for earlier signups and keeps existing roles and verification statuses. Choose **Worker** or **Employer** when registering. Sign-in opens the dashboard for the role stored on the account.

## Gemini API

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey). Add it as `GEMINI_API_KEY` in the project’s [Edge Function Secrets](https://supabase.com/dashboard/project/_/functions/secrets). For a local Supabase stack, keep the key in the ignored `supabase/functions/.env` file.
2. Deploy [`parse-job-intent`](supabase/functions/parse-job-intent/index.ts) to your Supabase project with JWT verification enabled. Set `APP_ORIGIN` to the frontend’s exact origin when it differs from `http://localhost:5173`.
3. Sign in, then submit a written or dictated job command. The search filters display **Parser: Gemini** when the request succeeds. Anonymous users and failed requests use the local parser.

The function uses `gemini-3.5-flash-lite` by default. Set the optional `GEMINI_MODEL` secret to use another model that supports structured output. The function validates responses and enforces the authenticated user’s search quota.

## Voice search

In the Vite app, select **Start voice input** and allow microphone access in your browser. Workora uses the browser’s Web Speech API with English (India) or Hindi (India), based on the header’s language setting. Finish speaking or select **Stop listening**, review the transcript, then choose **Find matching jobs**. Submitted commands use the existing Gemini integration for signed-in users when configured, with the local parser as a fallback.

Speech recognition depends on browser support and may use a network service. The command field also accepts typed text and dictation from your [Wispr Flow shortcut](https://wisprflow.ai/). The standalone HTML demo includes Wispr Flow and keyboard input.

## Location
Local demo uses known Bengaluru area centers and Haversine straight-line distance. The installed React app includes Leaflet/React Leaflet with OpenStreetMap tiles and attribution. The standalone offline demo has a labeled schematic map plus street-map links. For additional geocoding:
```sh
supabase secrets set GEOCODING_BASE_URL=https://nominatim.openstreetmap.org GEOCODING_CONTACT_EMAIL=YOUR_CONTACT_EMAIL
supabase functions deploy geocode-location
```
The adapter caches in-process, checks user quotas, limits requests per instance, and does not use autocomplete. Public Nominatim requires an app-wide rate limit and persistent caching; configure a production provider or shared rate-limiting proxy before public traffic. Set an authorized provider URL if self-hosted. Employer posting currently uses known Bengaluru areas. Client-side search filters the fetched public jobs (up to 1,000); PostGIS location column and index are ready, but server-side radius queries and pagination are a scale-up task.

## Verification

Apply the [database verification migration](supabase/migrations/202611290001_database_verification.sql) after the initial Workora migration. It disables uploads and approval through the app API and preserves previously stored records.

After reviewing an account manually, open **Table Editor → profiles**, find the user by `id`, and set `verification_status` to `verified`. You can make the same change in the SQL Editor with the user’s UUID.

```sql
update public.profiles
set verification_status = 'verified'
where id = '<user UUID>'
returning id, full_name, role, verification_status;
```

Workers and employers see their current status under **Verification**. Published jobs reflect their employer’s status from the same `profiles` row.

## Hackathon demo flow
- Log in as worker demo. Enter: `Mujhe Bangalore mein 5 kilometre ke andar electrician ka kaam chahiye, jisme roz ke 800 rupaye milen.` Demo chooses Vajarahalli as an explicit default starting point; edit filters if needed.
- Review skill, radius, wage and wage period, and matching cards. Save a job, select the first electrician job, then confirm Apply. Check My applications.
- Log out, enter employer demo, open Applicants and shortlist the worker. Post a new job via the form or command `Hire two electricians in Electronic City paying ₹900 per day.` Fill missing details and confirm publish.
- Return to worker demo to see application status and notifications. The admin demo can view accounts and moderate jobs.

## Deployment
On Vercel import this folder as a Git repository, select Vite, install `npm install`, build `npm run build`, output `dist`. Set frontend environment variables, keep demo mode off for live deployment. Set the backend `APP_ORIGIN` secret to your final HTTPS origin and redeploy functions. Update Supabase authentication redirects. Never deploy the standalone demo as a live site.

## Delivery scope and verification
- Implemented: responsive black/green React screens, public/worker/employer/admin navigation, 36 fictional jobs, deterministic filters/ranking, demo accounts, applications/saving, employer posting/status changes, reporting/manual verification, local persistence, real Supabase REST/auth/storage integration code, SQL migration and Gemini/geocoding Edge Functions.
- Browser smoke test: standalone demo loaded, searched three eligible electrician results, saved and applied, employer shortlisted and posted, worker saw updated status, manual verification request and demo admin approval completed, mobile width 390px had no horizontal overflow, no page JS exceptions. The test ran via Playwright `set_content` because this sandbox blocks navigation, with an in-memory localStorage shim; actual storage persistence across reload was not verified. See `tests/offline_smoke.py`.
- Not yet tested: hosted Supabase verification migration, real geocoder, Wispr device integration, online tiles, production deployment, security/load testing. The frontend uses Supabase JS for auth and direct REST for database requests. The app uses custom React screens and styles; dependencies are prepared but not all used. Hash routing uses custom route state inside a HashRouter wrapper. English/Hindi switching is partial, not complete localization. No worker photos or supplied logo were present; temporary wordmark and illustrative waveform are used. Applicant summary RPC is included, UI currently shows applicant IDs. Job editing, complete onboarding, notification read management, audit logs, employer suspension and full password reset callback still need completion. Legal texts are drafts, not legal advice. Not production-certified.

## Official reference links
- Gemini structured output: https://ai.google.dev/gemini-api/docs/structured-output
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Wispr Flow setup: https://wisprflow.ai/
- OSM policy: https://operations.osmfoundation.org/policies/tiles/ and https://operations.osmfoundation.org/policies/nominatim/


## Picture-first accessibility update

All 12 trade categories now have original embedded SVG worker-and-tool illustrations, English/Hindi labels, and a tap-to-filter action. Listing cards use the relevant trade illustration rather than implying an actual employer or workplace photograph. These illustrations work offline. Browser checks: `python tests/offline_smoke.py` and `python tests/visual_smoke.py` (requires Playwright and Chromium). Actual low-literacy user testing and live-provider verification remain outstanding.
