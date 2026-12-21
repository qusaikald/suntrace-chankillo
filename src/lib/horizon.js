/**
 * SunTrace terrain-horizon engine — ArcGIS Maps SDK for JavaScript.
 *
 * Samples the SAME elevation service the 3D scene is draped on (ElevationLayer.queryElevation)
 * along an azimuth ray from the observer, finds the highest apparent angle above the
 * observer's eye level, and feeds it back into the solar engine as the horizon altitude.
 * Because the sunrise azimuth depends on the horizon altitude (and vice versa), the two
 * are solved together by fixed-point iteration.
 *
 * Evidence: modern elevation model → SIMULATED. Observer position is INFERRED (±tens of m).
 * The service is injected (anything with queryElevation), so the maths is testable without a browser.
 */
import Multipoint from "@arcgis/core/geometry/Multipoint.js";
import { sunEvent } from "./solar.js";
import { destination } from "./analysis.js";

const DEG = 180 / Math.PI;

export const EARTH_RADIUS_M = 6371008.8;
export const EYE_HEIGHT_M = 1.7;
export const HORIZON_MAX_DISTANCE_M = 25000;
export const HORIZON_STEP_M = 100;
export const DEM_RESOLUTION_M = 30;
const REFRACTION_K = 0.13; // standard terrestrial refraction coefficient (used only when refraction is on)
const MAX_ITERATIONS = 5;
const TOLERANCE_DEG = 0.005;

const cache = new WeakMap(); // service -> Map(key -> profile)

async function sampleElevations(service, multipoint) {
  try {
    return await service.queryElevation(multipoint, { demResolution: DEM_RESOLUTION_M });
  } catch (err) {
    console.warn("SunTrace: demResolution option rejected, retrying with defaults.", err);
    return service.queryElevation(multipoint);
  }
}

/**
 * Terrain horizon along ONE azimuth.
 * @param {{queryElevation:Function}} service SDK ElevationLayer (or compatible)
 * @param {{lat:number, lon:number}} observer
 * @param {number} azimuthDeg true-north azimuth
 * @param {{refraction?:boolean, maxDistanceM?:number, stepM?:number, eyeHeightM?:number}} [opts]
 */
export async function horizonProfile(service, observer, azimuthDeg, opts = {}) {
  const {
    refraction = false,
    maxDistanceM = HORIZON_MAX_DISTANCE_M,
    stepM = HORIZON_STEP_M,
    eyeHeightM = EYE_HEIGHT_M,
  } = opts;

  const key = [observer.lat.toFixed(6), observer.lon.toFixed(6), azimuthDeg.toFixed(2), refraction, maxDistanceM, stepM, eyeHeightM].join("|");
  let perService = cache.get(service);
  if (!perService) cache.set(service, (perService = new Map()));
  if (perService.has(key)) return perService.get(key);

  const n = Math.floor(maxDistanceM / stepM);
  const points = [[observer.lon, observer.lat]];
  for (let i = 1; i <= n; i++) {
    const p = destination(observer.lat, observer.lon, azimuthDeg, i * stepM);
    points.push([p.lon, p.lat]);
  }
  const result = await sampleElevations(service, new Multipoint({ points, spatialReference: { wkid: 4326 } }));
  const pts = result?.geometry?.points;
  const noData = result?.noDataValue;
  if (!pts || pts.length !== points.length) throw new Error("Elevation service returned no usable samples.");

  const valid = (z) => Number.isFinite(z) && z !== noData;
  const z0 = pts[0][2];
  if (!valid(z0)) throw new Error("No elevation value at the observer location.");

  const kFactor = refraction ? 1 - REFRACTION_K : 1;
  let best = { angleDeg: -90, distanceM: 0, elevationM: z0 };
  const profile = [];
  for (let i = 1; i < pts.length; i++) {
    const z = pts[i][2];
    if (!valid(z)) continue;
    const d = i * stepM;
    const drop = (d * d * kFactor) / (2 * EARTH_RADIUS_M); // Earth curvature (reduced by refraction when on)
    const angleDeg = Math.atan2(z - (z0 + eyeHeightM) - drop, d) * DEG;
    profile.push({ distanceM: d, angleDeg });
    if (angleDeg > best.angleDeg) best = { angleDeg, distanceM: d, elevationM: z };
  }
  if (!profile.length) throw new Error("All elevation samples were no-data.");

  const out = {
    azimuthDeg,
    horizonAltDeg: best.angleDeg,
    distanceM: best.distanceM,
    obstructionElevationM: best.elevationM,
    observerGroundM: z0,
    eyeHeightM,
    maxDistanceM,
    stepM,
    validSamples: profile.length,
    totalSamples: n,
    profile,
  };
  perService.set(key, out);
  return out;
}

const angDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;

/**
 * Solve sunrise/sunset azimuth and terrain horizon together.
 * @param {{queryElevation:Function}} service
 * @param {{lat:number, lon:number}} observer
 * @param {{date:string, event:"sunrise"|"sunset", refraction:boolean}} settings
 * @returns {Promise<object>} horizon info incl. horizonAltDeg, converged, iterations
 */
export async function solveTerrainHorizon(service, observer, settings) {
  const limb = settings.refraction ? "upper" : "center";
  let h = 0;
  let az = null;
  let info = null;
  let converged = false;
  let iterations = 0;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    iterations = i + 1;
    const ev = sunEvent(settings.date, observer.lat, observer.lon, {
      event: settings.event,
      horizonAltDeg: h,
      refraction: settings.refraction,
      limb,
    });
    if (!ev) throw new Error("The Sun does not cross the terrain horizon on this date.");
    if (az !== null && Math.abs(angDiff(ev.azimuthDeg, az)) < TOLERANCE_DEG) {
      converged = true;
      break;
    }
    az = ev.azimuthDeg;
    info = await horizonProfile(service, observer, az, { refraction: settings.refraction });
    const next = info.horizonAltDeg;
    if (Math.abs(next - h) < TOLERANCE_DEG) {
      h = next;
      converged = true;
      break;
    }
    h = next;
  }
  return { ...info, horizonAltDeg: h, converged, iterations };
}