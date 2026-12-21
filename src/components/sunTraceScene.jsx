import { useEffect, useRef } from "react";
import "@arcgis/map-components/components/arcgis-scene";
import "@arcgis/map-components/components/arcgis-zoom";
import GeoJSONLayer from "@arcgis/core/layers/GeoJSONLayer.js";
import { runSolarSelfCheck } from "../lib/selfCheck.js";

const DATA = import.meta.env.BASE_URL + "data/";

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
    title: "Solstice sunrise sightlines (SIMULATED)",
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

  return { towers, observer, layers: [reference, towers, sightlines, observer] };
}

function SunTraceScene() {
  const sceneRef = useRef(null);

  useEffect(() => {
    const el = sceneRef.current;
    if (!el) return;

    const addLayers = async () => {
      const view = el.view;
      if (!view || !el.map || el.map.findLayerById("towers")) return;
      const { towers, observer, layers } = makeLayers();
      el.map.addMany(layers);
      try {
        await Promise.all([towers.load(), observer.load()]);
        await view.goTo({ target: towers.fullExtent.clone().expand(3), tilt: 65 });
        if (import.meta.env.DEV) {
          runSolarSelfCheck({ observerLayer: observer, towersLayer: towers });
        }
      } catch (err) {
        console.error("SunTrace layer load failed:", err);
      }
    };

    el.addEventListener("arcgisViewReadyChange", addLayers);
    if (el.view?.ready) addLayers();
    return () => el.removeEventListener("arcgisViewReadyChange", addLayers);
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <arcgis-scene ref={sceneRef} basemap="satellite" ground="world-elevation" style={{ width: "100%", height: "100%" }}>
        <arcgis-zoom position="top-left"></arcgis-zoom>
      </arcgis-scene>
      <div style={{ position: "absolute", bottom: 16, left: 16, maxWidth: 360, padding: 12, background: "rgba(0,0,0,0.75)", color: "white", fontSize: 13, borderRadius: 6 }}>
        <strong>PRELIMINARY proof of concept</strong><br />
        Towers: imagery-derived (INFERRED). Observer: digitized from Ghezzi &amp; Ruggles 2007 Fig. 2, plan georeferenced with 3 ridge control points (INFERRED, ±tens of m).
        Sunrise lines: modern calculation, flat horizon (SIMULATED). Not archaeological proof.
      </div>
    </div>
  );
}

export default SunTraceScene;