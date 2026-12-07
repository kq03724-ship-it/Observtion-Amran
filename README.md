# رفيق · Refiq

AMRAN Establishment L.L.C — HSE observation card app.

- **Staff**: open the app (or scan the QR poster), fill the 7-field observation card, get a reference number.
- **HSE supervisors**: log in (email + password) to the dashboard: overview, analytics and reports, change a report's status, open evidence, export to Excel.

Separate project: its own repository, its own Supabase project (`REFIQ`, ref hxclqfcgrosljqihrhbz). It shares nothing with AMRAN Document Control.

## Stack
React 19 + Vite · GSAP + ScrollTrigger · Lenis (driven by the GSAP ticker) · React Bits effects (Blur Text, Light Rays, Star Border, Count Up) in `src/components` · Supabase · Capacitor 9 for the Android and iPhone apps · Tajawal typeface (bundled, works offline).
All motion respects `prefers-reduced-motion`.

## Structure
```
src/
  App.jsx            hash routes + screen transitions
  home/              home screen
  form/              observation card (7 steps)
  dashboard/         login, overview, analytics, reports, report panel, CSV export
  components/        Brand, Icon, BlurText, LightRays, StarBorder, CountUp, Reveal, Strata
  lib/               supabase client, motion (GSAP + Lenis), language, routes, local history, sites
public/config.js     Supabase URL + publishable key + form token (public by design; the database's RLS decides access)
android/, ios/       native app projects (Capacitor)
assets/              icon and splash sources for `npm run app:assets`
archive/             the files uploaded before the rebuild, kept untouched
```

Routes: `#/` home · `#/new` (also `?type=safe|unsafe`) · `#/dashboard/overview|analytics|reports` (old `#admin` links still work).

## Commands (Node 24)
| Command | What it does |
|---|---|
| `npm install` | install |
| `npm run dev` | local preview at http://localhost:5173 |
| `npm run build` | web build in `dist/` (deployable to Vercel) |
| `npm run app:sync` | build and copy into the Android and iPhone projects |
| `npm run app:android` | open in Android Studio (build/run/sign the store bundle) |
| `npm run app:ios` | open in Xcode (macOS only) |
| `npm run app:assets` | regenerate app icons and splash screens from `assets/` |

Preview without a database: set `demo: true` in `public/config.js` (fake data, nothing is sent). Never on the live app.

## Test APK
Every push builds a debug APK in GitHub Actions (workflow *Android APK (test build)*); download `refiq-debug-apk` from the run.

## Publishing to the stores (owner's accounts)
- Google Play: Google Play Console developer account, a signing key, `Build > Generate Signed Bundle` in Android Studio, upload the `.aab`.
- App Store: Apple Developer Program membership, a Mac with Xcode, `Product > Archive`, upload through Xcode.
- App id: `om.amran.refiq` (cannot change after the first store release — confirm before publishing).
- The app icon in `assets/icon-only.png` is made from the supplied 412 px icon; replace it with the original high-resolution file before publishing, then run `npm run app:assets`.
