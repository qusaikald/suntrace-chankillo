import { useEffect, useRef, useState } from "react";
import "@arcgis/map-components/components/arcgis-scene";
import "@arcgis/map-components/components/arcgis-zoom";
import GeoJSONLayer from "@arcgis/core/layers/GeoJSONLayer.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import Graphic from "@arcgis/core/Graphic.js";
import Polyline from "@arcgis/core/geometry/Polyline.js";
import { ensureAlignmentEngine, towerBearings } from "../lib/alignment.js";
import { runAnalysis, sightlineEnd } from "../lib/analysis.js";
import { runSolarSelfCheck } from "../lib/selfCheck.js";

const DATA = import.meta.env.BASE_URL + "data/";
const EVENT_COLORS = { sunrise: [255, 215, 0], sunset: [255, 99, 71] };

function makeLayers() {
  const towers = new GeoJSONLayer({
    id: "towers",
    url: DATA + "Chankillo_Towers.geojson",
    title: "Thirteen Towers (INFERRED)",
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
    popupTemplate: { title: "{Event}", content: "Azimuth: {Azimuth_deg}°<br>Evidence: {Evidence_Type}<br>{Notes}" },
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
    popupTemplate: { title: "{Site_Name}", content: "Source: {Source}<br>{Notes}" },
  });

  const live = new GraphicsLayer({
    id: "live-sightline",
    title: "Selected-date sightline (SIMULATED)",
    elevationInfo: { mode: "on-the-ground" },
  });

  return { towers, sightlines, observer, live, layers: [reference, towers, sightlines, live, observer] };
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

function SunTraceScene({ settings, onAnalysis, onStatus }) {
  const sceneRef = useRef(null);
  const sceneData = useRef(null); // { view, layers, observerPoint, bearings, towersView, highlight }
  const [ready, setReady] = useState(false);

  // 1) Build the scene once: layers, camera, observer + tower bearings (SDK operators).
  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return undefined;

    const init = async () => {
      const view = el.view;
      if (!view || !el.map || el.map.findLayerById("towers")) return;
      const built = makeLayers();
      el.map.addMany(built.layers);
      try {
        await Promise.all([built.towers.load(), built.observer.load(), ensureAlignmentEngine()]);
        const [obsFeatures, towerFeatures] = await Promise.all([queryAll(built.observer), queryAll(built.towers)]);
        const observerPoint = obsFeatures.find((g) => g.geometry?.type === "point")?.geometry;
        if (!observerPoint) throw new Error("No observer point found.");
        const bearings = towerBearings(observerPoint, towerFeatures).map((b, i) => ({
          ...b,
          objectId: towerFeatures.find((f) => f.attributes === b.attributes)?.getObjectId?.() ?? b.attributes[built.towers.objectIdField] ?? i,
        }));
        const towersView = await view.whenLayerView(built.towers);
        sceneData.current = {
          view,
          ...built,
          observerPoint,
          observer: { lat: observerPoint.latitude ?? observerPoint.y, lon: observerPoint.longitude ?? observerPoint.x },
          bearings,
          towersView,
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

  // 2) Recompute and redraw whenever the settings change.
  useEffect(() => {
    const d = sceneData.current;
    if (!ready || !d) return;

    d.sightlines.visible = settings.showStatic;
    const result = runAnalysis(settings, d.observer, d.bearings);
    onAnalysis?.(result);

    d.live.removeAll();
    d.highlight?.remove();
    d.highlight = null;
    if (!result.ok) return;

    const end = sightlineEnd(d.observerPoint, result.event.azimuthDeg);
    d.live.add(
      new Graphic({
        geometry: new Polyline({ paths: [[[d.observer.lon, d.observer.lat], [end.lon, end.lat]]], spatialReference: { wkid: 4326 } }),
        symbol: { type: "simple-line", color: EVENT_COLORS[settings.event], width: 4, style: "short-dash" },
        attributes: { azimuth: result.event.azimuthDeg },
      })
    );
    if (result.applicable) d.highlight = d.towersView.highlight(result.comparison.nearest.objectId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, settings]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <arcgis-scene ref={sceneRef} basemap="satellite" ground="world-elevation" style={{ width: "100%", height: "100%" }}>
        <arcgis-zoom position="top-left"></arcgis-zoom>
      </arcgis-scene>
      <div style={{ position: "absolute", bottom: 16, left: 16, maxWidth: 360, padding: 12, background: "rgba(0,0,0,0.75)", color: "white", fontSize: 13, borderRadius: 6 }}>
        <strong>PRELIMINARY</strong><br />
        Towers: imagery-derived (INFERRED). Observer: digitized from Ghezzi &amp; Ruggles 2007 Fig. 2, plan georeferenced with 3 ridge control points (INFERRED, ±tens of m).
        Dashed line: selected date, modern calculation (SIMULATED). Not archaeological proof.
      </div>
    </div>
  );
}

export default SunTraceScene;