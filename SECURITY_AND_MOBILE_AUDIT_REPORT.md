# Security, Vulnerability, Bug & Mobile Layout Audit Report

**Repository:** `sharmaa-abhi/Smitri_NER` (`smitri`)  
**Date:** 2026-12-11  
**Framework:** Next.js `16.5.1` (upgraded from `16.3.8`), React `18.3.1`, TypeScript `5.7.3`

---

## 1. Executive Summary

This report documents the mobile-first layout restructure, security vulnerability audit, dependency audit, and bug fixes applied across the `Smitri_NER` web application, along with remaining operational recommendations and verification results.

### Key Outcomes
- **Mobile Layout Structure Upgraded:** Implemented a mobile-first app shell (`< 1024px`) with a flush sticky top app bar, a persistent 5-tab bottom navigation bar (`MobileBottomNav`), safe-area viewport coverage (`viewportFit: "cover"`), collision-free overlay positioning, and responsive modal/grid fixes.
- **Security Hardened:** Upgraded `next` from `16.3.8` to `16.5.1` (`npm audit`: **0 vulnerabilities**), added server-side authentication (`resolveAuthenticatedUser`) and user-scoped data isolation across all 5 `/api/*` routes, blocked mass assignment and unvalidated inputs, removed hardcoded Supabase URL/key fallbacks, added HTTP security headers in `next.config.js`, and fixed Markdown injection in Telegram alert payloads.
- **Bugs Fixed:** Fixed the offline sync HTTP method mismatch (`lib/offlineStorage.ts`), fixed the caregiver alert enum typo (`MEDICATION_MISSED` -> `MISSED_MEDICINE`), removed `filter: contrast(115%)` on `<html>` that breaks `position: fixed` elements in high-contrast mode, fixed nested `<main>` and nested `<button>` HTML issues, and fixed the broken `next lint` script in `package.json`.

---

## 2. Mobile-First Layout Structure Updates

| Area | What Changed | File(s) |
| :--- | :--- | :--- |
| **Viewport & Safe Areas** | Added `viewportFit: "cover"` to `viewport` export so `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` work on notched devices/PWAs; updated `<main>` bottom padding to `pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-12`. | `app/layout.tsx` |
| **Persistent Mobile Bottom Nav** | Added a `< lg` fixed bottom 5-tab navigation bar (`MobileBottomNav`) with `>= 54px` touch targets, active state styling, `env(safe-area-inset-bottom)` padding, and auth-aware tabs (`Dashboard / Games / Reminders / Care / SOS` when signed in; `Home / Features / Games / Blog / SOS` for guests). | `components/MobileBottomNav.tsx`, `app/layout.tsx` |
| **Sticky Compact Mobile Header & Drawer** | Converted `< lg` header to a flush sticky top bar with `safe-area-inset-top` padding, `>= 44px` touch targets, outside-tap backdrop dismissal, `>= 44px` drawer action buttons, and an "Explore" quick-link grid (`Features`, `Results`, `Blog`, `Case Studies`). | `components/Navbar.tsx` |
| **Overlay & Z-Index Stacking** | Lowered `Navbar`, `MobileBottomNav`, and `AccessibilityDock` to `z-40` so in-page `z-50` modals appear above them. Raised `AccessibilityDock` above `MobileBottomNav` (`bottom-[calc(4.75rem+env(safe-area-inset-bottom))]`), added `Escape`-key close, and bound 1-tap Call/WhatsApp links to the active user's `emergencyName`/`emergencyPhone`. | `components/AccessibilityDock.tsx` |
| **PWA Toast & Install Banner Collisions** | Moved the "Back Online & Synced!" toast to the top (`top-[max(4.5rem,...)]`) and positioned the install prompt above `MobileBottomNav` with right clearance (`right-16`) so it does not collide with `AccessibilityDock`, plus `44px` close buttons. | `components/PWAProvider.tsx` |
| **High-Contrast Fixed-Position Bug** | Removed `filter: contrast(115%)` from `html.high-contrast-mode` (which created a containing block breaking `position: fixed` overlays) and replaced it with high-contrast CSS variables. | `app/globals.css` |
| **Page-Level Mobile Ergonomics** | Added `max-h-[90dvh] overflow-y-auto`, backdrop click dismissal, and `44px` close targets on modals; fixed nested `<main>` on game stage; fixed nested `<button>` on dashboard reminder cards; added `flex-wrap` on mood buttons; adjusted `MemoryMatchArena` grid columns for 320px screens; wrapped `results` notice banner and enlarged voice pace buttons to `min-h-[44px]`. | `app/page.tsx`, `app/dashboard/page.tsx`, `app/games/page.tsx`, `app/games/[gameId]/page.tsx`, `app/reminders/page.tsx`, `app/results/page.tsx`, `components/games/MemoryMatchArena.tsx` |

