import { enrichPresentationFeed } from "@/change-intel/enrich-presentation-feed";
import {
  assessChangeIntelFreshness,
  inspectChangeIntelFeedPresence,
} from "@/change-intel/freshness";
import { readMonitoringStatus } from "@/change-intel/monitoring-status";
import { readLatestFeed, readObservation } from "@/change-intel/state-io";
import type {
  ChangeIntelFeedState,
  ChangeIntelFreshnessAssessment,
  ChangeIntelObservation,
  ChangeIntelPresentationFeedState,
} from "@/change-intel/types";
import { loadOrganizationResolutionSnapshot } from "@/lib/participant-intelligence-server";

export type ChangeIntelLoadResult = {
  feed: ChangeIntelFeedState;
  freshness: ChangeIntelFreshnessAssessment;
};

/** Server-only local feed load — never contacts ICANN. Raw storage feed. */
export async function loadChangeIntelFeed(
  cwd: string = process.cwd(),
): Promise<ChangeIntelFeedState> {
  return readLatestFeed(cwd);
}

export async function loadChangeIntelFreshness(
  cwd: string = process.cwd(),
  now?: Date | string | number,
): Promise<ChangeIntelFreshnessAssessment> {
  const [feed, presence, monitoringStatus] = await Promise.all([
    readLatestFeed(cwd),
    inspectChangeIntelFeedPresence(cwd),
    readMonitoringStatus(cwd),
  ]);
  return assessChangeIntelFreshness({
    feed,
    presence,
    monitoringStatus,
    now,
  });
}

export async function loadChangeIntelFeedWithFreshness(
  cwd: string = process.cwd(),
  now?: Date | string | number,
): Promise<ChangeIntelLoadResult> {
  const [feed, presence, monitoringStatus] = await Promise.all([
    readLatestFeed(cwd),
    inspectChangeIntelFeedPresence(cwd),
    readMonitoringStatus(cwd),
  ]);
  return {
    feed,
    freshness: assessChangeIntelFreshness({
      feed,
      presence,
      monitoringStatus,
      now,
    }),
  };
}

async function loadObservationsForFeed(
  feed: ChangeIntelFeedState,
  cwd: string,
): Promise<Map<string, ChangeIntelObservation>> {
  const map = new Map<string, ChangeIntelObservation>();
  if (!feed.initialized) return map;
  const ids = new Set<string>();
  if (feed.currentObservationId) ids.add(feed.currentObservationId);
  if (feed.previousObservationId) ids.add(feed.previousObservationId);
  if (feed.latestDiff?.observationId) ids.add(feed.latestDiff.observationId);
  if (feed.latestDiff?.previousObservationId) ids.add(feed.latestDiff.previousObservationId);
  for (const d of feed.recentMeaningfulDiffs) {
    ids.add(d.observationId);
    if (d.previousObservationId) ids.add(d.previousObservationId);
  }
  for (const id of ids) {
    const obs = await readObservation(id, cwd);
    if (obs) map.set(id, obs);
  }
  return map;
}

/**
 * Presentation feed: immutable storage feed + read-time Organization / materiality /
 * contention / display context + freshness. Does not write runtime state.
 */
export async function loadChangeIntelPresentationFeed(
  cwd: string = process.cwd(),
  now?: Date | string | number,
): Promise<ChangeIntelPresentationFeedState> {
  const [feed, presence, monitoringStatus] = await Promise.all([
    readLatestFeed(cwd),
    inspectChangeIntelFeedPresence(cwd),
    readMonitoringStatus(cwd),
  ]);
  const freshness = assessChangeIntelFreshness({
    feed,
    presence,
    monitoringStatus,
    now,
  });

  if (!feed.initialized) return { initialized: false, freshness };

  let organizationSnapshot = null;
  try {
    organizationSnapshot = await loadOrganizationResolutionSnapshot(cwd);
  } catch {
    organizationSnapshot = null;
  }

  const observationsById = await loadObservationsForFeed(feed, cwd);
  const enriched = enrichPresentationFeed({
    feed,
    organizationSnapshot,
    observationsById,
  });
  if (!enriched.initialized) return { initialized: false, freshness };
  return { ...enriched, freshness };
}
