/**
 * Milestone 05 Batch 1 self-check (sanity test, NOT validation).
 * Runs in the browser in dev mode only and prints to the DevTools console.
 * Reads the observer and towers from the scene's GeoJSONLayers with the SDK query API.
 */
import { sunEvent, solsticeAzimuth } from "./solar.js";
import { ensureAlignmentEngine, towerBearings, compareSunToTowers, describePosition } from "./alignment.js";

async function queryAll(layer) {
  const query = layer.createQuery();
  query.where = "1=1";
  query.outFields = ["*"];
  query.returnGeometry = true;
  query.outSpatialReference = { wkid: 4326 };
  const { features } = await layer.queryFeatures(query);
  return features;
}

export async function runSolarSelfCheck({ observerLayer, towersLayer }) {
  const f = (x, n = 2) => Number(x).toFixed(n);
  try {
    await ensureAlignmentEngine();
    const [obsFeatures, towerFeatures] = await Promise.all([queryAll(observerLayer), queryAll(towersLayer)]);
    const observer = obsFeatures.find((g) => g.geometry?.type === "point")?.geometry;
    if (!observer) throw new Error("No observer point found in the observer layer.");
    const lat = observer.latitude ?? observer.y;
    const lon = observer.longitude ?? observer.x;
    const towers = towerBearings(observer, towerFeatures);

    console.group("SunTrace self-check — Milestone 05 Batch 1 (sanity test, not validation)");
    console.log(`Observer (INFERRED): lat ${f(lat, 6)}, lon ${f(lon, 6)}`);
    console.table(towers.map((t) => ({ tower: t.id, azimuth_deg: f(t.azimuthDeg), distance_m: f(t.distanceM, 1) })));
    console.log(`Tower span: ${f(towers[0].azimuthDeg)}° → ${f(towers.at(-1).azimuthDeg)}°  (ArcGIS Pro: 70.07° → 117.46°)`);

    let pass = true;
    const cases = [
      ["June solstice sunrise", "2026-06-21", "june", 66.2],
      ["December solstice sunrise", "2026-12-21", "december", 113.8],
    ];
    for (const [label, day, ideal, expected] of cases) {
      const ev = sunEvent(day, lat, lon, { event: "sunrise", horizonAltDeg: 0 });
      const idealAz = solsticeAzimuth(lat, ideal);
      const ok = Math.abs(ev.azimuthDeg - expected) < 0.1;
      pass = pass && ok;
      const cmp = compareSunToTowers(ev.azimuthDeg, towers);
      console.log(
        `${label} ${day}: ${f(ev.azimuthDeg, 3)}° (dec ${f(ev.declinationDeg, 3)}°) | ideal δ=±ε ${f(idealAz, 3)}° | expected ≈${expected}° → ${ok ? "PASS" : "FAIL"}`
      );
      console.log(`   nearest ${cmp.nearest.id} (Δ ${f(cmp.nearest.diffDeg)}°), ${describePosition(cmp)}`);
    }
    const refr = sunEvent("2026-06-21", lat, lon, { horizonAltDeg: 0, refraction: true, limb: "upper" });
    console.log(`Info: June sunrise with refraction + upper limb: ${f(refr.azimuthDeg, 3)}° (SIMULATED)`);
    console.log(`RESULT: ${pass ? "PASS" : "FAIL"} — observer/towers INFERRED, results PRELIMINARY.`);
    console.groupEnd();
    return pass;
  } catch (err) {
    console.error("SunTrace self-check failed:", err);
    return false;
  }
}