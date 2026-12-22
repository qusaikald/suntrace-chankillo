import { useEffect, useRef, useState } from "react";
import "@arcgis/map-components/components/arcgis-scene";
import "@arcgis/map-components/components/arcgis-zoom";
import GeoJSONLayer from "@arcgis/core/layers/GeoJSONLayer.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import ElevationLayer from "@arcgis/core/layers/ElevationLayer.js";
import Graphic from "@arcgis/core/Graphic.js";
import Polyline from "@arcgis/core/geometry/Polyline.js";
import { ensureAlignmentEngine, towerBearings } from "../lib/alignment.js";
import { runAnalysis, sightlineEnd } from "../lib/analysis.js";
import { solveTerrainHorizon } from "../lib/horizon.js";
import { ensureUncertaintyEngine, computeUncertainty } from "../lib/uncertainty.js";
import { runSolarSelfCheck } from "../lib/selfCheck.js";
import { loadEvidenceSummary } from "../lib/evidence.js";

const DATA = import.meta.env.BASE_URL + "data/";
const EVENT_COLORS = { sunrise: [255, 215, 0], sunset: [255, 99, 71] };
const WORLD_ELEVATION_URL = "https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer";

/** Prefer the exact elevation layer the scene is draped on; fall back to the public World Elevation service. */
async function getElevationService(map) {
  try {
    await map.ground.load();
    const layer = map.ground.layers.find((l) => l.type === "elevation");
    if (layer) {
      await layer.load();
      return layer;
    }
  } catch (err) {
    console.warn("SunTrace: could not reuse scene ground layer, using World Elevation service.", err);
  }
  const fallback = new ElevationLayer({ url: WORLD_ELEVATION_URL });
  await fallback.load();
  return fallback;
}

function makeLayers() {
  const towers = new GeoJSONLayer({
    id: "towers",
    url: DATA + "Chankillo_Towers.geojson",
    title: "Thirteen Towers (INFERRED)",
    outFields: ["*"], // hitTest returns Tower_ID for the Calendar Challenge
    elevationInfo: { mode: "on-the-ground" },
    renderer: { type: "simple", symbol: { type: "simple-fill", color: [60, 160, 60, 0.6], outline: { color: "white", width: 1 } } },
    popupTemplate: { title: "Tower {Tower_ID}", content: "Evidence: {Evidence_Type}<br>Accuracy: {Accuracy_Status}<br>{Notes}" },
  });
  const sightlines = new GeoJSONLayer({
    id: "sightlines",
    url: DATA + "Chankillo_Sightlines.geojson",
    title: "Solstice sunrise sightlines (SIMULATED, ArcGIS Pro)",
    elevationInfo: { mode: "on-the-ground" },
    renderer: {
      type: "unique-value",
      field: "Event",
      uniqueValueInfos: [
        { value: "June solstice sunrise", symbol: { type: "simple-line", color: "orange", width: 3 } },
        { value: "December solstice sunrise", symbol: { type: "simple-line", color: "dodgerblue", width: 3 } },
      ],
    },
    popupTemplate: { title: "{Event}", content: "Azimuth: {Azimuth_deg}&deg;<br>Evidence: {Evidence_Type}<br>{Notes}" },
  });
  const observer = new GeoJSONLayer({
    id: "observer",
    url: DATA + "Chankillo_Observation_Points.geojson",
    title: "Western Observing Point (INFERRED)",
    elevationInfo: { mode: "on-the-ground" },
    renderer: { type: "simple", symbol: { type: "simple-marker", color: "cyan", size: 10, outline: { color: "black", width: 1 } } },
    popupTemplate: { title: "{Point_Name}", content: "Evidence: {Evidence_Type}<br>Accuracy: {Accuracy_Status}<br>Source: {Source}<br>{Notes}" },
  });
  const reference = new GeoJSONLayer({
    id: "reference",
    url: DATA + "Chankillo_Reference_Points.geojson",
    title: "UNESCO site reference (DOCUMENTED)",
    elevationInfo: { mode: "on-the-ground" },
    renderer: { type: "simple", symbol: { type: "simple-marker", color: "yellow", size: 8 } },
    popupTemplate: { title: "{Site_Name}", content: "Evidence: DOCUMENTED<br>Source: {Source}<br>{Notes}" },
  });
  const uncertaintyLayer = new GraphicsLayer({
    id: "uncertainty-corridor",
    title: "Observer-uncertainty corridor (ASSUMPTION)",
    elevationInfo: { mode: "on-the-ground" },
  });
  const guessLayer = new GraphicsLayer({
    id: "challenge-guess",
    title: "Calendar Challenge guess",
    elevationInfo: { mode: "on-the-ground" },
  });
  const live = new GraphicsLayer({
    id: "live-sightline",
    title: "Selected-date sightline (SIMULATED)",
    elevationInfo: { mode: "on-the-ground" },
  });
  return {
    reference,
    towers,
    sightlines,
    observer,
    uncertaintyLayer,
    guessLayer,
    live,
    layers: [reference, towers, sightlines, uncertaintyLayer, guessLayer, live, observer],
  };
}