---

## 3. Vulnerabilities, Errors & Problems Found and Fixed

### 3.1 Critical & High Severity

1. **Critical/High Advisories in `next@16.3.8` (`npm audit`) — FIXED**
   - **Finding:** `npm audit` reported 9 advisories on `next@16.3.8` (2 Critical RCE advisories in Image Optimization SVG handling and `use cache` typed arrays, 1 High DoS in Server Actions, and 6 Moderate cache/header/cookie advisories).
   - **Fix:** Upgraded `next` to `16.5.1` (`package.json`, `package-lock.json`). Post-upgrade `npm audit` reports **0 vulnerabilities**.

2. **Unauthenticated API Endpoints & Multi-Tenant PII Exposure — FIXED**
   - **Finding:** All 5 API routes (`GET /api/dashboard`, `GET/PUT /api/profile`, `GET/POST/PATCH /api/reminders`, `POST /api/game-result`, `POST /api/alerts`) lacked server-side authentication. Any unauthenticated request could read/modify `users[0]` PII (names, emails, phone numbers, caregiver/doctor contacts, medication schedules, alerts), and `lib/db.ts` (`getDbAsync`) queried all users via `prisma.user.findMany()`.
   - **Fix:** Created `lib/apiAuth.ts` (`resolveAuthenticatedUser`, `unauthorizedResponse`) verifying Clerk (`auth()` / `currentUser()`) or Supabase (`supabase.auth.getUser()`), returning HTTP `401` with `Cache-Control: no-store` when unauthenticated (unless `ENABLE_DEMO_FALLBACK=true` is explicitly configured). Added user-scoped DB operations (`getDbForUserAsync`, `upsertUserForUserAsync`, `updateReminderStatusForUserAsync`) in `lib/db.ts` to enforce ownership and prevent cross-user IDOR.

3. **Mass Assignment & Unvalidated User Input (`app/api/*`, `lib/db.ts`) — FIXED**
   - **Finding:** `PUT /api/profile` passed raw `req.json()` directly into `upsertUserAsync(body)`. Furthermore, `upsertUserAsync` ran `prisma.user.findFirst({ where: userData.email ? { email: userData.email } : undefined })`, which matched an arbitrary first user when `email` was omitted. `POST /api/game-result`, `POST/PATCH /api/reminders`, and `POST /api/alerts` also lacked type/range/enum validation, and `POST /api/alerts` leaked `details: String(error)` on 500 errors.
   - **Fix:** Added strict field allowlists, enum checks (`VALID_GAME_IDS`, `ALLOWED_CATEGORIES`, `ALLOWED_PRIORITIES`, `ALLOWED_ALERT_TYPES`, `ALLOWED_SEVERITIES`), numeric clamping (`clampNumber`), phone/text sanitization (`sanitizePhone`, `sanitizeText`), and generic 500 error responses.

4. **Hardcoded Supabase Project URL & Publishable Key Fallbacks — FIXED**
   - **Finding:** `lib/client.ts` and `lib/server.ts` fell back to a hardcoded Supabase project URL and publishable key when environment variables were absent.
   - **Fix:** Removed hardcoded fallbacks; `lib/client.ts` now throws an explicit configuration error if `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are unset, and `lib/server.ts` returns `null` cleanly when unconfigured.

5. **Missing HTTP Security Headers — FIXED**
   - **Finding:** `next.config.js` did not configure defensive HTTP headers and left `X-Powered-By` enabled.
   - **Fix:** Added `poweredByHeader: false` and `headers()` in `next.config.js` setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: on`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`, and `Strict-Transport-Security` in production.

### 3.2 Medium & Low Severity Bugs / Configuration Issues

6. **Telegram Markdown Injection in `lib/alerts.ts` — FIXED**
   - **Finding:** User-supplied `patientName`, `details`, and `caregiverPhone` were interpolated unescaped into Telegram `sendMessage` with `parse_mode: 'Markdown'`.
   - **Fix:** Escaped Markdown control characters (`_`, `*`, `` ` ``, `[`, `]`) in `lib/alerts.ts` and added a safe fallback title if `alertType` is unrecognized.

