import { useEffect, useRef } from "react";
import "@esri/calcite-components/components/calcite-panel";
import "@esri/calcite-components/components/calcite-block";
import "@esri/calcite-components/components/calcite-label";
import "@esri/calcite-components/components/calcite-input-date-picker";
import "@esri/calcite-components/components/calcite-segmented-control";
import "@esri/calcite-components/components/calcite-segmented-control-item";
import "@esri/calcite-components/components/calcite-input-number";
import "@esri/calcite-components/components/calcite-switch";
import "@esri/calcite-components/components/calcite-button";
import "@esri/calcite-components/components/calcite-notice";
import "@esri/calcite-components/components/calcite-chip";
import { MAX_OBSERVER_UNCERTAINTY_M } from "../lib/uncertainty.js";
import { EVIDENCE_LAYERS } from "../lib/evidence.js";
import { IGNORE_NEAR_M, bandMaxima, sampleAt, logHorizonProfile } from "../lib/horizon.js";

const PRESETS = [
  { label: "Jun solstice (≈21 Jun)", md: "06-21" },
  { label: "Dec solstice (≈21 Dec)", md: "12-21" },
  { label: "Mar equinox (≈20 Mar)", md: "03-20" },
  { label: "Sep equinox (≈22 Sep)", md: "09-22" },
];

/** Attach a Calcite custom event listener via ref (works with any React version). */
function useCalciteEvent(ref, eventName, handler) {
  const saved = useRef(handler);
  // Store the latest handler in an effect (not during render) so the react-hooks/refs rule passes.
  useEffect(() => {
    saved.current = handler;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const listener = (e) => saved.current(e);
    el.addEventListener(eventName, listener);
    return () => el.removeEventListener(eventName, listener);
  }, [ref, eventName]);
}

