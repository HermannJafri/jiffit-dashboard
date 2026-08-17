# Dashboard workflows

Operator console for Jiffit. Brand: indigo `#4f46e5`.

The dashboard talks to the new backend through Next rewrites: `/api/:path*` → `JIFFIT_API_ORIGIN` (default `http://localhost:5000`).

## Login

Username/password → JWT in local storage → `/`. Default seed user is `admin` / `ChangeMeNow!123` (`mustResetPassword`).

## Operational screens (wired)

- Overview KPIs
- Bookings list/search/filter, create (catalog-priced), detail, assign eligible heroes, queue dispatch, cancel
- Heroes verification / reject / blacklist
- Customers
- Catalog categories/services/variants
- Geography states/cities/hubs
- Capacity groups + weekly hero-count grid (drives slot pool)
- Cash collection settle
- Settings CRUD

Still later: live hero map, support chat, HR/payroll, role-permission matrix, selfie attendance on login.

## Env

`JIFFIT_API_ORIGIN=http://localhost:5000`
