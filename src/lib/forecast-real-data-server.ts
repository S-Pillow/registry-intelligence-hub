/**
 * Server-only loader for RIH-FCAST-DATA-01 real-data forecast catalog.
 * Reads SCD applications + ActiveDNS aggregate + optional MRR publication.
 * Never writes or overwrites the production forecast release artifact.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  buildForecastRealDataCatalog,
  measuredMapFromAggregateStrings,
  unavailableHistoricMrrLookup,
  type ForecastRealDataCatalogView,
  type HistoricMrrLookup,
} from "@/lib/forecast-real-data";
import { BROWSER_V2_ARTIFACT_RELATIVE_PATH } from "@/lib/registry-browser-v2-delivery";
import {
  isBrowserApplicationPayloadDocumentV2,
  type RegistryApplicationsDocumentV2,
} from "@/lib/registry-applications-document-v2";
import { loadCurrentPublicationPointer, loadPublicationIndex, loadTldShard } from "@/market-baseline-publication/load";

export const FORECAST_ACTIVEDNS_AGGREGATE_RELATIVE_PATH =
  ".data/suffix-demand/rih-fcast-04b-2026-11-07-observed-aggregate.json";

const HISTORIC_LIMITATION =
  "Approximate fourth-year Historic model unavailable: the governing ICANN MRR market-baseline publication currently exposes at most ~24 months of recent reporting periods (2024-07..2026-06), which is not adequate post-delegation depth for a reproducible ~year-four registration benchmark. Existing registry bases for exact-label overlaps are shown as context only — not as Y+4 forecasts. Missing Historic evidence is not replaced with zero or fabricated series.";

export type LoadForecastRealDataResult =
  | { status: "ok"; catalog: ForecastRealDataCatalogView }
  | { status: "unavailable"; reason: string };

function sha256Hex(buf: Buffer | string): string {
  return createHash("sha256").update(buf).digest("hex");
}

function isMissingFileError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as NodeJS.ErrnoException).code === "ENOENT"
  );
}

async function loadApplicationsDocument(cwd: string): Promise<RegistryApplicationsDocumentV2> {
  const absolute = path.resolve(cwd, BROWSER_V2_ARTIFACT_RELATIVE_PATH);
  const raw = await readFile(absolute);
  const parsed = JSON.parse(raw.toString("utf8")) as unknown;
  if (!isBrowserApplicationPayloadDocumentV2(parsed)) {
    throw new Error("Applications browser payload is not registry-browser-applications/2.0.0");
  }
  return parsed;
}

type AggregateDoc = {
  snapshotDate?: string;
  sourceName?: string;
  sourceUrl?: string;
  attribution?: string;
  referencePanelTlds?: string[];
  strings?: Array<{ stringLabel: string; domainCount: number }>;
};

async function loadActiveDnsAggregate(
  cwd: string,
): Promise<{ doc: AggregateDoc; sha256: string; absolutePath: string }> {
  const absolutePath = path.resolve(cwd, FORECAST_ACTIVEDNS_AGGREGATE_RELATIVE_PATH);
  const raw = await readFile(absolutePath);
  const doc = JSON.parse(raw.toString("utf8")) as AggregateDoc;
  if (!Array.isArray(doc.strings)) {
    throw new Error("ActiveDNS aggregate missing strings[]");
  }
  return { doc, sha256: sha256Hex(raw), absolutePath };
}

/**
 * Load Historic MRR lookup: existing bases for overlaps; yearFour map stays empty
 * until a deeper archive is steward-approved.
 */
export async function loadHistoricMrrLookup(cwd: string): Promise<HistoricMrrLookup> {
  try {
    const pointer = await loadCurrentPublicationPointer(cwd);
    if (!pointer) {
      return unavailableHistoricMrrLookup({
        sourceReportingPeriod: "unknown",
        asOfDate: "unknown",
        limitation: HISTORIC_LIMITATION + " (market-baseline publication pointer missing)",
      });
    }
    const index = await loadPublicationIndex(pointer.publicationContentSha256, cwd);
    const sourceReportingPeriod =
      index.semantic.sourceReportingPeriod ??
      index.semantic.coverage.sourceReportingPeriod ??
      pointer.sourceReportingPeriod ??
      "unknown";
    const asOfDate = index.asOfDate ?? pointer.asOfDate ?? "unknown";

    return unavailableHistoricMrrLookup({
      sourceReportingPeriod,
      asOfDate,
      existingBaseByLabel: new Map(),
      limitation: HISTORIC_LIMITATION,
    });
  } catch (err) {
    return unavailableHistoricMrrLookup({
      sourceReportingPeriod: "unknown",
      asOfDate: "unknown",
      limitation: `${HISTORIC_LIMITATION} (MRR load error: ${
        err instanceof Error ? err.message : String(err)
      })`,
    });
  }
}

