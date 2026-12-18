import type { NextConfig } from "next";

const apiOrigin = (
  process.env.JIFFIT_API_ORIGIN ??
  "https://jiffit-backend-v2-igply.ondigitalocean.app"
).replace(/\/$/, "");

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy.
 *
 * SECURITY (CWE-1021 / CWE-693): the dashboard previously shipped no security
 * headers at all. Because the access AND refresh tokens are held in
 * `localStorage` (see stores/auth-store.ts), any successful XSS is a full,
 * persistent account takeover — a CSP is the main compensating control until
 * those tokens move into httpOnly cookies.
 *
 * `'unsafe-inline'` for styles is required by Tailwind/Next's injected styles.
 * `'unsafe-eval'` is permitted in development only, for React Fast Refresh.
 *
 * script-src also needs 'unsafe-inline': Next streams its hydration payload as
 * inline `self.__next_f.push(...)` scripts, and without a nonce the browser
 * blocks them — React never hydrates and every page renders as an empty shell.
 * Verified the hard way: a strict `script-src 'self'` took the live dashboard
 * down until this was added.
 *
 * This does weaken the header's XSS protection, which matters because both
 * tokens sit in localStorage. Closing it properly means emitting a per-request
 * nonce from middleware and threading it through Next's script tags; the
 * remaining directives (object-src, base-uri, form-action, frame-ancestors,
 * connect-src) still hold in the meantime.
 */
/**
 * The Booking Map and Live Map tabs load the Maps JS API through
 * @react-google-maps/api's useJsApiLoader, which injects a script tag from
 * maps.googleapis.com and then pulls further chunks and tiles from Google's
 * static hosts. Those origins have to be allowed explicitly — a bare
 * `script-src 'self'` blocks the loader outright and both map tabs render
 * empty.
 */
const GOOGLE_MAPS_SCRIPT_ORIGINS = "https://maps.googleapis.com https://maps.gstatic.com";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE_MAPS_SCRIPT_ORIGINS}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  // Remote images: object storage / CDN assets and Google Maps tiles.
  "img-src 'self' data: blob: https:",
  // Sounds and video from the same object storage the images come from — the
  // new-booking doorbell, and the proof clips on a booking. Without this they
  // fall to default-src 'self' and the browser refuses them, reporting it the
  // same way it reports an autoplay block: play() rejects, nothing plays, and
  // the file looks broken when it is fine.
  "media-src 'self' data: blob: https:",
  // Same-origin API (via the rewrite below) plus the websocket for live
  // updates. `data:`/`blob:` are needed because the attendance selfie is
  // captured as a data URL and fetched back to build the upload blob — without
  // them that fetch is blocked and sign-in can never complete.
  `connect-src 'self' ${apiOrigin} ${GOOGLE_MAPS_SCRIPT_ORIGINS} wss: https: data: blob:`,
  // Maps renders tiles through blob-backed workers.
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "frame-src 'self' https://maps.google.com https://www.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Defence in depth against clickjacking for browsers predating CSP support.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    // camera must stay self-enabled: dashboard sign-in runs attendance
    // check-in, which captures a selfie via getUserMedia. `camera=()` denies
    // it even to this origin, so staff cannot complete login at all.
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), payment=(), usb=(), geolocation=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  // Do not advertise the framework version to attackers fingerprinting the app.
  poweredByHeader: false,
  reactStrictMode: true,

  experimental: {
    // Every /api call goes through the rewrite below, and Next keeps a copy of
    // each request body for it — only up to this size (10MB by default). Past
    // it the copy simply stops: the API is sent the first 10MB of a 20MB
    // video with the full length announced, waits for the rest, and the
    // connection dies, which the rewrite reports as a plain-text 500
    // "Internal Server Error". Just above the largest upload the API takes
    // (Social posts and Training, 150MB).
    proxyClientMaxBodySize: "160mb",
    // A body that size is taken in whole before it is passed on, and a
    // proxied request is otherwise cut off after 30 seconds.
    proxyTimeout: 5 * 60 * 1000,
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
