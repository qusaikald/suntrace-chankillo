/**
 * SunTrace solar engine — plain JavaScript (pure functions, no dependencies).
 *
 * Why plain JS: the ArcGIS Maps SDK has no sunrise/sunset-azimuth API, so the
 * astronomy lives here as small, testable functions. The SDK handles all
 * geometry, layers, elevation and rendering.
 *
 * Units & conventions
 *  - Angles in DEGREES. Azimuth measured clockwise from TRUE NORTH (0 = N, 90 = E).
 *  - Latitude: + north / - south. Longitude: + east / - west (WGS84).
 *  - Times are UTC (JS Date). Dates are the local civil day at the site ("YYYY-MM-DD").
 *  - Algorithm: NOAA solar calculator (Meeus-based). Every result is SIMULATED (modern sky).
 */

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const sinD = (d) => Math.sin(d * RAD);
const cosD = (d) => Math.cos(d * RAD);
const tanD = (d) => Math.tan(d * RAD);
const norm360 = (d) => ((d % 360) + 360) % 360;
const clamp1 = (x) => Math.max(-1, Math.min(1, x));

/** Mean solar semidiameter in degrees (16 arcmin). */
export const SUN_SEMIDIAMETER_DEG = 16 / 60;

/** Julian Day from a JS Date (UTC). */
export function julianDay(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Julian centuries since J2000.0. */
export function julianCentury(date) {
  return (julianDay(date) - 2451545.0) / 36525;
}

/**
 * Core NOAA quantities for an instant.
 * @param {Date} date UTC instant
 */
export function solarCoordinates(date) {
  const T = julianCentury(date);
  const L0 = norm360(280.46646 + T * (36000.76983 + T * 0.0003032));
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    sinD(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    sinD(2 * M) * (0.019993 - 0.000101 * T) +
    sinD(3 * M) * 0.000289;
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLong - 0.00569 - 0.00478 * sinD(omega);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * cosD(omega);
  const declinationDeg = Math.asin(clamp1(sinD(eps) * sinD(lambda))) * DEG;
  const y = tanD(eps / 2) ** 2;
  const eot =
    y * sinD(2 * L0) -
    2 * e * sinD(M) +
    4 * e * y * sinD(M) * cosD(2 * L0) -
    0.5 * y * y * sinD(4 * L0) -
    1.25 * e * e * sinD(2 * M);
  return {
    declinationDeg,
    equationOfTimeMin: 4 * eot * DEG,
    obliquityDeg: eps,
    apparentLongitudeDeg: norm360(lambda),
  };
}

/** Solar declination (deg) at a UTC instant. */
export function solarDeclination(date) {
  return solarCoordinates(date).declinationDeg;
}

/** Atmospheric refraction (deg) for an APPARENT altitude (Bennett 1982). */
export function refractionDeg(apparentAltDeg) {
  if (apparentAltDeg < -2) return 0;
  const arcmin = 1 / tanD(apparentAltDeg + 7.31 / (apparentAltDeg + 4.4));
  return arcmin / 60;
}

/**
 * Geometric altitude of the Sun's CENTRE at the moment of the event.
 * @param {number} horizonAltDeg apparent altitude of the horizon (0 = flat horizon)
 * @param {{refraction?:boolean, limb?:"center"|"upper"|"lower"}} opts
 */
export function eventCentreAltitude(horizonAltDeg = 0, { refraction = false, limb = "center" } = {}) {
  let h = horizonAltDeg;
  if (refraction) h -= refractionDeg(horizonAltDeg);
  if (limb === "upper") h -= SUN_SEMIDIAMETER_DEG;
  if (limb === "lower") h += SUN_SEMIDIAMETER_DEG;
  return h;
}

/**
 * Azimuth (deg from true north) where a body of declination dec crosses altitude h.
 * @returns {number|null} null if the body never reaches that altitude.
 */
export function azimuthAtAltitude(latDeg, decDeg, altDeg, event = "sunrise") {
  const c = (sinD(decDeg) - sinD(latDeg) * sinD(altDeg)) / (cosD(latDeg) * cosD(altDeg));
  if (c < -1 || c > 1) return null;
  const a = Math.acos(c) * DEG;
  return event === "sunset" ? 360 - a : a;
}

/** Hour angle (deg) at which the Sun crosses altitude h. Negative = morning. */
function hourAngleAtAltitude(latDeg, decDeg, altDeg, event) {
  const c = (sinD(altDeg) - sinD(latDeg) * sinD(decDeg)) / (cosD(latDeg) * cosD(decDeg));
  if (c < -1 || c > 1) return null;
  const H = Math.acos(c) * DEG;
  return event === "sunset" ? H : -H;
}

/** Parse "YYYY-MM-DD" or Date into {y,m,d}. */
function toYMD(day) {
  if (day instanceof Date) return { y: day.getUTCFullYear(), m: day.getUTCMonth() + 1, d: day.getUTCDate() };
  const m = /^(-?\d{1,4})-(\d{2})-(\d{2})$/.exec(String(day));
  if (!m) throw new Error(`solar: invalid date "${day}" (expected YYYY-MM-DD)`);
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

/**
 * Sunrise or sunset for a calendar day at a location (iterated so declination is
 * evaluated at the event instant).
 * @param {string|Date} day "YYYY-MM-DD"
 * @param {number} latDeg
 * @param {number} lonDeg east positive
 * @param {{event?:"sunrise"|"sunset", horizonAltDeg?:number, refraction?:boolean, limb?:"center"|"upper"|"lower"}} [opts]
 * @returns {object|null} null when the Sun does not cross that altitude.
 */
export function sunEvent(day, latDeg, lonDeg, opts = {}) {
  const { event = "sunrise", horizonAltDeg = 0, refraction = false, limb = "center" } = opts;
  const { y, m, d } = toYMD(day);
  const h = eventCentreAltitude(horizonAltDeg, { refraction, limb });

  const base = new Date(Date.UTC(y, m - 1, d));
  if (y >= 0 && y < 100) base.setUTCFullYear(y);
  let t = new Date(base.getTime() + (720 - 4 * lonDeg) * 60000);
  for (let i = 0; i < 4; i++) {
    const sc = solarCoordinates(t);
    const H = hourAngleAtAltitude(latDeg, sc.declinationDeg, h, event);
    if (H === null) return null;
    const minutesUTC = 720 - 4 * lonDeg - sc.equationOfTimeMin + 4 * H;
    t = new Date(base.getTime() + minutesUTC * 60000);
  }
  const dec = solarDeclination(t);
  const azimuthDeg = azimuthAtAltitude(latDeg, dec, h, event);
  if (azimuthDeg === null) return null;
  return {
    event,
    azimuthDeg,
    timeUTC: t,
    declinationDeg: dec,
    centreAltitudeDeg: h,
    horizonAltDeg,
    refraction,
    limb,
    evidence: "SIMULATED",
  };
}

/**
 * Idealised solstice azimuth using declination = ±obliquity (the method used in
 * the ArcGIS Pro step). Sanity reference only.
 */
export function solsticeAzimuth(latDeg, solstice, event = "sunrise", horizonAltDeg = 0, obliquityDeg = 23.4365) {
  const dec = solstice === "june" ? obliquityDeg : -obliquityDeg;
  return azimuthAtAltitude(latDeg, dec, horizonAltDeg, event);
}