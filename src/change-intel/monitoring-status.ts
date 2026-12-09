import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { changeIntelMonitoringStatusPath } from "@/change-intel/paths";
import {
  CHANGE_INTEL_MONITORING_STATUS_VERSION,
  type ChangeIntelMonitoringAttemptOutcome,
  type ChangeIntelMonitoringFailureClass,
  type ChangeIntelMonitoringStatus,
} from "@/change-intel/types";

const PUBLIC_FAILURE_SUMMARIES: Record<ChangeIntelMonitoringFailureClass, string> = {
  integrity: "Release integrity check rejected the production checkout.",
  lock: "Another Change Intelligence refresh already holds the lock.",
  not_initialized: "Change Intelligence is not initialized.",
  acquisition: "Public source acquisition or validation failed.",
  persistence: "Persisting the observation failed.",
  other: "The monitoring attempt failed before a successful check completed.",
};

export function publicFailureSummary(
  failureClass: ChangeIntelMonitoringFailureClass | null | undefined,
): string | null {
  if (!failureClass) return null;
  return PUBLIC_FAILURE_SUMMARIES[failureClass];
}

async function writeAtomicJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.${path.split("/").pop()}.tmp-${process.pid}-${Date.now()}`);
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tmp, path);
}

function isMonitoringStatus(value: unknown): value is ChangeIntelMonitoringStatus {
  if (!value || typeof value !== "object") return false;
  const raw = value as Record<string, unknown>;
  if (raw.version !== CHANGE_INTEL_MONITORING_STATUS_VERSION) return false;
  if (typeof raw.lastAttemptAt !== "string") return false;
  if (
    raw.lastAttemptOutcome !== "success" &&
    raw.lastAttemptOutcome !== "failure" &&
    raw.lastAttemptOutcome !== "unknown"
  ) {
    return false;
  }
  if (raw.lastSuccessfulCheckAt !== null && typeof raw.lastSuccessfulCheckAt !== "string") {
    return false;
  }
  return true;
}

export async function readMonitoringStatus(
  cwd = process.cwd(),
): Promise<ChangeIntelMonitoringStatus | null> {
  try {
    const raw = JSON.parse(
      await readFile(changeIntelMonitoringStatusPath(cwd), "utf8"),
    ) as unknown;
    return isMonitoringStatus(raw) ? raw : null;
  } catch {
    return null;
  }
}

export async function writeMonitoringAttempt(input: {
  cwd?: string;
  attemptedAt: string;
  outcome: ChangeIntelMonitoringAttemptOutcome;
  failureClass?: ChangeIntelMonitoringFailureClass | null;
  /** Advances only when outcome is success. */
  successfulCheckAt?: string | null;
}): Promise<ChangeIntelMonitoringStatus> {
  const cwd = input.cwd ?? process.cwd();
  const existing = await readMonitoringStatus(cwd);
  const failureClass =
    input.outcome === "failure" ? (input.failureClass ?? "other") : null;
  const lastSuccessfulCheckAt =
    input.outcome === "success"
      ? (input.successfulCheckAt ?? input.attemptedAt)
      : (existing?.lastSuccessfulCheckAt ?? null);

  const status: ChangeIntelMonitoringStatus = {
    version: CHANGE_INTEL_MONITORING_STATUS_VERSION,
    lastAttemptAt: input.attemptedAt,
    lastAttemptOutcome: input.outcome,
    lastAttemptFailureClass: failureClass,
    lastAttemptFailureSummary: publicFailureSummary(failureClass),
    lastSuccessfulCheckAt,
  };
  await writeAtomicJson(changeIntelMonitoringStatusPath(cwd), status);
  return status;
}
