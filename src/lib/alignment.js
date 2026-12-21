/**
 * SunTrace alignment engine — ArcGIS Maps SDK for JavaScript 5.2+.
 *
 * Uses SDK client-side geometry operators:
 *  - centroidOperator       → tower footprint centre
 *  - geodeticUtilsOperator  → geodesic distance + azimuth on the ellipsoid
 * Azimuths: degrees clockwise from TRUE NORTH. Distances: metres.
 *
 * Evidence: observer and towers are INFERRED; all results are PRELIMINARY.
 */
import { centroidExecute } from "@arcgis/core/geometry/operators/centroidOperator.js";
import {
  geodeticUtilsIsLoaded,
  geodeticUtilsLoad,
  geodeticUtilsCalculateDistanceAndAzimuth,
} from "@arcgis/core/geometry/operators/geodeticUtilsOperator.js";

/** Load the SDK geodetic engine once (it is lazy-loaded). Call before any bearing math. */
export async function ensureAlignmentEngine() {
  if (!geodeticUtilsIsLoaded()) await geodeticUtilsLoad();
}

/** Normalise an angle difference to (-180, 180]. */
export function angleDiff(aDeg, bDeg) {
  let d = (((aDeg - bDeg) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

/**
 * Geodesic azimuth (true north) and distance between two SDK Points.
 * @param {__esri.Point} from
 * @param {__esri.Point} to
 */
export function geodesicBearing(from, to) {
  const { distance, azimuth12 } = geodeticUtilsCalculateDistanceAndAzimuth(from, to, {
    curveType: "geodesic",
    unit: "meters",
  });
  return { distanceM: distance, azimuthDeg: ((azimuth12 % 360) + 360) % 360 };
}

/** Read a tower id from attributes without inventing one. */
function towerId(attrs, index) {
  return attrs.Tower_ID ?? attrs.TOWER_ID ?? attrs.tower_id ?? attrs.Name ?? `#${index + 1}`;
}

/**
 * Azimuth/distance from the observer to every tower centroid, sorted by azimuth.
 * @param {__esri.Point} observer  WGS84 point
 * @param {__esri.Graphic[]} towerFeatures  polygons in WGS84 (from layer.queryFeatures)
 */
export function towerBearings(observer, towerFeatures) {
  return towerFeatures
    .filter((f) => f.geometry)
    .map((f, i) => {
      const centroid = centroidExecute(f.geometry);
      const { azimuthDeg, distanceM } = geodesicBearing(observer, centroid);
      return { id: towerId(f.attributes || {}, i), centroid, azimuthDeg, distanceM, attributes: f.attributes || {} };
    })
    .sort((p, q) => p.azimuthDeg - q.azimuthDeg);
}

/**
 * Compare a sun azimuth with tower bearings.
 * diffDeg = tower − sun (positive: tower lies clockwise of the sun line).
 */
export function compareSunToTowers(sunAzimuthDeg, bearings) {
  const perTower = bearings.map((t) => ({ ...t, diffDeg: angleDiff(t.azimuthDeg, sunAzimuthDeg) }));
  const nearest = perTower.reduce((best, t) => (Math.abs(t.diffDeg) < Math.abs(best.diffDeg) ? t : best));
  const first = perTower[0];
  const last = perTower[perTower.length - 1];

  let position;
  if (angleDiff(sunAzimuthDeg, first.azimuthDeg) < 0) {
    position = { type: "outside", side: "before-first", endTower: first.id, offsetDeg: angleDiff(first.azimuthDeg, sunAzimuthDeg) };
  } else if (angleDiff(sunAzimuthDeg, last.azimuthDeg) > 0) {
    position = { type: "outside", side: "after-last", endTower: last.id, offsetDeg: angleDiff(sunAzimuthDeg, last.azimuthDeg) };
  } else {
    let i = 0;
    while (i < perTower.length - 1 && perTower[i + 1].azimuthDeg < sunAzimuthDeg) i++;
    const a = perTower[i];
    const b = perTower[Math.min(i + 1, perTower.length - 1)];
    position = {
      type: "gap",
      between: [a.id, b.id],
      fromLeftDeg: angleDiff(sunAzimuthDeg, a.azimuthDeg),
      toRightDeg: angleDiff(b.azimuthDeg, sunAzimuthDeg),
    };
  }
  return { sunAzimuthDeg, perTower, nearest, position, evidence: "SIMULATED / PRELIMINARY" };
}

/** Human-readable one-liner for a comparison result. */
export function describePosition(cmp) {
  const p = cmp.position;
  if (p.type === "gap") {
    return `between ${p.between[0]} and ${p.between[1]} (${p.fromLeftDeg.toFixed(2)}° past ${p.between[0]}, ${p.toRightDeg.toFixed(2)}° short of ${p.between[1]})`;
  }
  return p.side === "before-first"
    ? `outside span, ${p.offsetDeg.toFixed(2)}° north of ${p.endTower}`
    : `outside span, ${p.offsetDeg.toFixed(2)}° beyond ${p.endTower}`;
}