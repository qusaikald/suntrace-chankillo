import "@arcgis/map-components/components/arcgis-scene";
import "@arcgis/map-components/components/arcgis-zoom";

function SunTraceScene() {
  return (
    <arcgis-scene
      basemap="satellite"
      ground="world-elevation"
      style={{ width: "100%", height: "100%" }}
    >
      <arcgis-zoom position="top-left"></arcgis-zoom>
    </arcgis-scene>
  );
}

export default SunTraceScene;