const fmt = (x, n = 2) => (Number.isFinite(x) ? x.toFixed(n) : "—");
const peruTime = (d) =>
  d.toLocaleTimeString("en-GB", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" });
const DIVIDER = "1px solid var(--calcite-color-border-3, #ccc)";

function EvidenceBlock({ evidence }) {
  return (
    <calcite-block heading="Evidence and sources" description="What each layer is and how sure we are" collapsible>
      {EVIDENCE_LAYERS.map((layer, i) => {
        const data = evidence ? evidence[layer.id] : null;
        const hasData = data && !data.error;
        const dataEvidence = hasData ? data.evidence : [];
        const dataAccuracy = hasData ? data.accuracy : [];
        const dataSource = hasData ? data.source : [];
        const matches = dataEvidence.length === 0 || dataEvidence.some((v) => v.toUpperCase().includes(layer.label));
        const source = dataSource.length ? dataSource.join("; ") : layer.fallbackSource || "No source text found in the data.";
        return (
          <div
            key={layer.id}
            style={{
              fontSize: 13,
              lineHeight: 1.5,
              padding: "8px 0",
              borderTop: i === 0 ? "none" : DIVIDER,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <strong>{layer.name}</strong>
              <calcite-chip scale="s" kind="neutral" appearance="outline-fill" label={layer.label}>
                {layer.label}
              </calcite-chip>
            </div>
            <div>{layer.description}</div>
            <div>
              <strong>Source:</strong> {source}
            </div>
            {hasData && (dataEvidence.length > 0 || dataAccuracy.length > 0) && (
              <div>
                <em>
                  In the data
                  {dataEvidence.length > 0 && <> · Evidence_Type: {dataEvidence.join(", ")}</>}
                  {dataAccuracy.length > 0 && <> · Accuracy_Status: {dataAccuracy.join(", ")}</>}
                </em>
              </div>
            )}
            {!matches && (
              <div>
                <em>The data label differs from the label above. Check the GeoJSON.</em>
              </div>
            )}
          </div>
        );
      })}
      <calcite-notice open kind="info" scale="s" style={{ marginTop: 8 }}>
        <div slot="message">
          DOCUMENTED = published source. INFERRED = derived by us from imagery or a plan. SIMULATED = modern calculation. ASSUMPTION = user-set value. None of these is archaeological proof.
        </div>
      </calcite-notice>
    </calcite-block>
  );
}

/**
 * Small inline SVG chart: apparent angle vs distance (first maxM metres).
 * Plain SVG on purpose: Calcite has no chart component and this is a dev-only diagnostic.
 */
function ProfileChart({ info, maxM = 2000 }) {
  const pts = info.profile.filter((s) => s.distanceM <= maxM);
  if (pts.length < 2) return null;
  const W = 300;
  const H = 130;
  const L = 36;
  const R = 8;
  const T = 8;
  const B = 22;
  const angles = pts.map((p) => p.angleDeg).concat(0);
  let lo = Math.min(...angles);
  let hi = Math.max(...angles);
  if (hi - lo < 1) {
    hi += 0.5;
    lo -= 0.5;
  }
  const x = (d) => L + (d / maxM) * (W - L - R);
  const y = (a) => T + (1 - (a - lo) / (hi - lo)) * (H - T - B);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.distanceM).toFixed(1)} ${y(p.angleDeg).toFixed(1)}`).join(" ");
  const ignoreM = info.minDistanceM || 0;
  const ticks = [0, 500, 1000, 1500, 2000].filter((t) => t <= maxM);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label="Apparent horizon angle versus distance along the sunrise azimuth, first 2 kilometres (SIMULATED)"
      style={{ display: "block", maxWidth: 320 }}
    >
      {ignoreM > 0 && (
        <rect x={x(0)} y={T} width={x(Math.min(ignoreM, maxM)) - x(0)} height={H - T - B} fill="currentColor" opacity="0.12" />
      )}
      <line x1={L} y1={y(0)} x2={W - R} y2={y(0)} stroke="currentColor" strokeDasharray="3 3" opacity="0.5" />
      <line x1={L} y1={T} x2={L} y2={H - B} stroke="currentColor" opacity="0.5" />
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="currentColor" opacity="0.5" />
      <path d={path} fill="none" stroke="var(--calcite-color-brand, #007ac2)" strokeWidth="2" />
      {pts.map((p) => (
        <circle key={p.distanceM} cx={x(p.distanceM)} cy={y(p.angleDeg)} r="2" fill="var(--calcite-color-brand, #007ac2)" />
      ))}
      {info.distanceM <= maxM && (
        <circle cx={x(info.distanceM)} cy={y(info.horizonAltDeg)} r="4.5" fill="none" stroke="crimson" strokeWidth="1.5" />
      )}
      <text x={L - 4} y={T + 4} fontSize="9" textAnchor="end" fill="currentColor">{hi.toFixed(1)}°</text>
      <text x={L - 4} y={H - B} fontSize="9" textAnchor="end" fill="currentColor">{lo.toFixed(1)}°</text>
      {ticks.map((t) => (
        <text key={t} x={x(t)} y={H - 8} fontSize="9" textAnchor="middle" fill="currentColor">
          {t === 0 ? "0" : `${t / 1000} km`}
        </text>
      ))}
    </svg>
  );
}

/** Dev-only diagnostic for the 0.2 km horizon hypothesis. Everything here is SIMULATED. */
function HorizonProfileBlock({ hz }) {
  const z0 = hz.observerGroundM;
  const rows = [100, 200, 300].map((d) => sampleAt(hz, d)).filter(Boolean);
  const bands = bandMaxima(hz);
  const si = hz.serviceInfo;
  return (
    <calcite-block heading="Horizon profile (SIMULATED · dev only)" description="Tests the 0.2 km obstruction HYPOTHESIS" collapsible>
      <div style={{ fontSize: 13, lineHeight: 1.5 }}>
        <div>
          <strong>Profile azimuth:</strong> {fmt(hz.azimuthDeg)}° · eye height {fmt(hz.eyeHeightM, 1)} m · step {hz.stepM} m · samples {hz.validSamples}/{hz.totalSamples}
        </div>
        <div>
          <strong>Observer ground:</strong> {fmt(z0, 1)} m
        </div>
        <table style={{ borderCollapse: "collapse", width: "100%", margin: "6px 0", fontSize: 12 }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: DIVIDER }}>
              <th>Distance</th>
              <th>Ground (m)</th>
              <th>Rise (m)</th>
              <th>Angle (°)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.distanceM}>
                <td>{s.distanceM} m</td>
                <td>{fmt(s.elevationM, 1)}</td>
                <td>{fmt(s.elevationM - z0, 1)}</td>
                <td>{fmt(s.angleDeg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div>
          <strong>Highest angle by distance band:</strong>
        </div>
        <ul style={{ margin: "2px 0 8px", paddingLeft: 18 }}>
          {bands.map((b) => (
            <li key={b.fromM}>
              {b.fromM}–{b.toM} m: {b.best ? `${fmt(b.best.angleDeg)}° at ${b.best.distanceM} m` : "no samples"}
            </li>
          ))}
        </ul>
        <ProfileChart info={hz} />
        <div style={{ marginTop: 6 }}>
          <strong>Elevation service:</strong> requested DEM resolution {si.requestedDemResolutionM} m ({si.demOptionAccepted ? "option accepted" : "option rejected, defaults used"}). Returned resolution:{" "}
          {Number.isFinite(si.returnedResolutionM) ? `${si.returnedResolutionM} m` : "not exposed by queryElevation (UNCERTAIN)"}.
          {Number.isFinite(si.tileInfoFinestLodResolution) && (
            <> Service tile pyramid finest level: {fmt(si.tileInfoFinestLodResolution, 2)} per pixel{si.tileInfoWkid ? ` (WKID ${si.tileInfoWkid})` : ""}; this is not the DEM&apos;s native resolution.</>
          )}
        </div>
        <calcite-notice open kind="warning" scale="s" style={{ marginTop: 8 }}>
          <div slot="message">
            SIMULATED, modern elevation model. A high angle at a short distance is consistent with a nearby ridge or with a model artifact; this panel does not decide which. Not archaeological proof.
          </div>
        </calcite-notice>
      </div>
    </calcite-block>
  );
}

function ControlPanel({ settings, onChange, analysis, status, evidence }) {
  const dateRef = useRef(null);
  const eventRef = useRef(null);
  const horizonModeRef = useRef(null);
  const horizonRef = useRef(null);
  const ignoreNearRef = useRef(null);
  const refractionRef = useRef(null);
  const staticRef = useRef(null);
  const uncertaintyRef = useRef(null);
  const showUncertaintyRef = useRef(null);

  // Keep the date picker in sync when a preset button changes the date.
  useEffect(() => {
    if (dateRef.current && dateRef.current.value !== settings.date) dateRef.current.value = settings.date;
  }, [settings.date]);

  useCalciteEvent(dateRef, "calciteInputDatePickerChange", (e) => {
    const v = e.target.value;
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) onChange({ date: v });
  });
  useCalciteEvent(eventRef, "calciteSegmentedControlChange", (e) => onChange({ event: e.target.value }));
  useCalciteEvent(horizonModeRef, "calciteSegmentedControlChange", (e) => onChange({ horizonMode: e.target.value }));
  useCalciteEvent(horizonRef, "calciteInputNumberChange", (e) => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && v >= -2 && v <= 10) onChange({ horizonAltDeg: v });
  });
  useCalciteEvent(ignoreNearRef, "calciteSwitchChange", (e) => onChange({ horizonIgnoreNearM: e.target.checked ? IGNORE_NEAR_M : 0 }));
  useCalciteEvent(uncertaintyRef, "calciteInputNumberChange", (e) => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && v >= 0 && v <= MAX_OBSERVER_UNCERTAINTY_M) onChange({ uncertaintyM: v });
  });
  useCalciteEvent(refractionRef, "calciteSwitchChange", (e) => onChange({ refraction: e.target.checked }));
  useCalciteEvent(staticRef, "calciteSwitchChange", (e) => onChange({ showStatic: e.target.checked }));
  useCalciteEvent(showUncertaintyRef, "calciteSwitchChange", (e) => onChange({ showUncertainty: e.target.checked }));

  const year = settings.date.slice(0, 4);
  const ok = analysis && analysis.ok;
  const pending = analysis && analysis.pending;
  const hz = ok ? analysis.horizon : null;
  const un = ok && analysis.applicable ? analysis.uncertainty : null;
  const hzOk = hz && !hz.error ? hz : null;
  const ignoring = settings.horizonMode === "terrain" && settings.horizonIgnoreNearM > 0;

  // Dev-only: print the horizon profile to the console whenever a new terrain solve arrives.
  useEffect(() => {
    if (import.meta.env.DEV && hzOk) {
      logHorizonProfile(hzOk, `${settings.date} ${settings.event}${hzOk.minDistanceM ? ` (ignore first ${hzOk.minDistanceM} m)` : ""}`);
    }
  }, [hzOk, settings.date, settings.event]);

  return (
    <calcite-panel heading="Solar alignment" description="Western Observing Point (INFERRED)">
      <calcite-block heading="Settings" expanded>
        <calcite-label>
          Date
          <calcite-input-date-picker ref={dateRef} value={settings.date} overlay-positioning="fixed"></calcite-input-date-picker>
        </calcite-label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
          {PRESETS.map((p) => (
            <calcite-button key={p.md} appearance="outline" scale="s" onClick={() => onChange({ date: `${year}-${p.md}` })}>
              {p.label}
            </calcite-button>
          ))}
        </div>
        <calcite-label>
          Event
          <calcite-segmented-control ref={eventRef} width="full">
            <calcite-segmented-control-item value="sunrise" checked={settings.event === "sunrise" ? true : undefined}>Sunrise</calcite-segmented-control-item>
            <calcite-segmented-control-item value="sunset" checked={settings.event === "sunset" ? true : undefined}>Sunset</calcite-segmented-control-item>
          </calcite-segmented-control>
        </calcite-label>
        <calcite-label>
          Horizon
          <calcite-segmented-control ref={horizonModeRef} width="full">
            <calcite-segmented-control-item value="terrain" checked={settings.horizonMode === "terrain" ? true : undefined}>Terrain (elevation model)</calcite-segmented-control-item>
            <calcite-segmented-control-item value="manual" checked={settings.horizonMode === "manual" ? true : undefined}>Manual</calcite-segmented-control-item>
          </calcite-segmented-control>
        </calcite-label>
        <calcite-label layout="inline">
          <calcite-switch ref={ignoreNearRef} checked={settings.horizonIgnoreNearM > 0 ? true : undefined} disabled={settings.horizonMode === "terrain" ? undefined : true}></calcite-switch>
          Terrain: ignore the first {IGNORE_NEAR_M} m (SIMULATED test)
        </calcite-label>
        <calcite-label>
          Manual horizon altitude (°) — ASSUMPTION (0 = flat)
          <calcite-input-number ref={horizonRef} value={String(settings.horizonAltDeg)} min="-2" max="10" step="0.1" disabled={settings.horizonMode === "terrain" ? true : undefined}></calcite-input-number>
        </calcite-label>
        <calcite-label>
          Observer position uncertainty (± m) — ASSUMPTION
          <calcite-input-number ref={uncertaintyRef} value={String(settings.uncertaintyM)} min="0" max={String(MAX_OBSERVER_UNCERTAINTY_M)} step="5"></calcite-input-number>
        </calcite-label>
        <calcite-label layout="inline">
          <calcite-switch ref={showUncertaintyRef} checked={settings.showUncertainty ? true : undefined}></calcite-switch>
          Show uncertainty corridor on the map
        </calcite-label>
        <calcite-label layout="inline">
          <calcite-switch ref={refractionRef} checked={settings.refraction ? true : undefined}></calcite-switch>
          Refraction + upper limb (first gleam)
        </calcite-label>
        <calcite-label layout="inline">
          <calcite-switch ref={staticRef} checked={settings.showStatic ? true : undefined}></calcite-switch>
          Show ArcGIS Pro solstice lines (static)
        </calcite-label>
      </calcite-block>
      <calcite-block heading="Result (SIMULATED · PRELIMINARY)" expanded>
        {status !== "ready" && <calcite-notice open kind={status === "error" ? "danger" : "brand"}><div slot="message">{status === "error" ? "Data failed to load — see console." : "Loading layers…"}</div></calcite-notice>}
        {status === "ready" && pending && (
          <calcite-notice open kind="brand"><div slot="message">Sampling terrain horizon…</div></calcite-notice>
        )}
        {status === "ready" && analysis && !analysis.pending && !analysis.ok && (
          <calcite-notice open kind="warning"><div slot="message">{analysis.message}</div></calcite-notice>
        )}
        {status === "ready" && ok && (
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            <div><strong>Sun azimuth:</strong> {fmt(analysis.event.azimuthDeg)}° (true north)</div>
            <div><strong>Time:</strong> {peruTime(analysis.event.timeUTC)} Peru time</div>
            <div><strong>Declination:</strong> {fmt(analysis.event.declinationDeg, 3)}°</div>
            {hzOk && (
              <>
                <div><strong>Terrain horizon{ignoring ? ` (ignoring first ${settings.horizonIgnoreNearM} m)` : ""}:</strong> {fmt(hzOk.horizonAltDeg)}° at {fmt(hzOk.distanceM / 1000, 1)} km (ground {fmt(hzOk.obstructionElevationM, 0)} m)</div>
                <div><strong>Flat-horizon azimuth:</strong> {fmt(analysis.flatAzimuthDeg)}° → shift {fmt(analysis.event.azimuthDeg - analysis.flatAzimuthDeg)}°</div>
                {hzOk.baseline && (
                  <div>
                    <strong>Near-ridge effect (SIMULATED):</strong> all-distance horizon {fmt(hzOk.baseline.horizonAltDeg)}° at {fmt(hzOk.baseline.distanceM / 1000, 1)} km gives azimuth {fmt(hzOk.baseline.sunAzimuthDeg)}°; ignoring the first {settings.horizonIgnoreNearM} m gives {fmt(analysis.event.azimuthDeg)}° → difference {fmt(analysis.event.azimuthDeg - hzOk.baseline.sunAzimuthDeg)}°
                  </div>
                )}
                {!hzOk.converged && <div><em>Horizon solve did not fully converge (SIMULATED, treat as approximate).</em></div>}
              </>
            )}
            {hz && hz.error && (
              <calcite-notice open kind="warning" scale="s" style={{ margin: "8px 0" }}>
                <div slot="message">Terrain horizon unavailable ({hz.error}). Using the manual horizon value instead.</div>
              </calcite-notice>
            )}
            {analysis.applicable ? (
              <>
                <div><strong>Nearest tower:</strong> {analysis.comparison.nearest.id} (Δ {fmt(analysis.comparison.nearest.diffDeg)}°)</div>
                <div><strong>Position:</strong> {analysis.summary}</div>
              </>
            ) : (
              <div><strong>Towers:</strong> {analysis.summary}</div>
            )}
          </div>
        )}
        {status === "ready" && ok && un && !un.error && (
          <div style={{ fontSize: 14, lineHeight: 1.6, marginTop: 12, paddingTop: 8, borderTop: DIVIDER }}>
            <div><strong>Uncertainty (ASSUMPTION):</strong> observer ±{fmt(un.uncertaintyM, 0)} m ≈ ±{fmt(un.closest.angularHalfWidthDeg, 1)}° at the closest tower ({fmt(un.closest.distanceM, 0)} m away)</div>
            <div>
              <strong>Towers touched by the corridor:</strong>{" "}
              {un.inside.length ? un.inside.map((t) => t.id).join(", ") : "none"}
            </div>
            <div><strong>Closest tower ({un.closest.id}) needs an observer shift of:</strong> ≈{fmt(un.closest.requiredShiftM, 0)} m sideways</div>
            <calcite-notice open kind="warning" scale="s" style={{ marginTop: 8 }}>
              <div slot="message">
                “Touched” means alignment cannot be ruled out if the observer is off by that much. It is not evidence that the towers were aligned to this sunrise.
              </div>
            </calcite-notice>
            {un.fallbackUsed && <div><em>Footprint test unavailable; centroid distance was used instead.</em></div>}
          </div>
        )}
        {status === "ready" && ok && un && un.error && (
          <calcite-notice open kind="warning" scale="s" style={{ marginTop: 12 }}>
            <div slot="message">Uncertainty corridor unavailable ({un.error}).</div>
          </calcite-notice>
        )}
        <calcite-notice open kind="info" scale="s" style={{ marginTop: 12 }}>
          <div slot="message">
            Modern sky model and modern elevation model, inferred observer (±tens of m) and inferred tower footprints. Not archaeological proof.
          </div>
        </calcite-notice>
      </calcite-block>
      {import.meta.env.DEV && status === "ready" && hzOk && <HorizonProfileBlock hz={hzOk} />}
      <EvidenceBlock evidence={evidence} />
    </calcite-panel>
  );
}

export default ControlPanel;