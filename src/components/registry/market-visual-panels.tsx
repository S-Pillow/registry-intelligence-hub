"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  buildMarketConcentrationVisual,
  buildMarketHistoryVisual,
  buildMarketMovementVisual,
} from "@/lib/registry-market-visual";
import {
  formatGrowthRatio,
  formatInteger,
  type RegistryMarketDetailModel,
  type RegistryMarketOverviewModel,
} from "@/lib/market-baseline-ui";
import type { ProductPresentation } from "@/lib/presentation-mode";
import { withRehearsalPresentation } from "@/lib/presentation-mode";
import "@/components/registry/rih-vi05.css";

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

export function MarketOverviewVisualPanels({
  model,
  presentation = "pre-reveal",
}: {
  model: RegistryMarketOverviewModel;
  presentation?: ProductPresentation;
}) {
  const [motionReady, setMotionReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const concentration = buildMarketConcentrationVisual(model);
  const movement = buildMarketMovementVisual(model, 10);
  const maxDomains = Math.max(1, ...concentration.ranked.slice(0, 12).map((r) => r.totalDomains));

  return (
    <div
      className="rih-vi05 space-y-6"
      data-testid="market-visual-panels"
      data-motion={motionReady ? "ready" : "pending"}
    >
      <header className="rih-vi05-hero px-5 py-6 sm:px-7" data-testid="market-visual-hero">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ef0d2]">
          Registry Market research
        </p>
        <h2 className="rih-vi05-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
          Where is reported registration volume concentrated?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#d7ebe4]/95">
          Period-specific ICANN Monthly Registry Reports — not a live market feed. Missing reports
          are unavailable, not zero domains.
        </p>
        {concentration.status === "available" ? (
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Reporting period
              </dt>
              <dd className="mt-1 text-lg font-semibold text-white">
                {concentration.reportingPeriodLabel}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Reports available / missing
              </dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold text-white">
                {formatInteger(concentration.availableReportCount)} /{" "}
                {formatInteger(concentration.missingReportCount)}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#9ef0d2]/90">
                Represented reported domains
              </dt>
              <dd
                className="rih-vi05-metric mt-1 text-lg font-semibold text-white"
                data-testid="market-total-represented-domains"
              >
                {formatInteger(concentration.totalRepresentedReportedDomains)}
              </dd>
            </div>
          </dl>
        ) : null}
      </header>

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="market-concentration-visual"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Reported volume concentration
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          Concentration of reported registration volume across represented TLDs — not registry
          operator ownership or global market power.
        </p>
        {concentration.status !== "available" ? (
          <p className="mt-3 text-sm text-slate-600">{concentration.reason}</p>
        ) : (
          <>
            <p className="mt-3 text-sm text-slate-800" data-testid="market-concentration-takeaway">
              Top five TLDs account for{" "}
              <strong className="rih-vi05-metric">{pct(concentration.topFiveShare)}</strong> of{" "}
              {formatInteger(concentration.totalRepresentedReportedDomains)} represented reported
              domains; top ten{" "}
              <strong className="rih-vi05-metric">{pct(concentration.topTenShare)}</strong>.
            </p>
            <ul className="mt-4 space-y-2" data-testid="market-concentration-bars">
              {concentration.ranked.slice(0, 12).map((row) => (
                <li key={row.tldAsciiLabel} className="text-xs">
                  <div className="flex justify-between gap-2">
                    <Link
                      href={withRehearsalPresentation(row.href, presentation)}
                      className="font-semibold text-[#006a56] underline-offset-2 hover:underline"
                    >
                      {row.displayLabel}
                    </Link>
                    <span className="rih-vi05-metric text-slate-700">
                      {formatInteger(row.totalDomains)} · {pct(row.shareOfRepresented)}
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-full bg-slate-100">
                    <div
                      className="rih-vi05-bar h-2.5 rounded-full bg-[#007d65]"
                      style={{ width: `${(row.totalDomains / maxDomains) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-slate-500">
              Measure: {concentration.measure}. Denominator: {concentration.denominatorLabel}. Source:{" "}
              {concentration.source}.
            </p>
          </>
        )}
      </section>

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="market-movement-visual"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Comparable-period movement
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          Percentage growth is not volume opportunity. Absolute change is approximate from reported
          MoM ratio × current base; missing periods are not interpolated.
        </p>
        {movement.status !== "available" ? (
          <p className="mt-3 text-sm text-slate-600">{movement.reason}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-xs" data-testid="market-movement-table">
              <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3">TLD</th>
                  <th className="py-2 pr-3">Reported domains</th>
                  <th className="py-2 pr-3">MoM %</th>
                  <th className="py-2">Approx. absolute Δ</th>
                </tr>
              </thead>
              <tbody>
                {movement.rows.map((row) => (
                  <tr key={row.tldAsciiLabel} className="border-b border-slate-100">
                    <td className="py-2 pr-3">
                      <Link
                        href={withRehearsalPresentation(row.href, presentation)}
                        className="font-semibold text-[#006a56] underline"
                      >
                        {row.displayLabel}
                      </Link>
                    </td>
                    <td className="rih-vi05-metric py-2 pr-3">
                      {formatInteger(row.totalDomains)}
                    </td>
                    <td className="rih-vi05-metric py-2 pr-3">
                      {formatGrowthRatio(row.monthOverMonthGrowth)}
                    </td>
                    <td className="rih-vi05-metric py-2">
                      {row.approximateAbsoluteChange == null
                        ? "—"
                        : formatInteger(row.approximateAbsoluteChange)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export function MarketDetailHistoryVisual({
  detail,
}: {
  detail: RegistryMarketDetailModel;
}) {
  const history = buildMarketHistoryVisual(detail);
  if (history.status === "unavailable") return null;

  const w = 640;
  const h = 160;
  const pad = 16;
  const points = history.points;
  const max = Math.max(1, history.maxDomains);

  return (
    <section
      className="rih-vi05 mt-6 rounded-2xl border border-slate-200/80 bg-white p-5"
      data-testid="market-history-visual"
    >
      <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
        Historical reported domain base
      </h3>
      {history.status === "insufficient" ? (
        <p className="mt-2 text-sm text-slate-600" data-testid="market-history-insufficient">
          {history.reason}
          {points.length === 1
            ? ` Single observation: ${formatInteger(points[0]!.totalDomains)} domains (${points[0]!.periodLabel}).`
            : ""}
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="mt-4 w-full"
            role="img"
            aria-label="Historical domain counts by reporting period"
            data-testid="market-history-chart"
          >
            <polyline
              fill="none"
              stroke="#007d65"
              strokeWidth="2.5"
              points={points
                .map((p, i) => {
                  const x =
                    pad + (i / Math.max(1, points.length - 1)) * (w - pad * 2);
                  const y = h - pad - (p.totalDomains / max) * (h - pad * 2);
                  return `${x},${y}`;
                })
                .join(" ")}
            />
            {points.map((p, i) => {
              const x = pad + (i / Math.max(1, points.length - 1)) * (w - pad * 2);
              const y = h - pad - (p.totalDomains / max) * (h - pad * 2);
              return <circle key={p.reportingPeriod} cx={x} cy={y} r="4" fill="#0c2233" />;
            })}
          </svg>
          <ul className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
            {points.map((p) => (
              <li key={p.reportingPeriod}>
                <span className="font-medium text-slate-800">{p.periodLabel}</span>:{" "}
                <span className="rih-vi05-metric">{formatInteger(p.totalDomains)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-2 text-[11px] text-slate-500">
        Gaps in reporting periods are not interpolated. Source: {history.source}.
      </p>
    </section>
  );
}
