"use client";

import {
  FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS,
  type ForecastAdjustedV2Row,
} from "@/lib/forecast-adjusted-demand-v2";

function formatCount(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toLocaleString("en-US");
}

function pct(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

/**
 * Connected calculation visualization: observed → assumed relevance → adjusted demand →
 * planning factor → experimental four-year DUM scenario.
 * Values come from the accepted Adjusted V2 model (no alternate engine).
 */
export function ForecastCalculationFlow({
  row,
  autoPlay = true,
}: {
  row: ForecastAdjustedV2Row;
  autoPlay?: boolean;
}) {
  const raw = row.measuredDomainCount;
  const purityMid = row.purityRates.middle;
  const adjustedMid = row.adjustedDemand?.middle ?? null;
  const shelfMid = FORECAST_ADJUSTED_V2_SHELF_MULTIPLIERS.middle;
  const dumMid = row.estimatedDum?.middle ?? null;
  const unavailable = row.estimatedDum == null || raw == null;

  return (
    <section
      className={`forecast-calc-flow ${autoPlay ? "forecast-calc-flow--animate" : ""}`}
      data-testid="forecast-calculation-flow"
      aria-labelledby="forecast-calc-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7eb8a6]">
            Worked calculation
          </p>
          <h2
            id="forecast-calc-heading"
            className="mt-1 font-[family-name:var(--font-forecast-display)] text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            How {row.extension} becomes a scenario
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-300">
          Measured evidence and planning assumptions stay visually distinct. The final figure is an
          experimental registration scenario — not an expected commercial outcome.
        </p>
      </div>

      {unavailable ? (
        <div
          className="mt-6 rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-200"
          role="status"
          data-testid="forecast-calculation-unavailable"
        >
          {raw == null
            ? "No ActiveDNS measured match count is available for this string, so the calculation cannot be shown."
            : `Measured matches (${formatCount(raw)}) are retained, but conversion to four-year scenarios is not recommended for this string (${row.statusNote}).`}
        </div>
      ) : (
        <ol className="forecast-calc-steps mt-8 grid gap-0 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch">
          <CalcStep
            step={1}
            kind="measured"
            label="Observed input"
            value={formatCount(raw)}
            unit="raw matches"
            detail={`ActiveDNS domains ending in “${row.stringLabel}”, including potentially accidental matches.`}
          />
          <CalcOperator symbol="×" caption={`${pct(purityMid)} assumed relevance`} />
          <CalcStep
            step={2}
            kind="assumption"
            label="Assumed relevance"
            value={pct(purityMid)}
            unit={row.purityProfileLabel}
            detail="Planning assumption for the share of matches that may relate to demand — not individually measured purity."
          />
          <CalcOperator symbol="=" caption="adjusted demand" />
          <CalcStep
            step={3}
            kind="derived"
            label="Modeled relevant matches"
            value={formatCount(adjustedMid)}
            unit="adjusted demand (mid)"
            detail="Raw matches × assumed relevance. Still not registrations."
          />
          <CalcOperator symbol="×" caption={`${pct(shelfMid)} planning factor`} />
          <CalcStep
            step={4}
            kind="assumption"
            label="External planning factor"
            value={pct(shelfMid)}
            unit="shelf multiplier (mid)"
            detail="External Toyroom shelf-class reference for ordinary registrar distribution — not a measured conversion rate."
          />
          <CalcOperator symbol="=" caption="scenario" />
          <CalcStep
            step={5}
            kind="scenario"
            label="Experimental scenario"
            value={formatCount(dumMid)}
            unit="~4-year DUM (middle)"
            detail="Domains under management scenario for a four-year horizon. Experimental — not validated predictions or award probability."
          />
        </ol>
      )}

      <p className="mt-5 text-xs text-slate-400" data-testid="forecast-calculation-source">
        Source: Adjusted V2 model · measure: middle band · units: domain counts and planning rates ·
        string: {row.extension}
      </p>
    </section>
  );
}

function CalcOperator({ symbol, caption }: { symbol: string; caption: string }) {
  return (
    <li
      className="forecast-calc-op flex items-center justify-center gap-2 py-3 text-center lg:flex-col lg:px-1"
      aria-hidden
    >
      <span className="font-mono text-2xl font-semibold text-[#72dfb4]">{symbol}</span>
      <span className="hidden text-[10px] uppercase tracking-wide text-slate-500 lg:block">
        {caption}
      </span>
    </li>
  );
}

function CalcStep({
  step,
  kind,
  label,
  value,
  unit,
  detail,
}: {
  step: number;
  kind: "measured" | "assumption" | "derived" | "scenario";
  label: string;
  value: string;
  unit: string;
  detail: string;
}) {
  const tone =
    kind === "measured"
      ? "border-[#3d8f7a]/60 bg-[#14352c]"
      : kind === "assumption"
        ? "border-amber-400/35 bg-[#2a2418]"
        : kind === "scenario"
          ? "border-[#72dfb4]/70 bg-[#0f3d33] ring-1 ring-[#72dfb4]/30"
          : "border-white/15 bg-white/5";

  return (
    <li
      className={`forecast-calc-step rounded-xl border px-4 py-4 ${tone}`}
      data-calc-step={step}
      data-calc-kind={kind}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
        {step}. {label}
      </p>
      <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white sm:text-3xl">
        {value}
      </p>
      <p className="mt-1 text-xs font-medium text-[#9fd9c4]">{unit}</p>
      <p className="mt-2 text-xs leading-5 text-slate-300">{detail}</p>
    </li>
  );
}
