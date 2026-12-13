import Link from "next/link";
import { ForecastMethodologyDisclosure } from "@/components/registry/forecast-methodology-disclosure";
import { HubStandaloneChrome } from "@/components/registry/hub-standalone-chrome";
import { ForecastScenarioBars } from "@/components/registry/forecast-scenario-bars";
import { ForecastUnknownValue } from "@/components/registry/forecast-unknown";
import {
  formatForecastOriginLabel,
  type ForecastCatalogView,
  type ForecastStringView,
} from "@/lib/forecast-publication-candidate";
import {
  isForecastRealDataCatalog,
  type ForecastRealDataCatalogView,
  type ForecastRealDataStringView,
} from "@/lib/forecast-real-data";
import { forecastOverviewHref as defaultForecastOverviewHref } from "@/lib/forecast-routes";

function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US");
}

function isRealDataRow(
  row: ForecastStringView | ForecastRealDataStringView,
): row is ForecastRealDataStringView {
  return "models" in row && "applicationIds" in row;
}

const FORECAST_MODEL_HEADING_LABELS = {
  modern: "Modern",
  historic: "Historic",
  blend: "Blend",
} as const;

export function ForecastDetailContent({
  catalog,
  row,
  experienceLabel = "Experimental forecast",
  overviewHref = defaultForecastOverviewHref(),
  companionHref,
  companionLabel,
}: {
  catalog: ForecastCatalogView | ForecastRealDataCatalogView;
  row: ForecastStringView | ForecastRealDataStringView;
  experienceLabel?: string;
  overviewHref?: string;
  companionHref?: string | null;
  companionLabel?: string;
}) {
  const real = isForecastRealDataCatalog(catalog) && isRealDataRow(row) ? row : null;

  return (
    <div className="min-h-screen bg-[#f4f7f8]" data-testid="forecast-detail-page">
      <HubStandaloneChrome
        active="Forecast"
        breadcrumb={
          <span className="border-b-2 border-[#006a56] px-2 py-2.5 text-center text-xs font-semibold leading-tight text-[#006a56] sm:px-3 sm:py-3 sm:text-left sm:text-sm">
            {row.extension}
          </span>
        }
      />

      <main className="mx-auto max-w-[960px] px-4 py-6 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#006a56]">
          {experienceLabel}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950" data-testid="forecast-detail-heading">
          {row.extension}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          These scenarios are experimental estimates, not verified registration demand or a
          prediction of application approval.
        </p>

        <section
          className="mt-5 grid gap-3 rounded border border-slate-200 bg-white p-4 sm:grid-cols-2"
          data-testid="forecast-detail-summary"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Measured matches
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-950">
              {formatCount(row.measuredDomainCount)}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Existing domains whose second-level names equal or literally end with this string.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Forecast availability
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950">
              {row.status === "estimated"
                ? "Scenarios available"
                : row.status === "demand_unavailable"
                  ? "Demand unavailable"
                  : "Scenarios not recommended"}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {row.status === "estimated"
                ? "Low / Middle / High apply the active model factors to measured demand (or the Historic cohort band)."
                : row.status === "demand_unavailable"
                  ? "No ActiveDNS measured count is available for this string; values are not fabricated as zero."
                  : "Measured matches may be shown; numeric Modern scenarios are intentionally withheld."}
            </p>
          </div>
        </section>

        <section className="mt-5 rounded border border-slate-200 bg-white p-4" data-testid="forecast-detail-scenarios">
          <h2 className="text-sm font-bold text-slate-950">
            Estimated registrations (Low / Middle / High)
            {real && row.scenarios ? ` — ${FORECAST_MODEL_HEADING_LABELS[real.activeModel]}` : ""}
          </h2>
          <div className="mt-3">
            <ForecastScenarioBars
              scenarios={row.scenarios}
              measuredDomainCount={row.measuredDomainCount}
            />
          </div>
        </section>

        {real ? (
          <section
            className="mt-5 rounded border border-slate-200 bg-white p-4"
            data-testid="forecast-detail-models"
          >
            <h2 className="text-sm font-bold text-slate-950">Historic / Modern / Blend</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(["modern", "historic", "blend"] as const).map((key) => {
                const model = real.models[key];
                return (
                  <div
                    key={key}
                    className="rounded border border-slate-100 bg-slate-50/60 p-3"
                    data-testid={`forecast-detail-model-${key}`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {key} · {model.availability}
                    </p>
                    {model.scenarios ? (
                      <p className="mt-1 text-sm tabular-nums text-slate-950">
                        {formatCount(model.scenarios.low)} / {formatCount(model.scenarios.middle)} /{" "}
                        {formatCount(model.scenarios.high)}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-slate-600">Unavailable</p>
                    )}
                    <p className="mt-2 text-xs text-slate-600">{model.rationale}</p>
                    {model.coverageNote ? (
                      <p className="mt-1 text-xs text-slate-500">{model.coverageNote}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {real.existingRegistryBase ? (
              <p className="mt-3 text-xs text-slate-600" data-testid="forecast-detail-existing-base">
                Existing registry base (MRR, not a Y+4 forecast):{" "}
                {formatCount(real.existingRegistryBase.totalDomains)} domains for .
                {real.existingRegistryBase.tldAsciiLabel} as of{" "}
                {real.existingRegistryBase.reportingPeriod}.
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="mt-5 rounded border border-slate-200 bg-white p-4 text-sm" data-testid="forecast-detail-context">
          <h2 className="text-sm font-bold text-slate-950">Application context (observed)</h2>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500">Brand designation</dt>
              <dd className="mt-0.5 text-slate-900">
                <ForecastUnknownValue value={row.brandDesignationObserved} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500">Contested</dt>
              <dd className="mt-0.5 text-slate-900">
                <ForecastUnknownValue value={row.contested} />
              </dd>
            </div>
            {real ? (
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">SCD contention</dt>
                <dd className="mt-0.5 text-slate-900">{real.scdContentionStatus ?? "unavailable"}</dd>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase text-slate-500">Source</dt>
              <dd className="mt-0.5 text-slate-800">{row.sourceDetail}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase text-slate-500">Observed origins</dt>
              <dd className="mt-0.5 text-slate-800">
                {(row.origins ?? []).length
                  ? row.origins!.map(formatForecastOriginLabel).join("; ")
                  : "Unknown"}
              </dd>
            </div>
            {real ? (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-slate-500">Applicants</dt>
                <dd className="mt-0.5 text-slate-800">
                  <ul className="space-y-1">
                    {real.applicantLegalNames.map((name, i) => (
                      <li key={name}>
                        <Link
                          href={real.applicantHrefs[i] ?? "#"}
                          className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                        >
                          {name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-xs text-slate-500">
                    Application IDs: {real.applicationIds.join(", ")}
                  </p>
                </dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-3 text-xs text-slate-600">
            Brand designation and contention metadata do not suppress measured matches. Missing
            application-export details are not a rejection or ineligibility finding.
          </p>
        </section>

        <div className="mt-5">
          <ForecastMethodologyDisclosure catalog={catalog} compact />
        </div>

        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <Link href={overviewHref} className="font-semibold text-[#006a56] underline">
            Back to forecast overview
          </Link>
          {companionHref && companionLabel ? (
            <Link
              href={companionHref}
              className="font-semibold text-[#006a56] underline"
              data-testid="forecast-detail-companion-nav"
            >
              {companionLabel}
            </Link>
          ) : null}
        </div>
      </main>
    </div>
  );
}
