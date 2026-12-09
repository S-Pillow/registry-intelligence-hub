"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  buildCompetitiveLandscapeVisual,
  type ApplicantPositionPoint,
  type ScatterCoordinateGroup,
} from "@/lib/competitive-landscape-visual";
import type { ParticipantIntelligence } from "@/lib/participant-intelligence";
import type { RegistryApplicationsDocumentV2 } from "@/lib/registry-applications-document-v2";
import type { OrganizationConcentrationModel } from "@/lib/organization-concentration";
import type { OrganizationContentionPairModel } from "@/lib/organization-contention-pairs";
import "@/components/registry/rih-vi05.css";

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

const TABLE_PAGE = 50;

export function CompetitiveVisualPanels({
  document,
  intelligence,
  organizationConcentration = null,
  organizationContentionPairs = null,
}: {
  document: RegistryApplicationsDocumentV2;
  intelligence: ParticipantIntelligence;
  organizationConcentration?: OrganizationConcentrationModel | null;
  organizationContentionPairs?: OrganizationContentionPairModel | null;
}) {
  const [motionReady, setMotionReady] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [tableQ, setTableQ] = useState("");
  const [tablePage, setTablePage] = useState(0);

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
  const h = 380;
  const padL = 48;
  const padR = 20;
  const padT = 16;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxX = Math.max(1, positioning.maxApplications);

  const focusedGroup: ScatterCoordinateGroup | null =
    positioning.coordinateGroups.find((g) => g.key === focusKey)
    ?? positioning.coordinateGroups.find((g) => g.includesGodaddyFocal)
    ?? null;

  const sortedTablePoints = useMemo(() => {
    const q = tableQ.trim().toLowerCase();
    return positioning.points
      .slice()
      .filter((p) => !q || p.applicantLegalName.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          b.applicationCount - a.applicationCount
          || a.applicantLegalName.localeCompare(b.applicantLegalName),
      );
  }, [positioning.points, tableQ]);

  const pageCount = Math.max(1, Math.ceil(sortedTablePoints.length / TABLE_PAGE));
  const page = Math.min(tablePage, pageCount - 1);
  const pageRows = sortedTablePoints.slice(page * TABLE_PAGE, page * TABLE_PAGE + TABLE_PAGE);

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
          {positioning.populationLabel}. This plot shows the full eligible round population and is
          independent of the Applicant table filters below.
        </p>
        {positioning.status === "unavailable" ? (
          <p className="mt-3 text-sm text-slate-600">{positioning.reason}</p>
        ) : positioning.status === "withheld" ? (
          <p
            className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
            data-testid="competitive-scatter-withheld"
          >
            {positioning.reason}
          </p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="min-w-[320px] w-full"
                role="img"
                aria-label="Scatter plot of Applicant applications versus contention exposure share"
                data-testid="competitive-scatter"
              >
                {/* Grid + ticks */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + plotH - t * plotH;
                  return (
                    <g key={`yg-${t}`}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={padL + plotW}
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
                        {`${Math.round(t * 100)}%`}
                      </text>
                    </g>
                  );
                })}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const x = padL + t * plotW;
                  const val = Math.round(t * maxX);
                  return (
                    <g key={`xg-${t}`}>
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={padT + plotH}
                        stroke="#f1f5f9"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={h - 12}
                        textAnchor="middle"
                        className="fill-slate-500 text-[9px]"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}
                <line
                  x1={padL}
                  y1={padT + plotH}
                  x2={padL + plotW}
                  y2={padT + plotH}
                  stroke="#cbd5e1"
                />
                <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#cbd5e1" />
                <text
                  x={padL + plotW / 2}
                  y={h - 2}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px]"
                >
                  {positioning.xAxisLabel}
                </text>
                <text
                  x={14}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  transform={`rotate(-90 14 ${padT + plotH / 2})`}
                  className="fill-slate-600 text-[10px]"
                >
                  Contention exposure %
                </text>
                {positioning.coordinateGroups.map((g) => {
                  const x = padL + (g.applicationCount / maxX) * plotW;
                  const y = padT + plotH - g.contentionExposureShare * plotH;
                  const active = focusedGroup?.key === g.key;
                  const r = g.includesGodaddyFocal ? 8 : g.points.length > 1 ? 6 : 3.5;
                  return (
                    <g key={g.key}>
                      <circle
                        className="rih-vi05-point cursor-pointer"
                        cx={x}
                        cy={y}
                        r={r}
                        fill={g.includesGodaddyFocal ? "#007d65" : active ? "#0c2233" : "#94a3b8"}
                        opacity={g.includesGodaddyFocal || active ? 1 : 0.55}
                        stroke={g.includesGodaddyFocal ? "#9ef0d2" : active ? "#0c2233" : "none"}
                        strokeWidth={g.includesGodaddyFocal ? 2 : 0}
                        tabIndex={0}
                        role="button"
                        aria-label={
                          g.points.length > 1
                            ? `${g.points.length} Applicants at ${g.applicationCount} apps, ${pct(g.contentionExposureShare)} exposure`
                            : `${g.points[0]!.applicantLegalName}: ${g.applicationCount} apps, ${pct(g.contentionExposureShare)} contention exposure`
                        }
                        data-testid={
                          g.includesGodaddyFocal ? "competitive-scatter-godaddy" : undefined
                        }
                        onClick={() => setFocusKey(g.key)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setFocusKey(g.key);
                          }
                        }}
                      />
                      {g.points.length > 1 ? (
                        <text
                          x={x}
                          y={y - r - 3}
                          textAnchor="middle"
                          className="fill-slate-700 text-[8px] font-semibold pointer-events-none"
                        >
                          {g.points.length}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            </div>
            {focusedGroup ? (
              <div className="mt-2 text-sm text-slate-800" data-testid="competitive-scatter-focus">
                {focusedGroup.points.length === 1 ? (
                  <p>
                    <Link
                      href={focusedGroup.points[0]!.profileHref}
                      className="font-semibold text-[#006a56] underline"
                    >
                      {focusedGroup.points[0]!.applicantLegalName}
                    </Link>
                    {focusedGroup.includesGodaddyFocal ? " (GoDaddy focal)" : ""}:{" "}
                    <span className="rih-vi05-metric">{focusedGroup.applicationCount}</span> apps ·{" "}
                    <span className="rih-vi05-metric">
                      {focusedGroup.points[0]!.contestedApplicationCount}
                    </span>{" "}
                    in official initial contention ({pct(focusedGroup.contentionExposureShare)}).
                  </p>
                ) : (
                  <div>
                    <p>
                      <strong className="rih-vi05-metric">{focusedGroup.points.length}</strong>{" "}
                      Applicants share identical coordinates ({focusedGroup.applicationCount} apps ·{" "}
                      {pct(focusedGroup.contentionExposureShare)} exposure)
                      {focusedGroup.includesGodaddyFocal ? " — includes GoDaddy focal" : ""}.
                    </p>
                    <ul className="mt-1 max-h-28 overflow-auto text-xs">
                      {focusedGroup.points.map((p) => (
                        <li key={p.applicantLegalName}>
                          <Link href={p.profileHref} className="text-[#006a56] underline">
                            {p.applicantLegalName}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}

        <div className="mt-4" data-testid="competitive-scatter-table-panel">
          <label className="block text-sm font-semibold text-slate-800" htmlFor="vi05-scatter-table-q">
            Accessible Applicant positioning table (full eligible population)
          </label>
          <input
            id="vi05-scatter-table-q"
            data-testid="competitive-scatter-table-search"
            className="mt-2 w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm"
            placeholder="Search Applicant legal name…"
            value={tableQ}
            onChange={(e) => {
              setTableQ(e.target.value);
              setTablePage(0);
            }}
          />
          <div className="mt-2 max-h-72 overflow-auto">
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
                {pageRows.map((p: ApplicantPositionPoint) => (
                  <tr key={p.applicantLegalName} className="border-b border-slate-100">
                    <td className="py-1 pr-2">
                      <Link href={p.profileHref} className="text-[#006a56] underline">
                        {p.applicantLegalName}
                        {p.isGodaddyFocal ? " (GoDaddy)" : ""}
                      </Link>
                    </td>
                    <td className="rih-vi05-metric py-1 pr-2">{p.applicationCount}</td>
                    <td className="rih-vi05-metric py-1 pr-2">
                      {p.contestedApplicationCount == null ? "—" : p.contestedApplicationCount}
                    </td>
                    <td className="rih-vi05-metric py-1">{pct(p.contentionExposureShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span data-testid="competitive-scatter-table-count">
              Showing {pageRows.length} of {sortedTablePoints.length} / {positioning.points.length}{" "}
              Applicants
            </span>
            <button
              type="button"
              className="font-semibold text-[#006a56] underline disabled:text-slate-400"
              disabled={page <= 0}
              onClick={() => setTablePage((p) => Math.max(0, p - 1))}
            >
              Previous
            </button>
            <span>
              Page {page + 1} / {pageCount}
            </span>
            <button
              type="button"
              className="font-semibold text-[#006a56] underline disabled:text-slate-400"
              disabled={page >= pageCount - 1}
              onClick={() => setTablePage((p) => Math.min(pageCount - 1, p + 1))}
              data-testid="competitive-scatter-table-next"
            >
              Next
            </button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          Measure: {positioning.measure}. Source: {positioning.source}. Identical coordinates are
          grouped (count badge) without jitter.
        </p>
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