async function queryAll(layer) {
  const query = layer.createQuery();
  query.where = "1=1";
  query.outFields = ["*"];
  query.returnGeometry = true;
  query.outSpatialReference = { wkid: 4326 };
  const { features } = await layer.queryFeatures(query);
  return features;
}

const bearingId = (b) => b?.id ?? b?.attributes?.Tower_ID ?? null;

/** Map a hit-tested tower graphic to the tower id used by the analysis (matched by object id). */
function towerIdFromGraphic(d, graphic) {
  const oid = graphic.getObjectId?.() ?? graphic.attributes?.[d.towers.objectIdField];
  const bearing = d.bearings.find((b) => b.objectId === oid);
  return bearingId(bearing) ?? graphic.attributes?.Tower_ID ?? null;
}

function SunTraceScene({ settings, onAnalysis, onStatus, onEvidence, pickEnabled = false, onTowerPick, guessTowerId = null }) {
  const sceneRef = useRef(null);
  const sceneData = useRef(null); // { view, layers, observerPoint, bearings, towersView, elevation, uncertaintyReady, highlight }
  const pickRef = useRef(onTowerPick);
  const [ready, setReady] = useState(false);

  // Keep the latest pick callback without re-binding the click handler.
  useEffect(() => {
    pickRef.current = onTowerPick;
  });

  // 1) Build the scene once: layers, camera, observer + tower bearings (SDK operators).
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return undefined;
    const init = async () => {
      const view = el.view;
      if (!view || !el.map || el.map.findLayerById("towers")) return;
      const built = makeLayers();
      el.map.addMany(built.layers);
      // Evidence panel data: read Evidence_Type / Accuracy_Status / Source from the GeoJSON attributes.
      loadEvidenceSummary({
        reference: built.reference,
        towers: built.towers,
        observer: built.observer,
        sightlines: built.sightlines,
      }).then((summary) => onEvidence?.(summary));
      try {
        await Promise.all([built.towers.load(), built.observer.load(), ensureAlignmentEngine()]);
        const [obsFeatures, towerFeatures] = await Promise.all([queryAll(built.observer), queryAll(built.towers)]);
        const observerPoint = obsFeatures.find((g) => g.geometry?.type === "point")?.geometry;
        if (!observerPoint) throw new Error("No observer point found.");
        const bearings = towerBearings(observerPoint, towerFeatures).map((b, i) => {
          const feature = towerFeatures.find((f) => f.attributes === b.attributes);
          return {
            ...b,
            geometry: feature?.geometry,
            objectId: feature?.getObjectId?.() ?? b.attributes[built.towers.objectIdField] ?? i,
          };
        });
        const towersView = await view.whenLayerView(built.towers);
        let elevation = null;
        try {
          elevation = await getElevationService(el.map);
        } catch (err) {
          console.error("SunTrace elevation service unavailable:", err);
        }
        let uncertaintyReady = false;
        try {
          await ensureUncertaintyEngine();
          uncertaintyReady = true;
        } catch (err) {
          console.error("SunTrace uncertainty engine unavailable:", err);
        }
        sceneData.current = {
          view,
          ...built,
          observerPoint,
          observer: { lat: observerPoint.latitude ?? observerPoint.y, lon: observerPoint.longitude ?? observerPoint.x },
          bearings,
          towersView,
          elevation,
          uncertaintyReady,
          highlight: null,
        };
        await view.goTo({ target: built.towers.fullExtent.clone().expand(3), tilt: 65 });
        setReady(true);
        onStatus?.("ready");
        if (import.meta.env.DEV) runSolarSelfCheck({ observerLayer: built.observer, towersLayer: built.towers });
      } catch (err) {
        console.error("SunTrace scene init failed:", err);
        onStatus?.("error");
      }
    };
    el.addEventListener("arcgisViewReadyChange", init);
    if (el.view?.ready) init();
    return () => el.removeEventListener("arcgisViewReadyChange", init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Recompute and redraw whenever the settings change (terrain horizon is async).
  useEffect(() => {
    const d = sceneData.current;
    if (!ready || !d) return undefined;
    let cancelled = false;
    d.sightlines.visible = settings.showStatic;
    // Stamp every result with the settings that produced it (the Calendar Challenge scores only matching results).
    const settingsUsed = {
      date: settings.date,
      event: settings.event,
      horizonMode: settings.horizonMode,
      refraction: settings.refraction,
      uncertaintyM: settings.uncertaintyM,
    };

    const run = async () => {
      let effective = settings;
      let horizon = null;
      if (settings.horizonMode === "terrain") {
        onAnalysis?.({ pending: true, settingsUsed });
        try {
          if (!d.elevation) throw new Error("elevation service unavailable");
          horizon = await solveTerrainHorizon(d.elevation, d.observer, settings);
          effective = { ...settings, horizonAltDeg: horizon.horizonAltDeg };
        } catch (err) {
          console.error("SunTrace terrain horizon failed:", err);
          horizon = { error: err.message || String(err) };
        }
        if (cancelled) return;
      }

      const result = runAnalysis(effective, d.observer, d.bearings, horizon);

      let uncertainty = null;
      if (result.ok && result.applicable && d.uncertaintyReady) {
        try {
          uncertainty = computeUncertainty({
            observerPoint: d.observerPoint,
            sunAzimuthDeg: result.event.azimuthDeg,
            uncertaintyM: settings.uncertaintyM,
            perTower: result.comparison.perTower,
          });
        } catch (err) {
          console.error("SunTrace uncertainty failed:", err);
          uncertainty = { error: err.message || String(err) };
        }
      }
      onAnalysis?.({ ...result, uncertainty, settingsUsed });

      d.live.removeAll();
      d.uncertaintyLayer.removeAll();
      d.highlight?.remove();
      d.highlight = null;
      if (!result.ok) return;

      if (settings.showUncertainty && uncertainty?.corridor) {
        d.uncertaintyLayer.add(
          new Graphic({
            geometry: uncertainty.corridor,
            symbol: {
              type: "simple-fill",
              color: [255, 215, 0, 0.18],
              outline: { color: [255, 215, 0, 0.9], width: 1, style: "dash" },
            },
            attributes: { uncertaintyM: uncertainty.uncertaintyM },
            popupTemplate: {
              title: "Observer-uncertainty corridor",
              content: "Evidence: ASSUMPTION<br>Half-width: {uncertaintyM} m (user-set observer error, not a measurement).",
            },
          })
        );
      }

      const end = sightlineEnd(d.observerPoint, result.event.azimuthDeg);
      d.live.add(
        new Graphic({
          geometry: new Polyline({ paths: [[[d.observer.lon, d.observer.lat], [end.lon, end.lat]]], spatialReference: { wkid: 4326 } }),
          symbol: { type: "simple-line", color: EVENT_COLORS[settings.event], width: 4, style: "short-dash" },
          attributes: { azimuth: result.event.azimuthDeg },
          popupTemplate: {
            title: "Selected-date sightline",
            content:
              "Evidence: SIMULATED<br>Azimuth: " +
              result.event.azimuthDeg.toFixed(2) +
              "&deg; (modern sky model; horizon from a modern elevation model). Not archaeological proof.",
          },
        })
      );

      // Highlight the towers the corridor touches; fall back to the nearest tower.
      if (result.applicable) {
        const ids = (uncertainty?.inside ?? []).map((t) => t.objectId).filter((v) => v !== undefined && v !== null);
        d.highlight = d.towersView.highlight(ids.length ? ids : result.comparison.nearest.objectId);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, settings]);

  // 3) Calendar Challenge: pick a tower by clicking it (SDK hitTest). Popups are paused while picking.
  useEffect(() => {
    const d = sceneData.current;
    if (!ready || !d || !pickEnabled) return undefined;
    const view = d.view;
    const hadPopup = view.popupEnabled;
    view.popupEnabled = false;
    view.closePopup?.();
    const handle = view.on("click", async (event) => {
      try {
        const response = await view.hitTest(event, { include: [d.towers] });
        const hit = response.results.find((r) => r.type === "graphic" && r.graphic?.layer === d.towers);
        if (!hit) return;
        const id = towerIdFromGraphic(d, hit.graphic);
        if (id !== null) pickRef.current?.(id);
      } catch (err) {
        console.error("SunTrace tower pick failed:", err);
      }
    });
    return () => {
      handle.remove();
      view.popupEnabled = hadPopup ?? true;
    };
  }, [ready, pickEnabled]);

  // 4) Calendar Challenge: outline the guessed tower.
  useEffect(() => {
    const d = sceneData.current;
    if (!ready || !d) return;
    d.guessLayer.removeAll();
    if (guessTowerId === null || guessTowerId === undefined) return;
    const bearing = d.bearings.find((b) => String(bearingId(b)) === String(guessTowerId));
    if (!bearing?.geometry) return;
    d.guessLayer.add(
      new Graphic({
        geometry: bearing.geometry,
        symbol: {
          type: "simple-fill",
          color: [255, 0, 255, 0.3],
          outline: { color: [255, 0, 255, 1], width: 3 },
        },
        attributes: { towerId: guessTowerId },
      })
    );
  }, [ready, guessTowerId]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <arcgis-scene ref={sceneRef} basemap="satellite" ground="world-elevation" style={{ width: "100%", height: "100%" }}>
        <arcgis-zoom position="top-left"></arcgis-zoom>
      </arcgis-scene>
      {pickEnabled && (
        <div style={{ position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)", padding: "6px 12px", background: "rgba(176,0,176,0.9)", color: "white", fontSize: 13, borderRadius: 6 }}>
          Calendar Challenge: click a tower to make your guess (magenta = your guess, cyan = simulated result)
        </div>
      )}
      <div style={{ position: "absolute", bottom: 16, left: 16, maxWidth: 360, padding: 12, background: "rgba(0,0,0,0.75)", color: "white", fontSize: 13, borderRadius: 6 }}>
        <strong>PRELIMINARY</strong><br />
        Towers: imagery-derived (INFERRED). Observer: digitized from Ghezzi &amp; Ruggles 2007 Fig. 2, plan georeferenced with 3 ridge control points (INFERRED, &plusmn;tens of m).
        Dashed line: selected date, modern calculation and modern terrain (SIMULATED). Shaded corridor: assumed observer error (ASSUMPTION). Not archaeological proof.
      </div>
    </div>
  );
}

export default SunTraceScene;
