import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { FORECAST_HISTORIC_COHORT_LABELS } from "../src/lib/forecast-historic-cohort";
import { buildForecastUnits } from "../src/lib/registration-forecast";
import { runSuffixDemandCounter } from "../src/suffix-demand-counter/counter";

async function main() {
  const doc = JSON.parse(
    readFileSync(".data/reveal-2026/browser/applications-browser-v2.json", "utf8"),
  );
  const units = buildForecastUnits(doc);
  const labels = [
    ...new Set([...units.map((u) => u.stringLabel), ...FORECAST_HISTORIC_COHORT_LABELS]),
  ].sort();
  console.log("candidate labels", labels.length);

  const outPath = ".data/suffix-demand/rih-fcast-data-02-2026-11-07-demand-panel-com-aggregate.json";
  const result = await runSuffixDemandCounter({
    inputDir: ".data/suffix-demand/activedns-2026-11",
    manifestPath: ".data/suffix-demand/activedns-2026-11/demand-panel-com.manifest.json",
    outputPath: outPath,
    candidateMode: "example-list",
    candidates: labels,
    requireMidPanel: false,
    requireForecastDemandPanel: true,
  });
  if (!result.ok) {
    console.error(result.failure);
    process.exit(1);
  }
  const raw = readFileSync(outPath);
  const sha = createHash("sha256").update(raw).digest("hex");
  const pin = {
    relativePath: outPath,
    sha256: sha,
    snapshotDate: result.aggregate.snapshotDate,
    referencePanelTlds: result.aggregate.referencePanelTlds,
    stringCount: result.aggregate.strings.length,
    manifestId: "activedns-demand-panel-com-2026-11-07",
    acceptedAt: new Date().toISOString(),
  };
  mkdirSync(".data/registration-forecast", { recursive: true });
  writeFileSync(
    ".data/registration-forecast/data-02-activedns-aggregate.pin.json",
    `${JSON.stringify(pin, null, 2)}\n`,
  );
  console.log(JSON.stringify(pin, null, 2));
  const sample = ["ace", "xyz", "club", "ion", "master"].map((l) => {
    const row = result.aggregate.strings.find((s) => s.stringLabel === l);
    return { l, count: row?.domainCount ?? null };
  });
  console.log("sample", sample);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
