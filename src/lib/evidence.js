// src/lib/evidence.js
// Evidence registry + attribute summary for the "Evidence and sources" panel.
// Labels follow the handoff rules: DOCUMENTED | INFERRED | SIMULATED | ASSUMPTION (and others).

export const EVIDENCE_LAYERS = [
  {
    id: "reference",
    name: "UNESCO site reference",
    label: "DOCUMENTED",
    description: "Reference location of the Chankillo site (yellow point).",
    fallbackSource: null,
  },
  {
    id: "towers",
    name: "Thirteen Towers",
    label: "INFERRED",
    description: "Footprints traced from satellite imagery in ArcGIS Pro. Not surveyed.",
    fallbackSource: "Imagery-traced in ArcGIS Pro (no published source attribute in the data).",
  },
  {
    id: "observer",
    name: "Western Observing Point",
    label: "INFERRED",
    description:
      "Digitized from a published plan georeferenced with 3 ridge control points. Accuracy away from the ridge is unverified (estimated tens of metres).",
    fallbackSource: "Ghezzi & Ruggles 2007, Fig. 2 (plan georeferenced with 3 ridge control points).",
  },
  {
    id: "sightlines",
    name: "Solstice sightlines (static)",
    label: "SIMULATED",
    description: "June and December solstice sunrise lines from the ArcGIS Pro alignment analysis.",
    fallbackSource: "ArcGIS Pro alignment analysis using a modern sky calculation.",
  },
  {
    id: "live",
    name: "Selected-date sightline and terrain horizon",
    label: "SIMULATED",
    description:
      "Dashed line and result block for the chosen date. Modern sun calculation; horizon taken from a modern elevation model.",
    fallbackSource: "Modern sky model + modern elevation model (scene ground elevation).",
  },
  {
    id: "uncertainty",
    name: "Observer-uncertainty corridor",
    label: "ASSUMPTION",
    description:
      "Corridor around the sun line, sized by the observer uncertainty set in this panel. A user assumption, not a measurement.",
    fallbackSource: "User-set observer error (Settings).",
  },
];

const FIELDS = { evidence: "Evidence_Type", accuracy: "Accuracy_Status", source: "Source" };

// Merge spelling variants such as "Source World Imagery; ..." and "World Imagery; ...".
const normalize = (v) => String(v).trim().replace(/^source[:\s]+/i, "").trim();

function distinct(features, field) {
  const seen = new Map();
  for (const f of features) {
    const v = f.attributes?.[field];
    if (v === undefined || v === null || String(v).trim() === "") continue;
    const clean = normalize(v);
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) seen.set(key, clean);
  }
  return [...seen.values()];
}

export function summarizeAttributes(features) {
  return {
    count: features.length,
    evidence: distinct(features, FIELDS.evidence),
    accuracy: distinct(features, FIELDS.accuracy),
    source: distinct(features, FIELDS.source),
  };
}

async function queryAttributes(layer) {
  await layer.load();
  const query = layer.createQuery();
  query.where = "1=1";
  query.outFields = ["*"];
  query.returnGeometry = false;
  const { features } = await layer.queryFeatures(query);
  return features;
}

/** layersById: { reference, towers, observer, sightlines } -> { [id]: summary | { error } } */
export async function loadEvidenceSummary(layersById) {
  const summary = {};
  await Promise.all(
    Object.entries(layersById).map(async ([id, layer]) => {
      try {
        summary[id] = summarizeAttributes(await queryAttributes(layer));
      } catch (err) {
        console.warn(`SunTrace: could not read attributes for ${id}`, err);
        summary[id] = { error: err.message || String(err) };
      }
    })
  );
  return summary;
}