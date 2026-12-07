#!/usr/bin/env node
/**
 * RIH-FCAST-METHOD-02A — read-only Adjusted V2 vs production Modern comparison.
 * Writes local/ignored artifacts under .data/ and a methodology markdown under docs/.
 * Does not mutate real-data-v1 or production selectors.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildAdjustedDemandV2ComparisonReport,
  formatAdjustedV2ComparisonMarkdown,
} from "@/lib/forecast-adjusted-demand-v2";
import { loadForecastRealDataCatalog } from "@/lib/forecast-real-data-server";

async function main() {
  const cwd = process.cwd();
  const loaded = await loadForecastRealDataCatalog({ cwd });
  if (loaded.status !== "ok") {
    throw new Error(`Unable to load real-data catalog: ${loaded.reason}`);
  }

  const report = buildAdjustedDemandV2ComparisonReport(loaded.catalog);
  const markdown = formatAdjustedV2ComparisonMarkdown(report);

  const dataDir = path.join(cwd, ".data/registration-forecast/method-02a");
  const docsDir = path.join(cwd, "docs/registration-forecast-method-02a");
  await mkdir(dataDir, { recursive: true });
  await mkdir(docsDir, { recursive: true });

  await writeFile(
    path.join(dataDir, "adjusted-v2-comparison.json"),
    `${JSON.stringify(report, null, 2)}\n`,
    "utf8",
  );
  await writeFile(path.join(docsDir, "COMPARISON.md"), markdown, "utf8");

  console.log(
    JSON.stringify(
      {
        ok: true,
        selectedCurrent: loaded.catalog.applicationCoverage.selectedCurrentStringCount,
        focusRows: report.focus.length,
        topRows: report.topByAdjustedMiddle.length,
        markdown: "docs/registration-forecast-method-02a/COMPARISON.md",
        json: ".data/registration-forecast/method-02a/adjusted-v2-comparison.json",
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
