"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildContentionIntensityVisual,
  buildContentionRelationshipVisual,
} from "@/lib/contention-visual";
import type {
  ContentionIntelligence,
  ContentionSetRow,
} from "@/lib/contention-intelligence";
import { withBasePath } from "@/lib/hub-paths";
import "@/components/registry/rih-vi05.css";

function pct(share: number | null | undefined, digits = 1): string {
  if (share == null || !Number.isFinite(share)) return "—";
  return `${(share * 100).toFixed(digits)}%`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "date unavailable";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

export function ContentionVisualPanels({
  intel,
  setUniverse,
  selectedSet,
  onSelectSet,
  onOpenDetail,
}: {
  intel: ContentionIntelligence;
  setUniverse: ContentionSetRow[];
  selectedSet: ContentionSetRow | null;
  onSelectSet: (setId: string) => void;
  onOpenDetail?: (setId: string) => void;
}) {
  const [motionReady, setMotionReady] = useState(false);
  const relationshipRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!selectedSet) return;
    relationshipRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedSet]);

  const publicationOpening = useMemo(
    () => buildContentionIntensityVisual(intel, intel.sets),
    [intel],
  );
  const intensity = useMemo(
    () => buildContentionIntensityVisual(intel, setUniverse),
    [intel, setUniverse],
  );
  const relationship = useMemo(
    () => buildContentionRelationshipVisual(selectedSet),
    [selectedSet],
  );

  const filteredPopulation = useMemo(() => {
    if (setUniverse.length !== intel.sets.length) return true;
    const fullIds = new Set(intel.sets.map((s) => s.setId));
    return setUniverse.some((s) => !fullIds.has(s.setId));
  }, [intel.sets, setUniverse]);

  const maxBucket = Math.max(1, ...intensity.sizeBuckets.map((b) => b.setCount));
  const w = 640;
  const h = 300;
  const cx = w / 2;
  const cy = h / 2 - 10;
  const radius = Math.min(w, h) * 0.32;

  return (
    <div
      className="rih-vi05 space-y-6"
      data-testid="contention-visual-panels"
      data-motion={motionReady ? "ready" : "pending"}
    >
      <header className="rih-vi05-hero px-5 py-6 sm:px-7" data-testid="contention-visual-hero">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ef0d2]">
          Contention research
        </p>
        <h2 className="rih-vi05-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
          How intense is official initial competition?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#d7ebe4]/95">
          Official initial contention memberships — distinct from String Confirmation evidence and
          later Change Intelligence observations. Snapshot {publicationOpening.snapshotId}
          {publicationOpening.contentionSnapshotId
            ? ` · contention ${publicationOpening.contentionSnapshotId}`
            : ""}{" "}
          · observed {formatDate(publicationOpening.observedAt)}.
        </p>
        {publicationOpening.status === "available" ? (
          <dl className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-[#9ef0d2]/90">Official sets</dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold" data-testid="vi05-set-count">
                {publicationOpening.setCount.toLocaleString("en-US")}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-[#9ef0d2]/90">
                Joined memberships
              </dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold">
                {publicationOpening.membershipCount.toLocaleString("en-US")}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-[#9ef0d2]/90">
                Distinct apps / Applicants
              </dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold">
                {publicationOpening.distinctApplications.toLocaleString("en-US")} /{" "}
                {publicationOpening.distinctApplicants.toLocaleString("en-US")}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-[#9ef0d2]/90">
                GoDaddy set footprint
              </dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold">
                {publicationOpening.godaddySetFootprint.toLocaleString("en-US")}
              </dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-3 py-3">
              <dt className="text-[11px] uppercase tracking-wide text-[#9ef0d2]/90">Largest set</dt>
              <dd className="rih-vi05-metric mt-1 text-lg font-semibold">
                {publicationOpening.largestSetSize.toLocaleString("en-US")} apps
              </dd>
            </div>
          </dl>
        ) : null}
      </header>

      <section
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="contention-intensity"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Competition intensity
        </h3>
        {intensity.status !== "available" ? (
          <p className="mt-2 text-sm text-slate-600">{intensity.reason}</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-800" data-testid="contention-intensity-takeaway">
              {filteredPopulation
                ? `Filtered population (${intensity.setCount.toLocaleString("en-US")} sets): `
                : null}
              Median {intensity.medianApplicationsPerSet} apps/set · mean{" "}
              {intensity.meanApplicationsPerSet} · two-application sets{" "}
              {pct(intensity.shareTwoApplicationSets)} · five-or-more{" "}
              {pct(intensity.shareFiveOrMoreApplicationSets)}.
            </p>
            <ul className="mt-4 space-y-2" data-testid="contention-intensity-bars">
              {intensity.sizeBuckets.map((b) => (
                <li key={b.label} className="text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-slate-800">{b.label}</span>
                    <span className="rih-vi05-metric">
                      {b.setCount} sets · {pct(b.share)}
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-full bg-slate-100">
                    <div
                      className="rih-vi05-bar h-2.5 rounded-full bg-[#007d65]"
                      style={{ width: `${(b.setCount / maxBucket) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-slate-500">
              Measure: {intensity.measure}. Denominator: {intensity.denominatorLabel}. Source:{" "}
              {intensity.source}.
            </p>
          </>
        )}
      </section>

      <section
        ref={relationshipRef}
        className="rounded-2xl border border-slate-200/80 bg-white p-5"
        data-testid="contention-relationship"
      >
        <h3 className="rih-vi05-display text-xl font-semibold text-slate-950">
          Selected set relationship
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          Shared official contention membership is evidence of co-participation in the same official
          competition grouping — not a commercial relationship graph.
        </p>
        {relationship.status !== "available" ? (
          <p className="mt-3 text-sm text-slate-600" data-testid="contention-relationship-empty">
            {relationship.reason}
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-slate-800" data-testid="contention-relationship-summary">
              Set #{relationship.setId}
              {relationship.stringLabels[0] ? ` · .${relationship.stringLabels[0]}` : ""}:{" "}
              {relationship.totalApplications} applications · {relationship.distinctApplicants}{" "}
              Applicants
              {relationship.includesGodaddy ? " · includes GoDaddy focal Applicant" : ""}.
            </p>
            <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full"
                role="img"
                aria-label={`Contention set ${relationship.setId} membership diagram`}
                data-testid="contention-relationship-graphic"
              >
                <circle cx={cx} cy={cy} r={30} fill="#0c2233" />
                <text
                  x={cx}
                  y={cy - 2}
                  textAnchor="middle"
                  className="fill-white text-[11px] font-semibold"
                >
                  #{relationship.setId}
                </text>
                <text
                  x={cx}
                  y={cy + 12}
                  textAnchor="middle"
                  className="fill-[#9ef0d2] text-[8px]"
                >
                  {relationship.stringLabels[0]
                    ? `.${relationship.stringLabels[0].slice(0, 12)}`
                    : "set"}
                </text>
                {relationship.nodes.map((node, i) => {
                  const angle =
                    (Math.PI * 2 * i) / Math.max(1, relationship.nodes.length) - Math.PI / 2;
                  const x = cx + Math.cos(angle) * radius;
                  const y = cy + Math.sin(angle) * radius;
                  const indexLabel = String(i + 1);
                  return (
                    <g key={node.id}>
                      <line
                        x1={cx}
                        y1={cy}
                        x2={x}
                        y2={y}
                        stroke={node.isGodaddyFocal ? "#007d65" : "#cbd5e1"}
                        strokeWidth={node.isGodaddyFocal ? 2.5 : 1.5}
                      />
                      <a
                        href={withBasePath(node.profileHref)}
                        aria-label={node.label}
                        data-testid={`contention-node-link-${i + 1}`}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={node.isGodaddyFocal ? 14 : 12}
                          fill={node.isGodaddyFocal ? "#007d65" : "#e2e8f0"}
                          stroke="#0c2233"
                          strokeWidth={1}
                          className="cursor-pointer"
                        />
                        <text
                          x={x}
                          y={y + 3}
                          textAnchor="middle"
                          className={`text-[9px] font-semibold ${node.isGodaddyFocal ? "fill-white" : "fill-slate-800"}`}
                        >
                          {indexLabel}
                        </text>
                      </a>
                    </g>
                  );
                })}
              </svg>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Applicant legend</h4>
                <ol
                  className="mt-2 max-h-64 space-y-1 overflow-auto text-xs"
                  data-testid="contention-relationship-list"
                >
                  {relationship.nodes.map((node, i) => (
                    <li
                      key={node.id}
                      className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 py-1"
                    >
                      <span className="min-w-0">
                        <span className="rih-vi05-metric mr-2 text-slate-500">{i + 1}.</span>
                        <Link
                          href={node.profileHref}
                          className="font-semibold text-[#006a56] underline"
                        >
                          {node.label}
                          {node.isGodaddyFocal ? " (GoDaddy)" : ""}
                        </Link>
                      </span>
                      <span className="rih-vi05-metric shrink-0 text-slate-600">
                        {node.applicationCount} app
                        {node.applicationCount === 1 ? "" : "s"}
                        {node.stringLabels[0] ? ` · .${node.stringLabels[0]}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
                {onOpenDetail ? (
                  <p className="mt-3 text-sm">
                    <button
                      type="button"
                      className="font-semibold text-[#006a56] underline"
                      data-testid="contention-open-detail"
                      onClick={() => onOpenDetail(relationship.setId)}
                    >
                      Open set detail drawer
                    </button>
                  </p>
                ) : null}
              </div>
            </div>
          </>
        )}
        {!selectedSet && setUniverse[0] ? (
          <p className="mt-3 text-sm">
            <button
              type="button"
              className="font-semibold text-[#006a56] underline"
              onClick={() => onSelectSet(setUniverse[0]!.setId)}
              data-testid="contention-select-largest-hint"
            >
              Inspect set #{setUniverse[0]!.setId}
            </button>{" "}
            to load the relationship graphic.
          </p>
        ) : null}
        {selectedSet && filteredPopulation && !setUniverse.some((s) => s.setId === selectedSet.setId) ? (
          <p className="mt-3 text-xs text-amber-800" data-testid="contention-selection-filter-note">
            Selected set #{selectedSet.setId} remains selected for the relationship graphic but is
            outside the current filter population.
          </p>
        ) : null}
      </section>
    </div>
  );
}
