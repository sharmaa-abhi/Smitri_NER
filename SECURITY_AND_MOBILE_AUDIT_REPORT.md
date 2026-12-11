# Security, Vulnerability, Bug & Mobile Layout Audit Report

**Repository:** `sharmaa-abhi/Smitri_NER` (`smitri`)  
**Date:** 2026-12-11  
**Framework:** Next.js `16.5.1` (upgraded from `16.3.8`), React `18.3.1`, TypeScript `5.7.3`

---

## 1. Executive Summary

This report documents the mobile-first layout restructure, security vulnerability audit, dependency audit, and bug fixes applied across the `Smitri_NER` web application, along with remaining operational recommendations and verification results.

### Key Outcomes
- **Mobile Layout Structure Upgraded:** Implemented a mobile-first app shell (`< 1024px`) with a flush sticky top app bar, a persistent 5-tab bottom navigation bar (`MobileBottomNav`), safe-area viewport coverage (`viewportFit: "cover"`), collision-free overlay positioning, and responsive modal/grid fixes.
- **Security Hardened:** Upgraded `next` from `16.3.8` to `16.5.1` (`npm audit`: **0 vulnerabilities**), added server-side authentication (`resolveAuthenticatedUser`) and user-scoped data isolation across all 5 `/api/*` routes, enforced strict JSON body parsing (`400` on malformed JSON), blocked mass assignment and unvalidated inputs, switched API record IDs to `crypto.randomUUID()`, removed hardcoded Supabase URL/key fallbacks, hardened `lib/middleware.ts`, added full HTTP security headers including `Content-Security-Policy` in `next.config.js`, added outbound fetch timeouts (`AbortSignal.timeout(8000)`), sanitized `tel:` dial links, added `noopener,noreferrer` to external `window.open`, and fixed Markdown injection in Telegram alert payloads.
- **Bugs Fixed:** Fixed the offline sync HTTP method mismatch (`lib/offlineStorage.ts`), fixed the caregiver alert enum typo (`MEDICATION_MISSED` -> `MISSED_MEDICINE`), removed `filter: contrast(115%)` on `<html>` that breaks `position: fixed` elements in high-contrast mode, fixed nested `<main>` and nested `<button>` HTML issues, validated `[gameId]` route parameters, and fixed the broken `next lint` script in `package.json`.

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

3. **Mass Assignment, Malformed JSON & Unvalidated User Input (`app/api/*`, `lib/db.ts`) — FIXED**
   - **Finding:** `PUT /api/profile` passed raw `req.json()` directly into `upsertUserAsync(body)`. `upsertUserAsync` also ran `prisma.user.findFirst({ where: userData.email ? { email: userData.email } : undefined })`, which matched an arbitrary first user when `email` was omitted. `POST /api/game-result`, `POST/PATCH /api/reminders`, and `POST /api/alerts` lacked type/range/enum validation, returned 500 on malformed JSON, and `POST /api/alerts` leaked `details: String(error)` on 500 errors.
   - **Fix:** Added `parseJsonObject(req)` (returning HTTP `400` on invalid JSON/non-object bodies), strict field allowlists, enum checks (`VALID_GAME_IDS`, `ALLOWED_CATEGORIES`, `ALLOWED_PRIORITIES`, `ALLOWED_ALERT_TYPES`, `ALLOWED_SEVERITIES`), numeric clamping (`clampNumber`), phone/text sanitization (`sanitizePhone`, `sanitizeText`), and generic 500 error responses.

4. **Hardcoded Supabase Project URL & Publishable Key Fallbacks — FIXED**
   - **Finding:** `lib/client.ts` and `lib/server.ts` fell back to a hardcoded Supabase project URL and publishable key when environment variables were absent.
   - **Fix:** Removed hardcoded fallbacks; `lib/client.ts` now throws an explicit configuration error if `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are unset, and `lib/server.ts` returns `null` cleanly when unconfigured.

5. **Missing HTTP Security Headers & Content-Security-Policy (`next.config.js`) — FIXED**
   - **Finding:** `next.config.js` did not configure defensive HTTP headers or CSP and left `X-Powered-By` enabled.
   - **Fix:** Added `poweredByHeader: false` and `headers()` in `next.config.js` setting `Content-Security-Policy` (restricting `default-src`, `script-src`, `style-src`, `font-src`, `img-src`, `connect-src`, `frame-src`, `worker-src`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and `upgrade-insecure-requests` in production), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: on`, `X-Permitted-Cross-Domain-Policies: none`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`, and `Strict-Transport-Security` in production.

6. **Crash-Prone Env Assertions & Wrong Redirect in `lib/middleware.ts` — FIXED**
   - **Finding:** `lib/middleware.ts` used non-null assertions (`process.env.NEXT_PUBLIC_SUPABASE_URL!`, `process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!`), called `getClaims()`, and redirected to non-existent `/auth/login`.
   - **Fix:** Added safe env-var guards returning `supabaseResponse` when unconfigured, switched to `supabase.auth.getUser()`, aligned public routes, and corrected the redirect target to `/login`.

### 3.2 Medium & Low Severity Vulnerabilities & Bugs

7. **Telegram Markdown Injection & Unbounded Outbound Timeout (`lib/alerts.ts`) — FIXED**
   - **Finding:** User-supplied `patientName`, `details`, and `caregiverPhone` were interpolated unescaped into Telegram `sendMessage` with `parse_mode: 'Markdown'`, and the outbound `fetch` had no timeout.
   - **Fix:** Escaped Markdown control characters (`_`, `*`, `` ` ``, `[`, `]`), added a safe fallback title, and added `signal: AbortSignal.timeout(8000)` to prevent slow/hanging external responses.

