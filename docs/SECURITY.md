# Security checklist (AKR Genesis / ORIS)

Last pass: 22 Dec 2026. "Tested" means tested here with fake or local servers. Nothing here has been tested against the real Supabase or on the live site unless it says so.

## Done in code
| Item | Where | Tested how |
|---|---|---|
| Security headers on every page: CSP, no framing, nosniff, referrer, permissions, HSTS | `public/_headers` | Local server with the same headers; home, VECTRA, login, About loaded with 0 CSP violations. NOT yet seen on the live site |
| `/api/health` shows only `{ok:true}` (no key or model info) | `worker/index.ts` | Code only |
| Chat request size limit (1.5 MB) before parsing | `worker/index.ts` | Code only |
| Error messages no longer show setup details (key names, AI error text) | `worker/index.ts`, `src/oris/api.ts` | Code only |
| Database rules: users see only their own chats and credits; cannot edit credits; cannot call spend or grant | `supabase/schema.sql` | 27 checks on a throw-away Postgres (`tests/schema-sql.test.mjs`) |
| Row caps (300 chats, 5000 messages per user) so nobody can fill the free database through the API | `supabase/hardening.sql` | Same 27 checks |
| Optional bot check on login, sign-up and password reset (Cloudflare Turnstile). Off until you set the key | `src/oris/Turnstile.tsx` | Compiles; off by default. The real widget is NOT tested |
| `npm audit` (production packages) | | 0 vulnerabilities |

## You must do (I cannot do these)
1. Supabase > SQL Editor: run `supabase/hardening.sql` (safe to run again). Then run `supabase/schema.sql` and `supabase/search.sql` if you have not already.
2. Supabase > Authentication > URL Configuration: add the `/oris` and `/login` addresses to Redirect URLs.
3. Supabase > Authentication: turn on "Leaked password protection" and set minimum password length to 8 or more, if the option is shown on your plan.
4. Bot check (optional but recommended): create a free Turnstile widget in Cloudflare. Put the SITE key in Cloudflare build variables as `VITE_TURNSTILE_SITE_KEY`. Put the SECRET key ONLY in Supabase > Authentication > Attack Protection (Captcha). Do both together: if you turn it on in Supabase before the site key is deployed, nobody can log in.
5. Make sure the old Tavily key was rotated. Keys live only in Cloudflare settings.
6. After merging, open the live site and check the headers (browser dev tools > Network > any page > Response headers).

## Not done yet
- Per-IP rate limiting in front of `/api/chat` (the daily limit per user and the Supabase login limits exist, but a flood of fake tokens still reaches Supabase).
- Live row-level-security check on the real database.
- Payment security: not built yet; payments are not open.
