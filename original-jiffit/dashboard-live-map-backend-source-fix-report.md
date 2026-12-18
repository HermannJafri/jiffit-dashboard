# Dashboard Live Map Backend Source Fix Report

Date: 2026-07-18
Scope: Phase A Dashboard Live Map
Decision: **READY WITH CONDITIONS**

## Outcome

The Live Map now uses authenticated backend REST snapshots plus scoped socket invalidation. The unauthenticated Firestore listener and Firebase browser client were removed. An open-attendance Hero remains in the list even with stale or missing location, eliminating the false `0 heroes tracked live` result caused by a hidden Firestore 403.

The initial snapshot is paginated and refreshes every 60 seconds. Safe socket signals invalidate the snapshot, and `dashboard:hero_location_ready` rehydrates after reconnect. Source/connection/API errors are visible rather than converted to an empty map.

## UI and authorization behavior

- Counts show checked-in, fresh, stale, and unavailable Heroes.
- Filters cover state, city, hub, duty availability, connectivity, active/no-active booking, freshness, and search.
- List rows show masked identity/reference, geography, attendance time, duty/connectivity, location age/status, and safe booking reference.
- Only valid finite, in-range, non-zero authorized coordinates create a marker.
- Selecting a row calls the exact-location API only when `canViewExactLocation` is true; the request is not automatically retried after denial.
- Missing/stale/forbidden location has an explicit card/error state instead of removing the Hero.
- Mock/synthetic state is shown only when the backend grants exact-location access.
- Broad socket deltas are used only to refresh REST state and contain no coordinates or customer PII.
- Refresh time, manual refresh, pagination, and socket connection state are visible.

No customer phone/name/address is shown in the broad Live Map list or socket contract. Route/destination overlays are not synthesized because the Phase A backend does not provide an authorized route payload.

## Phase A dashboard files

- `features/heroes/components/live-map-tab.tsx`
- `features/heroes/services/heroes-service.ts`
- `features/heroes/live-map-state.js`
- `features/heroes/live-map-state.d.ts`
- `features/heroes/live-map-state.test.mjs`
- `services/firebase/client.ts` (deleted)
- `package.json`
- `package-lock.json`

Other dirty booking/control-plane files belong to earlier ETA work and were preserved. Nothing was staged, committed, reset, or pushed.

## Automated validation

- `npx tsc --noEmit`: passed.
- `npm run build`: passed; Next.js production compilation, TypeScript, page-data collection, and all 32 static/dynamic route generations completed.
- `npm run test:live-map`: passed, 9/9 tests. Coverage includes unavailable rows, valid markers, stale/unavailable text, selected-Hero deltas, PII-free signals, removal of Firestore, state/city/hub and operational filters, permission-gated selection without retry, reconnect rehydration, and explicit source errors.
- Targeted ESLint on all changed Live Map implementation files: passed with zero errors/warnings.
- Repository-wide `npm run lint`: still fails with 17 errors and 24 warnings in pre-existing untouched components (layout, auth, catalog, HRA, payroll, settings, support, and other legacy files). No reported error or warning is in a changed Live Map file.

Node reports a harmless module-type performance warning while executing the small ESM helper test; all tests pass. Adding package-wide `type: module` was intentionally avoided because it could affect unrelated Next.js tooling.

## Manual staging plan

1. Use a Super Admin, a city/hub-scoped operator with exact permission, the same scope without exact permission, and an out-of-scope operator.
2. Confirm open-attendance Heroes appear before any location exists and counts match backend results.
3. Exercise all filters and pagination against multiple synthetic Heroes/geographies.
4. Select fresh, stale, unavailable, forbidden, and mocked samples; verify marker/card behavior and permission-dependent mock flag.
5. Disconnect and reconnect dashboard socket/network; confirm visible connection state and REST rehydration.
6. Trigger safe location/stale/duty/booking signals and confirm only in-scope dashboards update.
7. Inspect browser network and socket frames to prove broad payloads omit coordinates and customer/Hero PII.
8. Confirm exact-view audit rows are produced by the backend for allowed and denied selection.
9. Confirm the browser no longer requests Firestore `live_locations` and no hidden 403 is converted to an empty list.

## Deployment and rollback

Deploy after the backend migrations and location APIs/permissions are live and after the Hero producer is available to the staging cohort. Verify `/heroes#live-map` and `/heroes#live-map-exact-location` assignments before enabling operators.

Rollback by reverting the dashboard bundle to the prior version while leaving backend additive schema/API intact. This may temporarily restore the old broken Firestore view, so prefer disabling the tab or reverting only after confirming operational communication. Do not open Firestore rules as a rollback.

## Remaining work and conditions

- Resolve repository-wide lint debt separately; it is outside Phase A and not introduced by Live Map changes.
- Phase B may add explicitly authorized route/destination/ETA overlays when the backend provides privacy-safe data.
- Phase D may add audited rate-limited refresh controls and richer operations telemetry.
- Advanced history/deviation and retention cleanup remain later phases.

No commit, push, merge, deployment, or staging/production mutation was performed.
