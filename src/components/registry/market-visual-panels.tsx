"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  buildMarketConcentrationVisual,
  buildMarketHistoryVisual,
  buildMarketMovementVisual,
  monthIndexToReportingPeriod,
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

function shortPeriodLabel(period: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  if (!m) return period;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[Number(m[2]) - 1] ?? m[2]} ${m[1].slice(2)}`;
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
          Percentage growth is not volume opportunity. Absolute change uses the prior-period absolute
          count when available; otherwise previous base ≈ current / (1 + MoM) and absolute ≈ current −
          previous. Invalid MoM ratios are withheld. Missing periods are not interpolated.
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
                  <th className="py-2 pr-3">Prior base</th>
                  <th className="py-2">Absolute Δ</th>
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
                    <td className="rih-vi05-metric py-2 pr-3">
                      {row.previousBase == null ? "—" : formatInteger(row.previousBase)}
                      {row.absoluteChangeMethod === "reconstructed" ? (
                        <span className="ml-1 text-[10px] text-slate-500">approx.</span>
                      ) : null}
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
  const h = 200;
  const padL = 52;
  const padR = 16;
  const padT = 12;
  const padB = 36;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const span = Math.max(1, history.monthIndexMax - history.monthIndexMin);
  const ySpan = Math.max(1, history.yMax - history.yMin);

  const xFor = (monthIndex: number) =>
    padL + ((monthIndex - history.monthIndexMin) / span) * plotW;
  const yFor = (domains: number) =>
    padT + plotH - ((domains - history.yMin) / ySpan) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => history.yMin + t * ySpan);
  const xTickMonths: number[] = [];
  const maxTicks = 6;
  for (let i = 0; i < maxTicks; i += 1) {
    const mi = Math.round(
      history.monthIndexMin + (i / Math.max(1, maxTicks - 1)) * span,
    );
    if (!xTickMonths.includes(mi)) xTickMonths.push(mi);
  }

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
          {history.availablePoints.length === 1
            ? ` Single observation: ${formatInteger(history.availablePoints[0]!.totalDomains)} domains (${history.availablePoints[0]!.periodLabel}).`
            : ""}
        </p>
      ) : (
        <>
          {history.yBaselineNote ? (
            <p className="mt-2 text-xs text-slate-600" data-testid="market-history-baseline-note">
              {history.yBaselineNote}
            </p>
          ) : null}
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="mt-3 w-full"
            role="img"
            aria-label="Historical domain counts by reporting month with gaps shown"
            data-testid="market-history-chart"
          >
            {yTicks.map((v) => {
              const y = yFor(v);
              return (
                <g key={`y-${v}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={w - padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 text-[9px]"
                  >
                    {Math.round(v).toLocaleString("en-US")}
                  </text>
                </g>
              );
            })}
            {xTickMonths.map((mi) => {
              const x = xFor(mi);
              return (
                <text
                  key={`x-${mi}`}
                  x={x}
                  y={h - 10}
                  textAnchor="middle"
                  className="fill-slate-500 text-[9px]"
                >
                  {shortPeriodLabel(monthIndexToReportingPeriod(mi))}
                </text>
              );
            })}
            {/* Missing period markers */}
            {history.series
              .filter((p) => p.availability === "MISSING")
              .map((p) => (
                <line
                  key={`gap-${p.monthIndex}`}
                  x1={xFor(p.monthIndex)}
                  y1={padT}
                  x2={xFor(p.monthIndex)}
                  y2={padT + plotH}
                  stroke="#f1f5f9"
                  strokeWidth="6"
                  data-testid="market-history-gap"
                />
              ))}
            {history.lineSegments.map((seg, segIdx) => {
              if (seg.length < 2) {
                const p = seg[0]!;
                return (
                  <circle
                    key={`seg-pt-${segIdx}`}
                    cx={xFor(p.monthIndex)}
                    cy={yFor(p.totalDomains)}
                    r="4"
                    fill="#0c2233"
                  />
                );
              }
              const d = seg
                .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(p.monthIndex)} ${yFor(p.totalDomains)}`)
                .join(" ");
              return (
                <path
                  key={`seg-${segIdx}`}
                  d={d}
                  fill="none"
                  stroke="#007d65"
                  strokeWidth="2.5"
                  data-testid={`market-history-segment-${segIdx}`}
                />
              );
            })}
            {history.availablePoints.map((p) => (
              <circle
                key={p.reportingPeriod}
                cx={xFor(p.monthIndex)}
                cy={yFor(p.totalDomains)}
                r="4"
                fill="#0c2233"
              >
                <title>
                  {p.periodLabel}: {p.totalDomains.toLocaleString("en-US")}
                </title>
              </circle>
            ))}
          </svg>
          <ul className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600" data-testid="market-history-legend">
            {history.series.map((p) => (
              <li key={p.reportingPeriod}>
                <span className="font-medium text-slate-800">{p.periodLabel}</span>
                {p.availability === "MISSING" || p.totalDomains == null ? (
                  <span className="text-amber-800">: unavailable</span>
                ) : (
                  <>
                    : <span className="rih-vi05-metric">{formatInteger(p.totalDomains)}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-2 text-[11px] text-slate-500">
        Observations are placed on the reporting-month calendar; line segments break across missing
        periods (not interpolated). Source: {history.source}.
      </p>
    </section>
  );
}
