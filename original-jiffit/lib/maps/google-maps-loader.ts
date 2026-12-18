import type { Libraries } from "@react-google-maps/api";

/**
 * One loader config for every map on the dashboard.
 *
 * `useJsApiLoader` loads the Google Maps script once per page and remembers
 * the options it was first called with. Call it somewhere else with a
 * different set — a different `libraries` array, say — and that second map
 * throws "Loader must not be called again with different options" and never
 * renders. Five components load maps here (bookings, live hero
 * map, location picker, hub map, hub location map), so the options have to
 * come from one place rather than being repeated at each call site.
 *
 * `libraries` MUST be a module-level constant. A fresh array literal on every
 * render counts as a new value and makes the loader reload the script.
 */
export const GOOGLE_MAPS_LIBRARIES: Libraries = [];

/**
 * No optional libraries today. `visualization` was tried for the Booking Map
 * heat view and dropped: Google REMOVED `visualization.HeatmapLayer` in Maps
 * JavaScript API 3.65 — constructing one now throws "no longer available" and
 * takes the whole page down. The heat view draws itself instead, see
 * `components/maps/heat-canvas.tsx`.
 */
export const GOOGLE_MAPS_LOADER = {
  // A stable id keeps React Strict Mode's double-mount from injecting the
  // script twice in development.
  id: "jiffit-google-maps",
  googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "",
  libraries: GOOGLE_MAPS_LIBRARIES,
} as const;
