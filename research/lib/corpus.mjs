// The study corpus: every review collected for every app whose collection
// finished without a failed pass.
//
// Collection stopped at each store's target (CORPUS.stopAt), so the last
// round of each store was collected only in part. Within a round apps are
// collected in rotation across categories (lib/collect.mjs), so a round
// stopped part way still covers every category evenly. Apps never reached
// have no meta file and are not in the corpus.

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { DATA, dataPath, readJson, readJsonlGz, writeJson } from "./util.mjs";

const metaFile = (app) => path.join(DATA, "raw", app.platform, `${app.id}.meta.json`);
const rowsFile = (app) => path.join(DATA, "raw", app.platform, `${app.id}.jsonl.gz`);

// An app is in the corpus when its collection finished with no failed pass.
export function completeMeta(meta) {
  return Boolean(meta) && Array.isArray(meta.passes) && !meta.passes.some((p) => p.error);
}

export function inCorpusApp(app) {
  const f = metaFile(app);
  return fs.existsSync(f) && completeMeta(readJson(f));
}

export function corpusRows(app) {
  if (!inCorpusApp(app)) return [];
  return readJsonlGz(rowsFile(app));
}

export function corpusApps() {
  return readJson(dataPath("apps.json")).apps.filter(inCorpusApp);
}

export function corpusFingerprint() {
  const h = createHash("sha1");
  for (const app of corpusApps()) {
    const rows = createHash("sha1").update(fs.readFileSync(rowsFile(app))).digest("hex");
    h.update(`${app.platform}:${app.id}:${readJson(metaFile(app)).kept}:${rows}\n`);
  }
  return h.digest("hex");
}

export function stampCorpus(stage, fingerprint) {
  const file = dataPath("manifest.json");
  writeJson(file, { ...readJson(file, {}), [stage]: fingerprint });
}

export function requireCurrentCorpus(stages) {
  const stamps = readJson(dataPath("manifest.json"), {});
  const now = corpusFingerprint();
  for (const [stage, script] of Object.entries(stages)) {
    if (!stamps[stage]) throw new Error(`data/manifest.json has no stamp for ${stage}: run ${script}`);
    if (stamps[stage] !== now) throw new Error(`${stage} was built from a different corpus than the one on disk now: run ${script} again`);
  }
}