7. **Caregiver Alert Enum Mismatch & Error Handling (`app/caregiver/page.tsx`) — FIXED**
   - **Finding:** `app/caregiver/page.tsx` dispatched `alertType: 'MEDICATION_MISSED'`, while `lib/alerts.ts` expected `'MISSED_MEDICINE'` (causing `alertTitles[payload.alertType]` to resolve to `undefined`). It also displayed a green success banner even when `/api/alerts` returned an error status, and used hardcoded static `trendData` instead of session scores.
   - **Fix:** Changed `'MEDICATION_MISSED'` to `'MISSED_MEDICINE'`, handled non-OK responses cleanly in the UI, and derived `trendData` from `recent7` sessions when present.

8. **Offline Sync HTTP Method Bug (`lib/offlineStorage.ts`) — FIXED**
   - **Finding:** `syncOfflineDataWithServer()` sent `method: 'POST'` for every queued item, breaking `REMINDER_STATUS` syncs (which require `PATCH /api/reminders`) and `PROFILE_UPDATE` syncs (which require `PUT /api/profile`).
   - **Fix:** Added `method` support to `SyncQueueItem` and mapped `REMINDER_STATUS` -> `PATCH` and `PROFILE_UPDATE` -> `PUT`.

9. **Insecure Client Cookie Flag (`lib/auth.tsx`) — FIXED**
   - **Finding:** `document.cookie` wrote `smitri_auth=true` without the `Secure` attribute on HTTPS origins.
   - **Fix:** Added `setAuthSessionCookie()` appending `; Secure` when `window.location.protocol === "https:"`. (Server API authorization does not trust this cookie.)

10. **Broken `npm run lint` Script (`package.json`) — PARTIALLY FIXED**
    - **Finding:** `package.json` had `"lint": "next lint"`, which fails in Next.js 16 (`Invalid project directory provided, no such directory: .../lint`). Additionally, `eslint` and `eslint-config-next` are not installed in `devDependencies` even though `eslint.config.mjs` exists.
    - **Fix:** Updated `"lint"` in `package.json` to `"eslint ."`. **Remaining action:** Install `eslint` and `eslint-config-next` in `devDependencies` if you want `npm run lint` to run locally.

---

## 4. Remaining Advisories & Limitations (Not Auto-Changed)

1. **Unused `lib/middleware.ts`:** `lib/middleware.ts` is not wired into `proxy.ts`, uses non-null assertions on `process.env.NEXT_PUBLIC_SUPABASE_URL!`, and redirects to `/auth/login` (this app's login route is `/login`). Consider removing or updating it if Supabase middleware is needed alongside Clerk.
2. **Client-Side Demo Login vs. Authenticated APIs:** Because API routes now require real Clerk or Supabase authentication by default (`401` otherwise), using the 1-click Demo Login on `/login` in local/preview environments requires setting `ENABLE_DEMO_FALLBACK=true` in `.env.local` if you want demo mode to read/write `/api/*`. Client pages gracefully fall back when API calls return `401`.
3. **Database & Tracked Local Store (`data/smriti_store.json`):** `data/smriti_store.json` is tracked in git; runtime local-fallback writes mutate this tracked file, and Next.js build logs noted that React 18 support is deprecated in Next.js 16 (upcoming Next.js 17 will require React 19).
4. **Content-Security-Policy (CSP):** A strict `Content-Security-Policy` header was not added to `next.config.js` to avoid blocking Clerk, Supabase, Google Fonts, and Vercel Analytics without an allowlist tailored to your deployment domains. Add a tested CSP header before production launch.
5. **Dual `.env` and `.env.local` Files:** Both `.env` and `.env.local` exist locally (both properly gitignored). Keep environment variables consolidated in `.env.local` for local dev and platform secrets for production.

---

## 5. Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| **TypeScript** | `npx tsc --noEmit` | **Passed** (Exit code `0`) |
| **Dependency Vulnerabilities** | `npm audit` | **Passed** (`found 0 vulnerabilities`) |
| **i18n Key Parity** | `npm run check-i18n` | **Passed** (`232 / 232` keys for EN, AS, BN, HI) |
| **Production Build** | `npm run build` | **Passed** (Next.js `16.5.1` Turbopack compiled and generated 23/23 routes) |
| **ESLint** | `npm run lint` / `npx eslint .` | **Not installed** (`eslint` package not present in `devDependencies`) |