/**
 * Optionally attach existing registry bases for exact SCD∩MRR overlaps.
 * Loads only the overlapping shards (bounded by overlap size).
 */
export async function attachExistingRegistryBases(options: {
  cwd: string;
  labels: readonly string[];
  historic: HistoricMrrLookup;
}): Promise<HistoricMrrLookup> {
  const { cwd, labels, historic } = options;
  try {
    const pointer = await loadCurrentPublicationPointer(cwd);
    if (!pointer) return historic;
    const index = await loadPublicationIndex(pointer.publicationContentSha256, cwd);
    const digest = new Map(
      index.semantic.tldShards.map((e) => [e.tldAsciiLabel.toLowerCase(), e] as const),
    );
    const existing = new Map(historic.existingBaseByLabel);
    const period =
      index.semantic.sourceReportingPeriod ??
      index.semantic.coverage.sourceReportingPeriod ??
      pointer.sourceReportingPeriod;

    for (const label of labels) {
      const key = label.toLowerCase();
      if (!digest.has(key) || existing.has(key)) continue;
      const shard = await loadTldShard(pointer.publicationContentSha256, key, cwd);
      const fact = shard.periods?.[period];
      if (fact?.availability === "AVAILABLE" && Number.isFinite(fact.totalDomains)) {
        existing.set(key, { totalDomains: fact.totalDomains, reportingPeriod: period });
      }
    }

    return {
      ...historic,
      existingBaseByLabel: existing,
    };
  } catch {
    return historic;
  }
}

export async function loadForecastRealDataCatalog(options?: {
  cwd?: string;
}): Promise<LoadForecastRealDataResult> {
  const cwd = options?.cwd ?? process.cwd();

  let document: RegistryApplicationsDocumentV2;
  try {
    document = await loadApplicationsDocument(cwd);
  } catch (err) {
    return {
      status: "unavailable",
      reason: err instanceof Error ? err.message : String(err),
    };
  }

  if (!document.snapshotId.includes("string-confirmation")) {
    return {
      status: "unavailable",
      reason: `Applications snapshot is not String Confirmation Day (${document.snapshotId})`,
    };
  }

  let aggregate: { doc: AggregateDoc; sha256: string };
  try {
    aggregate = await loadActiveDnsAggregate(cwd);
  } catch (err) {
    if (isMissingFileError(err)) {
      return {
        status: "unavailable",
        reason: "ActiveDNS observed aggregate missing",
      };
    }
    return {
      status: "unavailable",
      reason: err instanceof Error ? err.message : String(err),
    };
  }

  const measuredByLabel = measuredMapFromAggregateStrings(
    (aggregate.doc.strings ?? []).map((s) => ({
      stringLabel: s.stringLabel,
      domainCount: s.domainCount,
    })),
  );

  let historic = await loadHistoricMrrLookup(cwd);
  // Bound overlap join: only labels present in both measured map keys we care about
  // are requested after units are known — build catalog first without bases, then
  // rebuild once with overlaps. Cheaper: collect candidate labels from measured ∩ digest
  // inside attach using document units via a first pass.
  const { buildForecastUnits } = await import("@/lib/registration-forecast");
  const unitLabels = buildForecastUnits(document).map((u) => u.stringLabel);
  historic = await attachExistingRegistryBases({ cwd, labels: unitLabels, historic });

  const catalog = buildForecastRealDataCatalog({
    document,
    measuredByLabel,
    measuredDemandSourceId: aggregate.sha256,
    activednsSnapshotDate: aggregate.doc.snapshotDate ?? "2026-11-07",
    referencePanelTlds: aggregate.doc.referencePanelTlds ?? ["net", "org", "info", "biz", "app", "dev"],
    sourceName: aggregate.doc.sourceName ?? "ActiveDNS",
    sourceUrl: aggregate.doc.sourceUrl ?? "https://activedns.net/",
    attribution:
      aggregate.doc.attribution ??
      "Domain list provided by ActiveDNS — https://activedns.net/. Derived aggregate suffix-demand counts only; raw lists are not redistributed.",
    historic,
  });

  return { status: "ok", catalog };
}
