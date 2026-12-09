import type { ChangeIntelFreshnessAssessment } from "@/change-intel/types";

const TONE: Record<
  ChangeIntelFreshnessAssessment["state"],
  { box: string; text: string; label: string }
> = {
  "recent-with-changes": {
    box: "border-emerald-200 bg-emerald-50",
    text: "text-emerald-950",
    label: "Monitoring current",
  },
  "recent-without-changes": {
    box: "border-emerald-200 bg-emerald-50",
    text: "text-emerald-950",
    label: "Monitoring current",
  },
  overdue: {
    box: "border-amber-200 bg-amber-50",
    text: "text-amber-950",
    label: "Monitoring overdue",
  },
  failed: {
    box: "border-amber-200 bg-amber-50",
    text: "text-amber-950",
    label: "Monitoring attempt failed",
  },
  unknown: {
    box: "border-slate-200 bg-slate-50",
    text: "text-slate-800",
    label: "Monitoring status unknown",
  },
  missing: {
    box: "border-slate-300 bg-white",
    text: "text-slate-800",
    label: "Monitoring feed missing",
  },
  invalid: {
    box: "border-slate-300 bg-white",
    text: "text-slate-800",
    label: "Monitoring feed invalid",
  },
  "never-initialized": {
    box: "border-slate-300 bg-white",
    text: "text-slate-800",
    label: "Monitoring not initialized",
  },
};

export function ChangeIntelFreshnessNotice({
  freshness,
  testId = "change-intel-freshness",
  compact = false,
}: {
  freshness: ChangeIntelFreshnessAssessment;
  testId?: string;
  compact?: boolean;
}) {
  const tone = TONE[freshness.state];
  return (
    <div
      className={`rounded-lg border px-3 py-2 ${tone.box} ${tone.text}`}
      data-testid={testId}
      data-freshness-state={freshness.state}
      role="status"
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{tone.label}</p>
      <p className={`mt-0.5 ${compact ? "text-xs" : "text-sm"} font-medium`} data-testid={`${testId}-primary`}>
        {freshness.primaryMessage}
      </p>
      {freshness.secondaryMessage ? (
        <p className="mt-0.5 text-xs opacity-90" data-testid={`${testId}-secondary`}>
          {freshness.secondaryMessage}
        </p>
      ) : null}
    </div>
  );
}
