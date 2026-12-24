# Website QA report (launch-quality branch, 24 Dec 2026)

Commit tested: `1f32240` (built with `vite build`, served with `vite preview`).

## What was checked (automatic, in a headless browser)
| Check | Result |
|---|---|
| Sideways scrolling on 8 pages (/, /about, /contact, /privacy, /terms, /login, /oris, /vectra) at 6 sizes (360×740, 390×844, 800×360, 768×1024, 1024×768, 1280×650) | 0 pages scroll sideways |
| Overlap of homepage title, tagline, buttons and nav at 10 sizes (320×568 to 1280×810, portrait and landscape) | 0 overlaps, title never cut, buttons on screen |
| Page errors (JavaScript) on all pages | 0 |
| Failed network requests | Only Google Fonts, which the sandbox blocks. Expected here, not a site bug. |

## What was NOT checked yet
1. Intro with sound on a real phone (autoplay rules differ by browser).
2. Clicking through: intro → homepage → ORIS → chat → Premium → login → back to home.
3. Login with a real Supabase account, Google sign-in, password reset.
4. ORIS answers from the real AI model (live tests in docs/ORIS_TEST_PROMPTS.md).
5. Image making and the credit count on the live site.
6. Screenshots on a real phone.

## Known issues
1. After login the intro can appear. Cause is most likely the Supabase Site URL / Redirect URL settings (see chat). Needs the founder's Supabase change.
2. On a 1440×810 desktop the VECTRA control buttons sit over the bottom of the robot. Readable, but should be moved.
