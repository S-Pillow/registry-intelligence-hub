"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  buildCompetitiveLandscapeVisual,
  type ApplicantPositionPoint,
} from "@/lib/competitive-landscape-visual";
import type { ParticipantIntelligence, ParticipantOverlays } from "@/lib/participant-intelligence";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import type { OrganizationContentionPairModel } from "@/lib/organization-contention-pairs";
import "@/components/registry/rih-vi05.css";

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

export function CompetitiveVisualPanels({
  document,
  intelligence,
  organizationConcentration = null,
  organizationContentionPairs = null,
}: {
  document: RegistryApplicationsDocumentV2;
  intelligence: ParticipantIntelligence;
  overlays?: ParticipantOverlays;
  organizationConcentration?: OrganizationConcentrationModel | null;
  organizationContentionPairs?: OrganizationContentionPairModel | null;
}) {
  const [motionReady, setMotionReady] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const visual = useMemo(
    () =>
      buildCompetitiveLandscapeVisual({
        document,
        intelligence,
        organizationConcentration,
        organizationContentionPairs,
      }),
    [document, intelligence, organizationConcentration, organizationContentionPairs],
  );

  const { positioning, concentration } = visual;
  const w = 720;
  const h = 360;
  const pad = 36;
  const maxX = Math.max(1, positioning.maxApplications);

  const focused: ApplicantPositionPoint | null =
    positioning.points.find((p) => p.applicantLegalName === focus)
    ?? positioning.points.find((p) => p.isGodaddyFocal)
    ?? null;

  return (
    <div
      className="rih-vi05 space-y-6"
      data-testid="competitive-visual-panels"
      data-motion={motionReady ? "ready" : "pending"}
    >
      <header className="rih-vi05-hero px-5 py-6 sm:px-7" data-testid="competitive-visual-hero">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ef0d2]">
          Competitive Landscape research
        </p>
        <h2 className="rih-vi05-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
          Who is positioned across portfolio scale and contention exposure?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#d7ebe4]/95">
          Applicant legal-name grain. Contention exposure is not probability of losing.{" "}
          <Link href={visual.godaddyHref} className="font-semibold text-[#9ef0d2] underline">
            Open GoDaddy Portfolio Intelligence
          </Link>
          .
        </p>
      </header>

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="competitive-positioning"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Applicant positioning
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          {positioning.xAxisLabel} vs {positioning.yAxisLabel}. Population:{" "}
          {positioning.populationLabel}.
        </p>
        {positioning.status !== "available" ? (
          <p className="mt-3 text-sm text-slate-600">{positioning.reason}</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="min-w-[320px] w-full"
                role="img"
                aria-label="Scatter plot of Applicant applications versus contention exposure"
                data-testid="competitive-scatter"
              >
                <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="#cbd5e1" />
                <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke="#cbd5e1" />
                <text x={w / 2} y={h - 8} textAnchor="middle" className="fill-slate-500 text-[10px]">
                  {positioning.xAxisLabel}
                </text>
                <text
                  x={14}
                  y={h / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 14 ${h / 2})`}
                  className="fill-slate-500 text-[10px]"
                >
                  Contention exposure share
                </text>
                {positioning.points.map((p) => {
                  const x = pad + (p.applicationCount / maxX) * (w - pad * 2);
                  const y = h - pad - p.contentionExposureShare * (h - pad * 2);
                  const active = focused?.applicantLegalName === p.applicantLegalName;
                  return (
                    <circle
                      key={p.applicantLegalName}
                      className="rih-vi05-point cursor-pointer"
                      cx={x}
                      cy={y}
                      r={p.isGodaddyFocal ? 7 : active ? 5.5 : 3.5}
                      fill={p.isGodaddyFocal ? "#007d65" : active ? "#0c2233" : "#94a3b8"}
                      opacity={p.isGodaddyFocal || active ? 1 : 0.55}
                      tabIndex={0}
                      role="button"
                      aria-label={`${p.applicantLegalName}: ${p.applicationCount} apps, ${pct(p.contentionExposureShare)} contention exposure`}
                      onClick={() => setFocus(p.applicantLegalName)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setFocus(p.applicantLegalName);
                        }
                      }}
                    />
                  );
                })}
              </svg>
            </div>
            {focused ? (
              <p className="mt-2 text-sm text-slate-800" data-testid="competitive-scatter-focus">
                <Link href={focused.profileHref} className="font-semibold text-[#006a56] underline">
                  {focused.applicantLegalName}
                </Link>
                {focused.isGodaddyFocal ? " (GoDaddy focal)" : ""}:{" "}
                <span className="rih-vi05-metric">{focused.applicationCount}</span> apps ·{" "}
                <span className="rih-vi05-metric">{focused.contestedApplicationCount}</span> in
                official initial contention ({pct(focused.contentionExposureShare)}).
              </p>
            ) : null}
            {positioning.reason ? (
              <p className="mt-2 text-xs text-amber-800">{positioning.reason}</p>
            ) : null}
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                Accessible Applicant positioning table
              </summary>
              <div className="mt-2 max-h-64 overflow-auto">
                <table className="min-w-full text-left text-xs" data-testid="competitive-scatter-table">
                  <thead className="sticky top-0 bg-white text-[11px] uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="py-1 pr-2">Applicant</th>
                      <th className="py-1 pr-2">Apps</th>
                      <th className="py-1 pr-2">In contention</th>
                      <th className="py-1">Exposure</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positioning.points
                      .slice()
                      .sort(
                        (a, b) =>
                          b.applicationCount - a.applicationCount
                          || a.applicantLegalName.localeCompare(b.applicantLegalName),
                      )
                      .slice(0, 100)
                      .map((p) => (
                        <tr key={p.applicantLegalName} className="border-b border-slate-100">
                          <td className="py-1 pr-2">
                            <Link href={p.profileHref} className="text-[#006a56] underline">
                              {p.applicantLegalName}
                            </Link>
                          </td>
                          <td className="rih-vi05-metric py-1 pr-2">{p.applicationCount}</td>
                          <td className="rih-vi05-metric py-1 pr-2">
                            {p.contestedApplicationCount}
                          </td>
                          <td className="rih-vi05-metric py-1">{pct(p.contentionExposureShare)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </details>
            <p className="mt-2 text-[11px] text-slate-500">
              Measure: {positioning.measure}. Source: {positioning.source}.
            </p>
          </>
        )}
      </section>

      {concentration ? (
        <section
          className="rounded-2xl border border-slate-200/80 bg-white p-5"
          data-testid="competitive-concentration"
        >
          <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
            Applicant application concentration
          </h3>
          <p className="mt-1 text-sm text-slate-700">
            HHI is the sum of squared Applicant shares of represented applications (×10,000 scale).
            Higher values indicate more concentrated application activity — not market power.
          </p>
          <p className="mt-3 text-sm text-slate-800" data-testid="competitive-concentration-takeaway">
            Top five Applicants:{" "}
            <strong className="rih-vi05-metric">{pct(concentration.topFiveShare)}</strong> · Top ten:{" "}
            <strong className="rih-vi05-metric">{pct(concentration.topTenShare)}</strong> · HHI:{" "}
            <strong className="rih-vi05-metric">{concentration.hhi.toLocaleString("en-US")}</strong>{" "}
            across {concentration.distinctApplicants.toLocaleString("en-US")} Applicants /{" "}
            {concentration.representedApplicationCount.toLocaleString("en-US")} applications.
          </p>
          <ul className="mt-4 space-y-2">
            {concentration.ranked.slice(0, 8).map((row) => (
              <li key={row.applicant} className="text-xs">
                <div className="flex justify-between gap-2">
                  <Link
                    href={`/applicant?name=${encodeURIComponent(row.applicant)}`}
                    className="truncate font-medium text-slate-800 underline-offset-2 hover:underline"
                  >
                    {row.applicant}
                  </Link>
                  <span className="rih-vi05-metric shrink-0">
                    {row.applicationCount} · {pct(row.shareOfRepresented)}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div
                    className="rih-vi05-bar h-2 rounded-full bg-[#007d65]"
                    style={{ width: `${row.shareOfRepresented * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {visual.organizationTopShares.available ? (
            <p className="mt-3 text-xs text-slate-600" data-testid="competitive-org-subset">
              Confirmed Organization subset — top5 app share{" "}
              {pct(visual.organizationTopShares.top5ApplicationShare)}; top10{" "}
              {pct(visual.organizationTopShares.top10ApplicationShare)}.{" "}
              {visual.organizationTopShares.subsetDisclaimer}
            </p>
          ) : null}
        </section>
      ) : null}

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="competitive-relationships"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Shared competition relationships
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          Shared official initial contention sets with the GoDaddy focal Applicant. Jaccard requires
          known set populations for both participants.
        </p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">Applicant counterparts</h4>
            <ul className="mt-2 space-y-2 text-xs">
              {visual.applicantRelationships.map((r) => (
                <li key={r.name} className="flex justify-between gap-2 border-b border-slate-100 py-1">
                  <Link href={r.drilldownHref} className="truncate text-[#006a56] underline">
                    {r.name}
                  </Link>
                  <span className="rih-vi05-metric shrink-0 text-slate-700">
                    {r.sharedSetCount} sets · J={r.jaccard == null ? "—" : r.jaccard.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900">Organization counterparts</h4>
            {visual.organizationRelationships.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">
                Confirmed Organization pair counterparts unavailable for this session.
              </p>
            ) : (
              <ul className="mt-2 space-y-2 text-xs">
                {visual.organizationRelationships.map((r) => (
                  <li
                    key={r.name}
                    className="flex justify-between gap-2 border-b border-slate-100 py-1"
                  >
                    <Link href={r.drilldownHref} className="truncate text-[#006a56] underline">
                      {r.name}
                    </Link>
                    <span className="rih-vi05-metric shrink-0 text-slate-700">
                      {r.sharedSetCount} sets · J={r.jaccard == null ? "—" : r.jaccard.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
