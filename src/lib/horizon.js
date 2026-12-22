/**
 * SunTrace terrain-horizon engine — ArcGIS Maps SDK for JavaScript.
 *
 * Samples the SAME elevation service the 3D scene is draped on (ElevationLayer.queryElevation)
 * along an azimuth ray from the observer, finds the highest apparent angle above the
 * observer's eye level, and feeds it back into the solar engine as the horizon altitude.
 * Because the sunrise azimuth depends on the horizon altitude (and vice versa), the two
 * are solved together by fixed-point iteration.
 *
 * Horizon mode (Milestone 07 decision C, both side by side):
 * - MAIN result = all-distance terrain horizon (drives the azimuth, towers and corridor)
 * - SECONDARY   = far horizon only (samples closer than IGNORE_NEAR_M ignored), returned as `farOnly`
 *   for comparison. The raw profile is cached per azimuth, so the second solve adds few queries.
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
export const IGNORE_NEAR_M = 500;
const REFRACTION_K = 0.13; // standard terrestrial refraction coefficient (used only when refraction is on)
const MAX_ITERATIONS = 5;
const TOLERANCE_DEG = 0.005;

const cache = new WeakMap(); // service -> Map(key -> RAW profile; the ignore-near filter is applied after the cache)

async function sampleElevations(service, multipoint) {
  try {
    const result = await service.queryElevation(multipoint, { demResolution: DEM_RESOLUTION_M });
    return { result, demOptionAccepted: true };
  } catch (err) {
    console.warn("SunTrace: demResolution option rejected, retrying with defaults.", err);
    const result = await service.queryElevation(multipoint);
    return { result, demOptionAccepted: false };
  }
}

/** What the SDK actually exposes about the elevation service. Anything not exposed stays null (UNCERTAIN). */
function describeService(service, result, demOptionAccepted) {
  const lods = service?.tileInfo?.lods;
  const finest = lods && lods.length ? lods[lods.length - 1] : null;
  return {
    requestedDemResolutionM: DEM_RESOLUTION_M,
    demOptionAccepted,
    resultKeys: result ? Object.keys(result) : [],
    returnedResolutionM: result?.demResolution ?? result?.resolution ?? null, // not part of the documented result; usually null
    tileInfoFinestLodResolution: finest?.resolution ?? null, // service tile pyramid, NOT the DEM's native resolution
    tileInfoWkid: service?.tileInfo?.spatialReference?.wkid ?? null,
  };
}

/** Fetch (or reuse) the RAW profile along one azimuth: every sample keeps distance, ground elevation and angle. */
async function fetchRawProfile(service, observer, azimuthDeg, opts = {}) {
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

  const { result, demOptionAccepted } = await sampleElevations(
    service,
    new Multipoint({ points, spatialReference: { wkid: 4326 } })
  );
  const pts = result?.geometry?.points;
  const noData = result?.noDataValue;
  if (!pts || pts.length !== points.length) throw new Error("Elevation service returned no usable samples.");

  const valid = (z) => Number.isFinite(z) && z !== noData;
  const z0 = pts[0][2];
  if (!valid(z0)) throw new Error("No elevation value at the observer location.");

  const kFactor = refraction ? 1 - REFRACTION_K : 1;
  const profile = [];
  for (let i = 1; i < pts.length; i++) {
    const z = pts[i][2];
    if (!valid(z)) continue;
    const d = i * stepM;
    const drop = (d * d * kFactor) / (2 * EARTH_RADIUS_M); // Earth curvature (reduced by refraction when on)
    const angleDeg = Math.atan2(z - (z0 + eyeHeightM) - drop, d) * DEG;
    profile.push({ distanceM: d, elevationM: z, angleDeg });
  }
  if (!profile.length) throw new Error("All elevation samples were no-data.");

  const raw = {
    azimuthDeg,
    observerGroundM: z0,
    eyeHeightM,
    maxDistanceM,
    stepM,
    validSamples: profile.length,
    totalSamples: n,
    profile,
    serviceInfo: describeService(service, result, demOptionAccepted),
  };
  perService.set(key, raw);
  return raw;
}

/** Highest angle in the profile at distance >= minDistanceM. */
function pickHorizon(raw, minDistanceM = 0) {
  let best = null;
  for (const s of raw.profile) {
    if (s.distanceM < minDistanceM) continue;
    if (!best || s.angleDeg > best.angleDeg) best = s;
  }
  if (!best) throw new Error(`No valid elevation samples at or beyond ${minDistanceM} m.`);
  return {
    ...raw,
    minDistanceM,
    horizonAltDeg: best.angleDeg,
    distanceM: best.distanceM,
    obstructionElevationM: best.elevationM,
  };
}

/**
 * Terrain horizon along ONE azimuth.
 * @param {{queryElevation:Function}} service SDK ElevationLayer (or compatible)
 * @param {{lat:number, lon:number}} observer
 * @param {number} azimuthDeg true-north azimuth
 * @param {{refraction?:boolean, maxDistanceM?:number, stepM?:number, eyeHeightM?:number, minDistanceM?:number}} [opts]
 */
