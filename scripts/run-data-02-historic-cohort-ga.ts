/**
 * Recalculate Historic Y≈4 cohort using curated GA anchors (not first MRR).
 */
import { acquireHistoricYearFourCohort } from "../src/lib/forecast-historic-cohort";

async function main() {
  const doc = await acquireHistoricYearFourCohort({ write: true });
  console.log(
    JSON.stringify(
      {
        kind: doc.kind,
        included: doc.summary.includedCount,
        skipped: doc.summary.skippedCount,
        band: {
          low: doc.summary.low,
          middle: doc.summary.middle,
          high: doc.summary.high,
        },
        app: doc.included.find((m) => m.tldAsciiLabel === "app") ?? null,
        icu: doc.included.find((m) => m.tldAsciiLabel === "icu") ?? null,
        skippedLabels: doc.skipped.map((s) => ({
          label: s.tldAsciiLabel,
          reason: s.reason.slice(0, 160),
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