8. **Weak `Math.random()` ID Generation in API Routes — FIXED**
   - **Finding:** `app/api/alerts/route.ts`, `app/api/game-result/route.ts`, and `app/api/reminders/route.ts` used `Math.random().toString(36)` for record IDs.
   - **Fix:** Replaced `Math.random()` suffixes with cryptographically strong `randomUUID().slice(0, 8)` from `node:crypto`.

9. **Reverse Tabnabbing on External Share Window (`app/blog/page.tsx`) — FIXED**
   - **Finding:** `handleWhatsAppShare` called `window.open(..., "_blank")` without `noopener,noreferrer`.
   - **Fix:** Added `"noopener,noreferrer"` as the third argument to `window.open`.

10. **Unsanitized `tel:` URI & Unvalidated `[gameId]` Parameter — FIXED**
    - **Finding:** `app/emergency/page.tsx` interpolated `number` directly into `window.location.href = \`tel:${number}\``, and `app/games/[gameId]/page.tsx` passed arbitrary `params.gameId` strings into progress storage keys.
    - **Fix:** Stripped non-dial characters (`number.replace(/[^+\d]/g, '') || '112'`) in `app/emergency/page.tsx`, and validated `params.gameId` against `GAME_METADATA` in `app/games/[gameId]/page.tsx`.

11. **Caregiver Alert Enum Mismatch & Error Handling (`app/caregiver/page.tsx`) — FIXED**
    - **Finding:** `app/caregiver/page.tsx` dispatched `alertType: 'MEDICATION_MISSED'`, while `lib/alerts.ts` expected `'MISSED_MEDICINE'`. It also displayed a success banner on non-OK responses and used static `trendData`.
    - **Fix:** Changed `'MEDICATION_MISSED'` to `'MISSED_MEDICINE'`, handled non-OK responses cleanly in the UI, and derived `trendData` from `recent7` sessions when present.

12. **Offline Sync HTTP Method Bug (`lib/offlineStorage.ts`) — FIXED**
    - **Finding:** `syncOfflineDataWithServer()` sent `method: 'POST'` for every queued item, breaking `REMINDER_STATUS` (`PATCH`) and `PROFILE_UPDATE` (`PUT`) syncs.
    - **Fix:** Added `method` support to `SyncQueueItem` and mapped `REMINDER_STATUS` -> `PATCH` and `PROFILE_UPDATE` -> `PUT`.

13. **Insecure Client Cookie Flag (`lib/auth.tsx`) — FIXED**
    - **Finding:** `document.cookie` wrote `smitri_auth=true` without the `Secure` attribute on HTTPS origins.
    - **Fix:** Added `setAuthSessionCookie()` appending `; Secure` when `window.location.protocol === "https:"`.

14. **Broken `npm run lint` Script (`package.json`) — PARTIALLY FIXED**
    - **Finding:** `package.json` had `"lint": "next lint"`, which fails in Next.js 16 (`Invalid project directory provided, no such directory: .../lint`), and `eslint` / `eslint-config-next` are not installed in `devDependencies`.
    - **Fix:** Updated `"lint"` in `package.json` to `"eslint ."`. **Remaining action:** Install `eslint` and `eslint-config-next` in `devDependencies` if you want `npm run lint` to run locally.

---

## 4. Remaining Operational Notes (Non-Vulnerability Advisories)

1. **Client-Side Demo Login vs. Authenticated APIs:** Because API routes require real Clerk or Supabase authentication by default (`401` otherwise), using the 1-click Demo Login on `/login` in local/preview environments requires setting `ENABLE_DEMO_FALLBACK=true` in `.env.local` if you want demo mode to persist to `/api/*`. Client pages gracefully fall back when API calls return `401`.
2. **Tracked Local Store (`data/smriti_store.json`) & React Version:** `data/smriti_store.json` is tracked in git (runtime local-fallback writes mutate this tracked file), and Next.js 16 logs a deprecation notice for React 18 ahead of Next.js 17.
3. **Custom Clerk Frontend Domain & CSP:** The `Content-Security-Policy` in `next.config.js` allows `https://*.clerk.accounts.dev` and `https://*.clerk.com` (plus `'self'` for `/__clerk`). If you configure a custom Clerk domain (e.g. `clerk.yourdomain.com`), add that domain to `script-src`, `connect-src`, and `frame-src`.
4. **Dual `.env` and `.env.local` Files:** Both `.env` and `.env.local` exist locally (both properly gitignored). Keep environment variables consolidated in `.env.local` for local dev and platform secrets for production.

---

## 5. Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| **TypeScript** | `npx tsc --noEmit` | **Passed** (Exit code `0`) |
| **Dependency Vulnerabilities** | `npm audit` | **Passed** (`found 0 vulnerabilities`) |
| **i18n Key Parity** | `npm run check-i18n` | **Passed** (`232 / 232` keys across EN, AS, BN, HI) |
| **Production Build** | `npm run build` | **Passed** (Next.js `16.5.1` Turbopack compiled and generated 23/23 routes) |
| **ESLint** | `npm run lint` / `npx eslint .` | **Not installed** (`eslint` package not present in `devDependencies`) |