export async function horizonProfile(service, observer, azimuthDeg, opts = {}) {
  const { minDistanceM = 0, ...rest } = opts;
  return pickHorizon(await fetchRawProfile(service, observer, azimuthDeg, rest), minDistanceM);
}

const angDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;

async function solve(service, observer, settings, minDistanceM) {
  const limb = settings.refraction ? "upper" : "center";
  let h = 0;
  let az = null;
  let sunAz = null;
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
    sunAz = ev.azimuthDeg;
    if (az !== null && Math.abs(angDiff(ev.azimuthDeg, az)) < TOLERANCE_DEG) {
      converged = true;
      break;
    }
    az = ev.azimuthDeg;
    info = pickHorizon(await fetchRawProfile(service, observer, az, { refraction: settings.refraction }), minDistanceM);
    const next = info.horizonAltDeg;
    if (Math.abs(next - h) < TOLERANCE_DEG) {
      h = next;
      converged = true;
      break;
    }
    h = next;
  }
  return { ...info, horizonAltDeg: h, sunAzimuthDeg: sunAz, converged, iterations };
}

/**
 * Solve sunrise/sunset azimuth and terrain horizon together.
 * MAIN = all-distance horizon. `farOnly` = the same solve ignoring samples closer than IGNORE_NEAR_M
 * (SIMULATED comparison; failure there never breaks the main result).
 * @param {{queryElevation:Function}} service
 * @param {{lat:number, lon:number}} observer
 * @param {{date:string, event:"sunrise"|"sunset", refraction:boolean}} settings
 * @returns {Promise<object>} horizon info incl. horizonAltDeg, sunAzimuthDeg, converged, iterations, profile, farOnly
 */
export async function solveTerrainHorizon(service, observer, settings) {
  const main = await solve(service, observer, settings, 0);
  let farOnly;
  try {
    const far = await solve(service, observer, settings, IGNORE_NEAR_M);
    farOnly = {
      minDistanceM: IGNORE_NEAR_M,
      sunAzimuthDeg: far.sunAzimuthDeg,
      horizonAltDeg: far.horizonAltDeg,
      distanceM: far.distanceM,
      obstructionElevationM: far.obstructionElevationM,
      converged: far.converged,
    };
  } catch (err) {
    farOnly = { minDistanceM: IGNORE_NEAR_M, error: err.message || String(err) };
  }
  return { ...main, farOnly };
}

/** Profile sample at an exact distance (multiples of the step), or null. */
export function sampleAt(info, distanceM) {
  return info?.profile?.find((s) => s.distanceM === distanceM) ?? null;
}

/** Highest angle in distance bands [from, to). Used to see whether the 0.2 km value is the near ridge or distant terrain. */
export function bandMaxima(info, edgesM = [0, IGNORE_NEAR_M, 2000, Infinity]) {
  const out = [];
  for (let i = 0; i < edgesM.length - 1; i++) {
    const from = edgesM[i];
    const to = edgesM[i + 1];
    let best = null;
    for (const s of info.profile) {
      if (s.distanceM >= from && s.distanceM < to && (!best || s.angleDeg > best.angleDeg)) best = s;
    }
    out.push({ fromM: from, toM: Number.isFinite(to) ? to : info.maxDistanceM, best });
  }
  return out;
}

/** Dev-only console output of the profile (SIMULATED). */
export function logHorizonProfile(info, label = "") {
  if (!info || info.error || !info.profile) return;
  const z0 = info.observerGroundM;
  const row = (s) => ({
    distance_m: s.distanceM,
    elevation_m: Math.round(s.elevationM * 10) / 10,
    rise_vs_observer_m: Math.round((s.elevationM - z0) * 10) / 10,
    angle_deg: Math.round(s.angleDeg * 100) / 100,
  });
  console.groupCollapsed(`SunTrace horizon profile (SIMULATED) ${label}`.trim());
  console.log("Azimuth (deg, true north):", info.azimuthDeg.toFixed(2), "| observer ground (m):", z0.toFixed(1), "| eye height (m):", info.eyeHeightM);
  console.log("Horizon (all distances):", info.horizonAltDeg.toFixed(2), "deg at", info.distanceM, "m (ground", info.obstructionElevationM.toFixed(0), "m)");
  if (info.farOnly && !info.farOnly.error) {
    console.log(`Far horizon only (ignore first ${info.farOnly.minDistanceM} m):`, info.farOnly.horizonAltDeg.toFixed(2), "deg at", info.farOnly.distanceM, "m → azimuth", info.farOnly.sunAzimuthDeg.toFixed(2));
  }
  console.log("Samples:", `${info.validSamples}/${info.totalSamples}`, "| step (m):", info.stepM);
  console.log("Elevation service info (what the SDK exposes):", info.serviceInfo);
  console.table([100, 200, 300].map((d) => sampleAt(info, d)).filter(Boolean).map(row));
  console.log("First 3 km of the profile:");
  console.table(info.profile.filter((s) => s.distanceM <= 3000).map(row));
  console.groupEnd();
}
