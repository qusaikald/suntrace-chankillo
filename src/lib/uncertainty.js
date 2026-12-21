/**
 * SunTrace observer-uncertainty engine — ArcGIS Maps SDK for JavaScript 5.2+.
 *
 * The Western Observing Point is INFERRED (digitized from a plan georeferenced with 3 ridge
 * control points), so its true position could be off by tens of metres. The sun azimuth is
 * effectively fixed (a 20 m move changes it by far less than 0.001°), so an observer error of
 * ±r metres slides the sun line sideways by up to r metres. The set of all possible sun lines is
 * therefore a CORRIDOR of half-width r around the computed line. A tower can line up with the
 * sun for some observer position within r only if its footprint touches that corridor.
 *
 * SDK operators used: geodesicBufferOperator (corridor), intersectsOperator (footprint test).
 * The horizon altitude is held fixed (it is not re-solved for every possible observer position).
 *
 * Evidence: the ±r value is an ASSUMPTION set by the user. "Inside" means alignment cannot be
 * ruled out at that observer error. It is NOT evidence that the towers were aligned.
 */
import Polyline from "@arcgis/core/geometry/Polyline.js";
import {
  geodesicBufferIsLoaded,
  geodesicBufferLoad,
  geodesicBufferExecute,
} from "@arcgis/core/geometry/operators/geodesicBufferOperator.js";
import { intersectsExecute } from "@arcgis/core/geometry/operators/intersectsOperator.js";
import { sightlineEnd, SIGHTLINE_LENGTH_M } from "./analysis.js";

export const DEFAULT_OBSERVER_UNCERTAINTY_M = 20;
export const MAX_OBSERVER_UNCERTAINTY_M = 200;

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Load the SDK geodesic-buffer engine once (it is lazy-loaded). Call before computeUncertainty(). */
export async function ensureUncertaintyEngine() {
  if (!geodesicBufferIsLoaded()) await geodesicBufferLoad();
}

/** Sideways distance (m) between a target at distance d and a line through the observer that is diffDeg off its bearing. */
export function lateralOffsetM(distanceM, diffDeg) {
  return distanceM * Math.abs(Math.sin(diffDeg * RAD));
}

/** Angle (deg) that a ±r m observer error subtends at distance d. */
export function angularHalfWidthDeg(uncertaintyM, distanceM) {
  if (!(distanceM > 0)) return 0;
  return Math.asin(Math.min(1, uncertaintyM / distanceM)) * DEG;
}

/**
 * @param {object} p
 * @param {__esri.Point} p.observerPoint WGS84
 * @param {number} p.sunAzimuthDeg
 * @param {number} p.uncertaintyM ±metres (ASSUMPTION)
 * @param {Array} p.perTower comparison.perTower (needs id, objectId, geometry, distanceM, diffDeg)
 */
export function computeUncertainty({ observerPoint, sunAzimuthDeg, uncertaintyM, perTower }) {
  const r = Math.min(MAX_OBSERVER_UNCERTAINTY_M, Math.max(0, Number(uncertaintyM) || 0));
  const maxDist = Math.max(...perTower.map((t) => t.distanceM));
  const lengthM = Math.max(SIGHTLINE_LENGTH_M, Math.ceil(maxDist * 1.15));

  const lat = observerPoint.latitude ?? observerPoint.y;
  const lon = observerPoint.longitude ?? observerPoint.x;
  const end = sightlineEnd(observerPoint, sunAzimuthDeg, lengthM);
  const line = new Polyline({ paths: [[[lon, lat], [end.lon, end.lat]]], spatialReference: { wkid: 4326 } });
  const corridor = r > 0 ? geodesicBufferExecute(line, r, { unit: "meters" }) : null;

  let fallbackUsed = false;
  const towers = perTower.map((t) => {
    const requiredShiftM = lateralOffsetM(t.distanceM, t.diffDeg);
    let inside = false;
    if (corridor) {
      try {
        inside = t.geometry ? intersectsExecute(corridor, t.geometry) : requiredShiftM <= r;
      } catch (err) {
        fallbackUsed = true;
        inside = requiredShiftM <= r; // centroid-based fallback
      }
    }
    return {
      id: t.id,
      objectId: t.objectId,
      distanceM: t.distanceM,
      diffDeg: t.diffDeg,
      requiredShiftM,
      angularHalfWidthDeg: angularHalfWidthDeg(r, t.distanceM),
      inside,
    };
  });

  const insideTowers = towers.filter((t) => t.inside);
  const closest = towers.reduce((best, t) => (t.requiredShiftM < best.requiredShiftM ? t : best));
  return { uncertaintyM: r, lengthM, corridor, towers, inside: insideTowers, closest, fallbackUsed };
}