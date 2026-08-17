# Dashboard workflows

Operator console for Jiffit. Brand: indigo `#4f46e5` (see backend `docs/DECISIONS.md` ADR-008).

## Login

Username/password → optional selfie/geolocation attendance → JWT in local storage → `/`. Forced password reset when `mustResetPassword`.

## Daily ops

1. Home KPIs
2. Bookings by status; open drawer; assign hero or use dispatch control plane
3. Live hero map; force offline if needed
4. Cash collection settle
5. Capacity weekly grid
6. Hero verification queue
7. Support chat

## Master data

Geography (states/cities/hubs), catalog (categories/groups/services/variants/hub availability), employees/roles, settings CMS (customer home, hero legal, coins, booking buffers).

## HR

Leaves, attendance, payroll, incentives, penalties, holidays, announcements.

Permissions are route+tab keys. SUPER_ADMIN configures `/rules`.
