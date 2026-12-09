import { access, readFile } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import {
  changeIntelIndexPath,
  changeIntelLatestFeedPath,
} from "@/change-intel/paths";
import {
  CHANGE_INTEL_FEED_VERSION,
  CHANGE_INTEL_STALE_AFTER_MS,
  type ChangeIntelFeedPresence,
  type ChangeIntelFeedState,
  type ChangeIntelFreshnessAssessment,
  type ChangeIntelFreshnessState,
  type ChangeIntelMonitoringStatus,
} from "@/change-intel/types";

function formatSuccessfulCheckDay(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

function latestHasMeaningfulChanges(feed: ChangeIntelFeedState): boolean | null {
  if (!feed.initialized) return null;
  const latest = feed.latestDiff;
  if (!latest) return false;
  return !latest.semanticUnchanged && latest.changes.length > 0;
}

export async function inspectChangeIntelFeedPresence(
  cwd = process.cwd(),
): Promise<ChangeIntelFeedPresence> {
  const feedPath = changeIntelLatestFeedPath(cwd);
  const indexPath = changeIntelIndexPath(cwd);

  let feedExists = false;
  try {
    await access(feedPath, fsConstants.R_OK);
    feedExists = true;
  } catch {
    feedExists = false;
  }

  let indexExists = false;
  try {
    await access(indexPath, fsConstants.R_OK);
    indexExists = true;
  } catch {
    indexExists = false;
  }

  if (!feedExists) {
    return indexExists ? "missing" : "never-initialized";
  }

  try {
    const raw = JSON.parse(await readFile(feedPath, "utf8")) as {
      version?: string;
      initialized?: boolean;
    };
    if (raw.version !== CHANGE_INTEL_FEED_VERSION || raw.initialized !== true) {
      return "invalid";
    }
    return "ok";
  } catch {
    return "unreadable";
  }
}

function messagesForState(input: {
  state: ChangeIntelFreshnessState;
  lastSuccessfulCheckAt: string | null;
  hasMeaningfulChanges: boolean | null;
}): Pick<ChangeIntelFreshnessAssessment, "primaryMessage" | "secondaryMessage"> {
  const day = formatSuccessfulCheckDay(input.lastSuccessfulCheckAt);

  switch (input.state) {
    case "never-initialized":
      return {
        primaryMessage: "Change monitoring has not been initialized for this environment yet.",
        secondaryMessage: null,
      };
    case "missing":
      return {
        primaryMessage: "Change monitoring feed is missing.",
        secondaryMessage: "Historical observations may still exist on disk.",
      };
    case "invalid":
      return {
        primaryMessage: "Change monitoring feed is unreadable or invalid.",
        secondaryMessage: "Previously collected information cannot be shown until the feed is restored.",
      };
    case "unknown":
      return {
        primaryMessage: day
          ? `Last successful check: ${day}.`
          : "Monitoring status is unknown.",
        secondaryMessage:
          "Attempt history is unavailable, so overdue or failed monitoring cannot be confirmed.",
      };
    case "failed":
      return {
        primaryMessage:
          "The latest monitoring attempt failed. Previously collected information remains available.",
        secondaryMessage: day ? `Last successful check: ${day}.` : null,
      };
    case "overdue":
      return {
        primaryMessage: "Monitoring is overdue. Showing the last successful observation.",
        secondaryMessage: day ? `Last successful check: ${day}.` : null,
      };
    case "recent-with-changes":
      return {
        primaryMessage: day
          ? `Last successful check: ${day}.`
          : "Latest successful check found public changes.",
        secondaryMessage: "Public Application or contention changes were found in the latest successful check.",
      };
    case "recent-without-changes":
      return {
        primaryMessage: day
          ? `Last successful check: ${day}.`
          : "Latest successful check found no public changes.",
        secondaryMessage: "No public changes found in the latest successful check.",
      };
    default: {
      const _exhaustive: never = input.state;
      return _exhaustive;
    }
  }
}

/**
 * Shared deterministic freshness assessment for Command Center, Changes, and Data & methodology.
 * Staleness alone never implies execution failure.
 */
export function assessChangeIntelFreshness(input: {
  feed: ChangeIntelFeedState;
  presence: ChangeIntelFeedPresence;
  monitoringStatus?: ChangeIntelMonitoringStatus | null;
  now?: Date | string | number;
  staleAfterMs?: number;
}): ChangeIntelFreshnessAssessment {
  const staleAfterMs = input.staleAfterMs ?? CHANGE_INTEL_STALE_AFTER_MS;
  const nowMs = new Date(input.now ?? Date.now()).getTime();
  const monitoring = input.monitoringStatus ?? null;
  const hasMeaningfulChanges = latestHasMeaningfulChanges(input.feed);

  const lastSuccessfulCheckAt =
    monitoring?.lastSuccessfulCheckAt ??
    (input.feed.initialized ? input.feed.lastCheckedAt : null);

  const base = {
    staleAfterMs,
    lastSuccessfulCheckAt,
    lastAttemptAt: monitoring?.lastAttemptAt ?? null,
    lastAttemptOutcome: monitoring?.lastAttemptOutcome ?? null,
    hasMeaningfulChangesInLatestSuccessfulCheck: hasMeaningfulChanges,
  };

  if (input.presence === "never-initialized") {
    const state = "never-initialized" as const;
    return { state, ...base, hasMeaningfulChangesInLatestSuccessfulCheck: null, ...messagesForState({ state, lastSuccessfulCheckAt: null, hasMeaningfulChanges: null }) };
  }
  if (input.presence === "missing") {
    const state = "missing" as const;
    return { state, ...base, hasMeaningfulChangesInLatestSuccessfulCheck: null, ...messagesForState({ state, lastSuccessfulCheckAt: null, hasMeaningfulChanges: null }) };
  }
  if (input.presence === "invalid" || input.presence === "unreadable") {
    const state = "invalid" as const;
    return { state, ...base, hasMeaningfulChangesInLatestSuccessfulCheck: null, ...messagesForState({ state, lastSuccessfulCheckAt: null, hasMeaningfulChanges: null }) };
  }

  if (!input.feed.initialized) {
    // Presence said ok but feed state is uninitialized — treat as invalid.
    const state = "invalid" as const;
    return { state, ...base, hasMeaningfulChangesInLatestSuccessfulCheck: null, ...messagesForState({ state, lastSuccessfulCheckAt: null, hasMeaningfulChanges: null }) };
  }

  const successfulMs = lastSuccessfulCheckAt ? Date.parse(lastSuccessfulCheckAt) : Number.NaN;
  const isOverdue =
    !Number.isFinite(successfulMs) || nowMs - successfulMs > staleAfterMs;

  const knownFailure =
    monitoring?.lastAttemptOutcome === "failure" &&
    (!monitoring.lastSuccessfulCheckAt ||
      Date.parse(monitoring.lastAttemptAt) >= Date.parse(monitoring.lastSuccessfulCheckAt));

  let state: ChangeIntelFreshnessState;
  if (knownFailure) {
    state = "failed";
  } else if (isOverdue) {
    // Staleness alone never proves execution failure.
    state = "overdue";
  } else if (!monitoring) {
    // Usable recent LKG feed, but attempt history is unavailable.
    state = "unknown";
  } else if (hasMeaningfulChanges) {
    state = "recent-with-changes";
  } else {
    state = "recent-without-changes";
  }

  return {
    state,
    ...base,
    ...messagesForState({
      state,
      lastSuccessfulCheckAt,
      hasMeaningfulChanges,
    }),
  };
}
