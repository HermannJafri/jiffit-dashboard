# Live Map Display Polish Fix Report

Date: 2026-07-19
Branch: `feature/project-brain-remediation`

## Outcome

The Dashboard Live Map now presents an operator-readable Hero identity, reference, operational details, location freshness, and mock-location warning without weakening the existing backend-authorized location pipeline. Full identity and the internal database ID are shown only when the dashboard principal has Hero detail permission. Exact coordinates remain controlled independently by exact-location permission.

## Root cause

Two separate defects caused the masked and mostly blank display:

1. The backend Live Map service always mapped the Hero name through its masking helper. It did not include a permission result that allowed Super Admin or another identity-authorized dashboard principal to receive the full display name.
2. The marker `InfoWindow` used a minimal unstyled content block. It omitted most list context and inherited presentation that did not provide reliable contrast in the popup. The mock warning was therefore the only useful content visible in the observed UI.

The public-style Hero reference was working as designed, but the UI did not label it or distinguish it from the internal ID.

## Backend changes

The backend was changed because the required identity decision could not safely be made by the browser.

- The controller resolves `/heroes#details` in addition to the existing `/heroes#live-map-exact-location` permission.
- Live Map list and exact-location responses now contain an explicit identity contract.
- Geography and Live Map access scoping are unchanged.
- Exact-location authorization and access auditing are unchanged.
- No schema or migration changed.

### Final identity DTO fields

- `heroId`: internal numeric ID
- `heroReference`: operator/public reference
- `displayName`: full name when identity access is allowed; otherwise the masked fallback
- `maskedName`: always-safe masked fallback
- `canViewIdentity`: authoritative identity-display decision
- `canViewExactLocation`: authoritative exact-location decision on list rows

## Permission behavior

- `/heroes#live-map` continues to control access to the Live Map routes and scoped list.
- `/heroes#details` controls full Hero identity and internal-ID display.
- `/heroes#live-map-exact-location` independently controls the exact-location request and coordinate rendering.
- A user without identity permission receives and sees the masked identity.
- A user without exact-location permission remains visible in the list, sees operational details and an `Exact location restricted` message, and does not trigger repeated exact-location requests.
- Super Admin receives the full identity and exact location through the existing permission system.

## Dashboard changes

- The list shows the full display name only when `canViewIdentity` is true.
- Authorized identity display labels both the reference and internal ID; restricted display shows only the reference.
- A selected-Hero card remains visible for allowed, restricted, stale, and unavailable states.
- The marker popup now uses an explicit light card with readable contrast and includes identity, reference, geography, duty, connectivity, location status, age, accuracy, mode, active booking, and the mock/synthetic warning when applicable.
- Coordinates are formatted and rendered only when `canViewExactLocation` is true and valid coordinates were returned by the authorized endpoint.
- An unavailable Hero is kept in the list and receives an unavailable detail state.
- Exact-location query retries remain disabled.
- The backend API remains the source of truth; no Firebase or Firestore source was introduced.

## Files changed

### `jiffit-backend`

- `src/modules/hero-location/hero-location.controller.ts`
- `src/modules/hero-location/hero-location.service.ts`
- `src/modules/hero-location/hero-location.integration.test.ts`

### `jiffit-dashboard-next`

- `features/heroes/components/live-map-tab.tsx`
- `features/heroes/services/heroes-service.ts`
- `features/heroes/live-map-state.js`
- `features/heroes/live-map-state.d.ts`
- `features/heroes/live-map-state.test.mjs`
- `live-map-display-polish-fix-report.md`

## Tests added or updated

- Full display name is selected only with identity permission.
- Masked identity remains the fallback without permission.
- Authorized reference labeling includes both the Hero reference and internal ID.
- Exact-coordinate text is hidden without exact-location permission.
- Unavailable and stale Heroes remain in the Live Map snapshot with explicit states.
- Marker details retain normal content alongside the mock/synthetic warning.
- Super Admin service contract returns full identity while the restricted contract returns only masked identity.
- Existing no-Firestore and broad-event privacy assertions remain active.

All fixtures use synthetic data. No production coordinates, phone numbers, customer identity/address data, tokens, API keys, or secrets were captured in this report or the new test assertions.

## Validation results

### Backend

- `npm run db:generate` — passed
- `npx prisma validate` — passed; schema valid
- `npm run build` — passed
- `npm test` — passed, 125 tests, 0 failures

The complete test suite was rerun alone after an earlier parallel validation attempt caused two build processes to contend for the same Windows `dist` copy destination. The standalone required command passed and the contention was unrelated to application code.

### Dashboard

- `npx tsc --noEmit` — passed
- `npm run build` — passed
- `npm run test:live-map` — passed, 12 tests, 0 failures
- Targeted ESLint on changed Live Map source/test files — passed with 0 errors and 0 warnings

## Screenshot and test notes

No production screenshot was captured because that could expose operator or location data. Readability and content were verified through the explicit popup/card structure, type checking, production build, and focused contract tests.

## Commit recommendation

The focused backend and dashboard changes are validated and recommended for commit using:

`fix(live-map): correct hero display contract`

No main-branch merge, force-push, or automatic merge request is required.
