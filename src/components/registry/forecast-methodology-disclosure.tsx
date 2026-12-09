import type { ForecastCatalogView } from "@/lib/forecast-publication-candidate";

/** Display conversion factors at ~3 decimal places (avoid long floats). */
export function formatForecastConversionFactor(value: number): string {
  return value.toFixed(3);
}

export function formatForecastSnapshotDateLabel(snapshotDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(snapshotDate);
  if (!match) return snapshotDate;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ForecastMethodologyDisclosure({
  catalog,
  compact = false,
}: {
  catalog: Pick<
    ForecastCatalogView,
    | "methodologySummary"
    | "disclaimer"
    | "snapshotDate"
    | "referencePanelTlds"
    | "sourceUrl"
    | "attribution"
    | "conversionFactors"
  >;
  compact?: boolean;
}) {
  const panel = catalog.referencePanelTlds.map((t) => `.${t}`).join(", ");
  const includesCom = catalog.referencePanelTlds.some(
    (t) => t.replace(/^\.+/, "").toLowerCase() === "com",
  );
  const factors = `${formatForecastConversionFactor(catalog.conversionFactors.conservative)} / ${formatForecastConversionFactor(catalog.conversionFactors.expected)} / ${formatForecastConversionFactor(catalog.conversionFactors.optimistic)}`;
  const snapshotLabel = formatForecastSnapshotDateLabel(catalog.snapshotDate);

  return (
    <section
      className={`rounded border border-amber-200 bg-amber-50/70 text-sm text-slate-800 ${
        compact ? "space-y-2 p-3" : "space-y-3 p-4"
      }`}
      data-testid="forecast-methodology-disclosure"
    >
      <h2 className="text-sm font-bold text-slate-950">How to read these numbers</h2>
      <p>
        <strong>Measured ActiveDNS observations</strong> count existing domains whose second-level
        names equal or literally end with the proposed extension string on the reference panel.{" "}
        <strong>Modeled registration estimates</strong> apply experimental Low / Middle / High
        conversion factors ({factors}) to that measured count for an approximately four-year
        horizon. Estimates are not statistically validated market predictions.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-xs sm:text-sm">
        <li>
          Source: ActiveDNS —{" "}
          <a
            className="font-medium text-[#006a56] underline"
            href={catalog.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            https://activedns.net/
          </a>
        </li>
        <li>
          Snapshot date: {snapshotLabel} ({catalog.snapshotDate})
        </li>
        <li data-testid="forecast-methodology-reference-panel">
          Reference panel TLDs: {panel}
          {includesCom
            ? " — includes .com alongside the other listed TLDs"
            : null}
        </li>
        <li>
          Common word endings can produce many literal matches without establishing registration
          intent
        </li>
      </ul>
      <details className="text-xs text-slate-600" data-testid="forecast-methodology-details">
        <summary className="cursor-pointer font-semibold text-slate-800">
          Methodology and limitations
        </summary>
        <div className="mt-2 space-y-2">
          <p>{catalog.methodologySummary}</p>
          {!compact ? <p>{catalog.disclaimer}</p> : null}
          <p>{catalog.attribution}</p>
        </div>
      </details>
    </section>
  );
}
