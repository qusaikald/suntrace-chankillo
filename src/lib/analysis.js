/**
 * SunTrace analysis glue — combines the solar engine (plain JS) with the
 * SDK alignment engine. Pure function: settings + bearings in, result out.
 */
import { sunEvent } from "./solar.js";
import Point from "@arcgis/core/geometry/Point.js";
import { compareSunToTowers, describePosition, geodesicBearing, angleDiff } from "./alignment.js";

/** Sightline length in metres (display only; does not affect results). */
export const SIGHTLINE_LENGTH_M = 600;

/**
 * @param {{date:string, event:"sunrise"|"sunset", horizonAltDeg:number, refraction:boolean}} settings
 * @param {{lat:number, lon:number}} observer
 * @param {Array} bearings  output of towerBearings()
 * @param {object|null} [horizon]  terrain-horizon info from solveTerrainHorizon(), or {error} (display only)
 */
export function runAnalysis(settings, observer, bearings, horizon = null) {
  const ev = sunEvent(settings.date, observer.lat, observer.lon, {
    event: settings.event,
    horizonAltDeg: settings.horizonAltDeg,
    refraction: settings.refraction,
    limb: settings.refraction ? "upper" : "center",
  });
  if (!ev) return { ok: false, message: "The Sun does not cross this horizon altitude on this date." };

  // Flat-horizon reference so the panel can show how much the horizon moves the sunrise.
  const flat =
    horizon && !horizon.error
      ? sunEvent(settings.date, observer.lat, observer.lon, {
          event: settings.event,
          horizonAltDeg: 0,
          refraction: settings.refraction,
          limb: settings.refraction ? "upper" : "center",
        })
      : null;

  const cmp = compareSunToTowers(ev.azimuthDeg, bearings);
  // From the western observer the towers lie to the east; a sunset line points away from them.
  const applicable = Math.abs(cmp.nearest.diffDeg) <= 60;
  return {
    ok: true,
    event: ev,
    comparison: cmp,
    horizon,
    flatAzimuthDeg: flat ? flat.azimuthDeg : null,
    applicable,
    summary: applicable ? describePosition(cmp) : "Not applicable: the towers are not in this direction from this observer.",
  };
}

/**
 * Destination point (lon/lat) at distance d along an azimuth from a start point.
 * Spherical formula — used for display sightlines and horizon sampling (sub-metre error at 600 m).
 */
export function destination(lat, lon, azimuthDeg, distanceM) {
  const R = 6371008.8;
  const toRad = Math.PI / 180;
  const d = distanceM / R;
  const az = azimuthDeg * toRad;
  const la1 = lat * toRad;
  const lo1 = lon * toRad;
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(az));
  const lo2 = lo1 + Math.atan2(Math.sin(az) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return { lat: la2 / toRad, lon: lo2 / toRad };
}

/**
 * End point of a display sightline whose geodesic azimuth (checked with the SDK
 * geodetic operator) matches the target azimuth. Two correction passes remove the
 * small sphere-vs-ellipsoid difference of destination().
 * @param {__esri.Point} observerPoint WGS84
 */
export function sightlineEnd(observerPoint, azimuthDeg, distanceM = SIGHTLINE_LENGTH_M) {
  const lat = observerPoint.latitude ?? observerPoint.y;
  const lon = observerPoint.longitude ?? observerPoint.x;
  let az = azimuthDeg;
  let end = destination(lat, lon, az, distanceM);
  for (let i = 0; i < 2; i++) {
    const got = geodesicBearing(observerPoint, new Point({ longitude: end.lon, latitude: end.lat })).azimuthDeg;
    az += angleDiff(azimuthDeg, got);
    end = destination(lat, lon, az, distanceM);
  }
  return end;
}