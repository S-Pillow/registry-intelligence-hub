#!/usr/bin/env tsx
import { bootstrapChangeIntel } from "@/change-intel/bootstrap";
import { refreshChangeIntel } from "@/change-intel/refresh";
import { writeMonitoringAttempt } from "@/change-intel/monitoring-status";
import { readIndex, readLatestFeed } from "@/change-intel/state-io";
import type { ChangeIntelMonitoringFailureClass } from "@/change-intel/types";

function argFlag(args: string[], name: string): boolean {
  return args.includes(name);
}

function argValue(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx < 0) return undefined;
  return args[idx + 1];
}

const FAILURE_CLASSES = new Set<ChangeIntelMonitoringFailureClass>([
  "integrity",
  "lock",
  "not_initialized",
  "acquisition",
  "persistence",
  "other",
]);

function classifyRefreshError(message: string): ChangeIntelMonitoringFailureClass {
  if (message.includes("CHANGE_INTEL_NOT_INITIALIZED")) return "not_initialized";
  if (message.includes("CHANGE_INTEL_PREVIOUS_OBSERVATION_MISSING")) return "persistence";
  if (
    message.includes("acquire") ||
    message.includes("fetch") ||
    message.includes("CSV") ||
    message.includes("validation") ||
    message.includes("Invalid")
  ) {
    return "acquisition";
  }
  return "other";
}

async function main(): Promise<void> {
  const [, , command, ...rest] = process.argv;
  if (!command || command === "help" || command === "--help") {
    console.log(`Usage:
  npm run change-intel:bootstrap [-- --cwd <path>]
  npm run change-intel:refresh -- [--dry-run] [--mode file|fetch] [--application <path|url>] [--contention <path|url>] [--contention-source reveal-day|string-confirmation]
  npm run change-intel -- record-attempt --outcome success|failure|unknown [--failure-class <class>] [--attempted-at <iso>] [--successful-check-at <iso>] [--cwd <path>]
  npm run change-intel -- status
`);
    process.exit(0);
  }

  const cwd = argValue(rest, "--cwd") ?? process.cwd();

  if (command === "bootstrap") {
    const result = await bootstrapChangeIntel({ cwd });
    if (result.status === "already-initialized") {
      console.log(
        JSON.stringify({
          status: "already-initialized",
          currentObservationId: result.index.currentObservationId,
          lastCheckedAt: result.index.lastCheckedAt,
        }),
      );
      process.exit(0);
    }
    console.log(
      JSON.stringify({
        status: "initialized",
        observationId: result.observation.observationId,
        observedApplicationRecords: result.observation.observedApplicationRecords,
        officialContentionMemberships: result.observation.officialContentionMemberships,
        applicationsSemanticHash: result.observation.applicationsSemanticHash,
        contentionSemanticHash: result.observation.contentionSemanticHash,
      }),
    );
    process.exit(0);
  }

  if (command === "record-attempt") {
    const outcomeRaw = argValue(rest, "--outcome");
    if (outcomeRaw !== "success" && outcomeRaw !== "failure" && outcomeRaw !== "unknown") {
      console.error('record-attempt requires --outcome success|failure|unknown');
      process.exit(1);
    }
    const failureClassRaw = argValue(rest, "--failure-class");
    let failureClass: ChangeIntelMonitoringFailureClass | undefined;
    if (failureClassRaw !== undefined) {
      if (!FAILURE_CLASSES.has(failureClassRaw as ChangeIntelMonitoringFailureClass)) {
        console.error(
          `Invalid --failure-class ${JSON.stringify(failureClassRaw)}; expected ${[...FAILURE_CLASSES].join("|")}`,
        );
        process.exit(1);
      }
      failureClass = failureClassRaw as ChangeIntelMonitoringFailureClass;
    }
    const attemptedAt = argValue(rest, "--attempted-at") ?? new Date().toISOString();
    const successfulCheckAt = argValue(rest, "--successful-check-at");
    const status = await writeMonitoringAttempt({
      cwd,
      attemptedAt,
      outcome: outcomeRaw,
      failureClass,
      successfulCheckAt: successfulCheckAt ?? null,
    });
    console.log(JSON.stringify({ status: "recorded", monitoring: status }));
    process.exit(0);
  }

  if (command === "refresh") {
    const dryRun = argFlag(rest, "--dry-run");
    const mode = (argValue(rest, "--mode") as "file" | "fetch" | undefined) ?? "fetch";
    const contentionSourceRaw = argValue(rest, "--contention-source");
    let contentionSourceKind: "reveal-day" | "string-confirmation" | undefined;
    if (contentionSourceRaw !== undefined) {
      if (contentionSourceRaw !== "reveal-day" && contentionSourceRaw !== "string-confirmation") {
        console.error(
          `Invalid --contention-source ${JSON.stringify(contentionSourceRaw)}; expected reveal-day|string-confirmation`,
        );
        process.exit(1);
      }
      contentionSourceKind = contentionSourceRaw;
    }
    const attemptedAt = new Date().toISOString();
    try {
      const result = await refreshChangeIntel({
        cwd,
        dryRun,
        mode,
        applicationPathOrUrl: argValue(rest, "--application"),
        contentionPathOrUrl: argValue(rest, "--contention"),
        contentionSourceKind,
      });
      if (!dryRun && result.wroteState) {
        await writeMonitoringAttempt({
          cwd,
          attemptedAt: result.observation.observedAt,
          outcome: "success",
          successfulCheckAt: result.observation.observedAt,
        });
      }
      console.log(
        JSON.stringify({
          status: result.status,
          wroteState: result.wroteState,
          observationId: result.observation.observationId,
          previousObservationId: result.observation.previousObservationId,
          observedApplicationRecords: result.observation.observedApplicationRecords,
          officialContentionMemberships: result.observation.officialContentionMemberships,
          applicationContentSha256: result.observation.applicationSource.contentSha256,
          contentionContentSha256: result.observation.contentionSource.contentSha256,
          applicationsSemanticHash: result.observation.applicationsSemanticHash,
          contentionSemanticHash: result.observation.contentionSemanticHash,
          changeCount: result.diff.changes.length,
          semanticUnchanged: result.diff.semanticUnchanged,
          summary: result.diff.summary,
        }),
      );
      process.exit(0);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!dryRun) {
        await writeMonitoringAttempt({
          cwd,
          attemptedAt,
          outcome: "failure",
          failureClass: classifyRefreshError(message),
        });
      }
      console.error(message);
      process.exit(1);
    }
  }

  if (command === "status") {
    const index = await readIndex(cwd);
    const feed = await readLatestFeed(cwd);
    console.log(JSON.stringify({ index, feed }, null, 2));
    process.exit(0);
  }

  console.error(`Unknown command: ${command}`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
