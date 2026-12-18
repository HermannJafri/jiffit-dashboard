import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  broadLocationSignalContainsPii,
  exactCoordinateLabel,
  heroDisplayName,
  heroReferenceLabel,
  liveMapRowsFromSnapshot,
  locationAge,
  shouldRefreshSelectedHero,
  validCoordinate,
} from "./live-map-state.js";

test("identity display uses full name only with identity permission", () => {
  const hero = {
    heroId: 29,
    heroReference: "H-000029",
    displayName: "Authorized Hero",
    maskedName: "A*****",
    canViewIdentity: true,
  };
  assert.equal(heroDisplayName(hero), "Authorized Hero");
  assert.equal(heroReferenceLabel(hero), "Ref: H-000029 · ID: 29");
  assert.equal(heroDisplayName({ ...hero, canViewIdentity: false }), "A*****");
  assert.equal(heroReferenceLabel({ ...hero, canViewIdentity: false }), "Ref: H-000029");
});

test("exact coordinates are formatted only when exact-location permission allows them", () => {
  const location = { latitude: 25, longitude: 80 };
  assert.equal(exactCoordinateLabel({ canViewExactLocation: false }, location), null);
  assert.equal(exactCoordinateLabel({ canViewExactLocation: true }, location), "25.00000, 80.00000");
});

test("checked-in unavailable and stale Heroes remain visible with explicit state", () => {
  const rows = liveMapRowsFromSnapshot([
    { heroId: 1, locationStatus: "UNAVAILABLE" },
    { heroId: 2, locationStatus: "STALE" },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].locationStatus, "UNAVAILABLE");
  assert.equal(rows[1].locationStatus, "STALE");
});

test("fresh markers require finite in-range non-zero coordinates", () => {
  assert.equal(validCoordinate(25, 80), true);
  assert.equal(validCoordinate(Number.NaN, 80), false);
  assert.equal(validCoordinate(91, 80), false);
  assert.equal(validCoordinate(0, 0), false);
});

test("stale and unavailable ages have explicit UI text", () => {
  const now = Date.parse("2026-07-18T12:10:00.000Z");
  assert.equal(locationAge(null, now), "Location unavailable");
  assert.equal(locationAge("2026-07-18T12:00:00.000Z", now), "10m ago");
});

test("socket delta refreshes selected location only for the matching Hero", () => {
  assert.equal(shouldRefreshSelectedHero({ heroId: 7 }, 7), true);
  assert.equal(shouldRefreshSelectedHero({ heroId: 8 }, 7), false);
});

test("broad socket signal contract contains no exact coordinates or customer PII", () => {
  assert.equal(broadLocationSignalContainsPii({ heroId: 7, cityId: 2, locationStatus: "FRESH" }), false);
  assert.equal(broadLocationSignalContainsPii({ heroId: 7, latitude: 25 }), true);
  assert.equal(broadLocationSignalContainsPii({ heroId: 7, serviceAddress: "private" }), true);
});

test("Live Map source is backend API and no Firestore listener remains", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  const service = readFileSync("features/heroes/services/heroes-service.ts", "utf8");
  assert.doesNotMatch(component, /from ["']firebase|onSnapshot\s*\(|live_locations/i);
  assert.match(service, /\/dashboard\/heroes\/live-map/);
  assert.match(component, /dashboard:hero_location_updated/);
});

test("marker click selects the Hero without rendering duplicate popup details", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  assert.match(component, /find\(\(item\) => item\.heroId === selectedHeroId\)/);
  assert.match(component, /onClick=\{\(\) => selectHero\(hero\)\}/);
  assert.match(component, /<Marker[\s\S]*?onClick=\{\(\) => selectHero\(hero\)\}/);
  assert.doesNotMatch(component, /\bInfoWindow\b/);
  assert.equal(component.match(/<HeroDetails\b/g)?.length, 1);
});

test("online counters and status-colored markers use backend live status", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  const service = readFileSync("features/heroes/services/heroes-service.ts", "utf8");
  for (const label of ["Total Heroes", "Online", "On Duty", "Available", "Busy", "Location Stale", "Offline"]) {
    assert.match(component, new RegExp(label));
  }
  assert.match(service, /\/dashboard\/heroes\/live-status/);
  assert.match(component, /markerColor\(hero\.status\)/);
  assert.match(component, /validCoordinate\(hero\.latitude, hero\.longitude\)/);
});

test("service group filtering and customer route simulation render only backend ETA", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  const service = readFileSync("features/heroes/services/heroes-service.ts", "utf8");
  assert.match(component, /Service group/);
  assert.match(component, /Customer address simulation/);
  assert.match(component, /customerRoute/);
  assert.match(component, /Route ETA appears only when the backend route source succeeds/);
  for (const field of ["serviceGroupId", "customerLatitude", "customerLongitude"]) {
    assert.match(service, new RegExp(field));
  }
});

test("right-side selected Hero panel owns the full details and mock warning", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  assert.match(component, /title="Selected Hero"/);
  for (const label of ["Hub", "City / State", "Duty", "Connectivity", "Location", "Last update", "Accuracy", "Mode"]) {
    assert.match(component, new RegExp(label.replace("/", "\\/")));
  }
  assert.match(component, /Mock\/synthetic location flagged/);
  assert.match(component, /heroDisplayName\(hero\)/);
  assert.match(component, /heroReferenceLabel\(hero\)/);
  assert.match(component, /onClick=\{\(\) => setSelectedHeroId\(null\)\}/);
});

test("state city hub and operational filters are sent to the backend snapshot", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  const service = readFileSync("features/heroes/services/heroes-service.ts", "utf8");
  for (const filter of ["stateId", "cityId", "hubId", "connectivity", "bookingMode", "freshness", "search"]) {
    assert.match(component, new RegExp(filter));
    assert.match(service, new RegExp(filter));
  }
});

test("selection uses permission-gated exact API and never retries a denial", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  const service = readFileSync("features/heroes/services/heroes-service.ts", "utf8");
  assert.match(service, /live-map\/\$\{heroId\}\/location/);
  assert.match(component, /canViewExactLocation === true/);
  assert.match(component, /retry:\s*false/);
  assert.match(component, /Location unavailable|Exact location access is not available/);
});

test("reconnect rehydrates snapshot and source errors remain explicit", () => {
  const component = readFileSync("features/heroes/components/live-map-tab.tsx", "utf8");
  assert.match(component, /dashboard:hero_location_ready/);
  assert.match(component, /invalidateQueries/);
  assert.match(component, /connect_error/);
  assert.match(component, /Live updates disconnected/);
});
