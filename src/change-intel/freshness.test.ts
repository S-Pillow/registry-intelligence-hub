import { mkdir, writeFile } from "node:fs/promises";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assessChangeIntelFreshness,
  inspectChangeIntelFeedPresence,
} from "@/change-intel/freshness";
import { makeRepresentativeFeed } from "@/change-intel/fixtures";
import { writeMonitoringAttempt } from "@/change-intel/monitoring-status";
import {
  CHANGE_INTEL_FEED_VERSION,
  CHANGE_INTEL_STALE_AFTER_MS,
  type ChangeIntelFeed,
  type ChangeIntelMonitoringStatus,
} from "@/change-intel/types";

const NOW = "2026-12-09T12:00:00.000Z";

function feedWithoutChanges(): ChangeIntelFeed {
  const { zeroChangeFeed } = makeRepresentativeFeed();
  return {
    ...zeroChangeFeed,
    lastCheckedAt: "2026-12-09T01:00:00.000Z",
  };
}

describe("Change Intelligence freshness assessment", () => {
  it("uses the documented 36-hour stale threshold", () => {
    expect(CHANGE_INTEL_STALE_AFTER_MS).toBe(36 * 60 * 60 * 1000);
  });

  it("classifies recent successful checks with and without changes", () => {
    const withChanges = {
      ...makeRepresentativeFeed().feed,
      lastCheckedAt: "2026-12-09T01:00:00.000Z",
    };
    const monitoring: ChangeIntelMonitoringStatus = {
      version: "change-intel-monitoring-status/1.0.0",
      lastAttemptAt: "2026-12-09T01:00:00.000Z",
      lastAttemptOutcome: "success",
      lastAttemptFailureClass: null,
      lastAttemptFailureSummary: null,
      lastSuccessfulCheckAt: "2026-12-09T01:00:00.000Z",
    };
    const recentWith = assessChangeIntelFreshness({
      feed: withChanges,
      presence: "ok",
      monitoringStatus: monitoring,
      now: NOW,
    });
    expect(recentWith.state).toBe("recent-with-changes");
    expect(recentWith.primaryMessage).toContain("Last successful check:");

    const recentWithout = assessChangeIntelFreshness({
      feed: feedWithoutChanges(),
      presence: "ok",
      monitoringStatus: monitoring,
      now: NOW,
    });
    expect(recentWithout.state).toBe("recent-without-changes");
    expect(recentWithout.secondaryMessage).toMatch(/No public changes found/i);
  });

  it("marks overdue successful checks without claiming failure", () => {
    const feed = feedWithoutChanges();
    feed.lastCheckedAt = "2026-11-25T13:19:50.399Z";
    const assessment = assessChangeIntelFreshness({
      feed,
      presence: "ok",
      monitoringStatus: {
        version: "change-intel-monitoring-status/1.0.0",
        lastAttemptAt: "2026-11-25T13:19:50.399Z",
        lastAttemptOutcome: "success",
        lastAttemptFailureClass: null,
        lastAttemptFailureSummary: null,
        lastSuccessfulCheckAt: "2026-11-25T13:19:50.399Z",
      },
      now: NOW,
    });
    expect(assessment.state).toBe("overdue");
    expect(assessment.primaryMessage).toMatch(/Monitoring is overdue/i);
    expect(assessment.primaryMessage).not.toMatch(/failed/i);
  });

  it("represents known refresh failures while preserving successful-check day", () => {
    const feed = feedWithoutChanges();
    feed.lastCheckedAt = "2026-11-25T13:19:50.399Z";
    const assessment = assessChangeIntelFreshness({
      feed,
      presence: "ok",
      monitoringStatus: {
        version: "change-intel-monitoring-status/1.0.0",
        lastAttemptAt: "2026-12-08T13:16:42.000Z",
        lastAttemptOutcome: "failure",
        lastAttemptFailureClass: "integrity",
        lastAttemptFailureSummary: "Release integrity check rejected the production checkout.",
        lastSuccessfulCheckAt: "2026-11-25T13:19:50.399Z",
      },
      now: NOW,
    });
    expect(assessment.state).toBe("failed");
    expect(assessment.primaryMessage).toMatch(/latest monitoring attempt failed/i);
    expect(assessment.secondaryMessage).toContain("November 25, 2026");
  });

  it("distinguishes unknown, missing, invalid, and never-initialized", async () => {
    const recentFeed = feedWithoutChanges();
    const unknown = assessChangeIntelFreshness({
      feed: recentFeed,
      presence: "ok",
      monitoringStatus: null,
      now: NOW,
    });
    expect(unknown.state).toBe("unknown");

    const cwd = await mkdtemp(join(tmpdir(), "ci-fresh-"));
    expect(await inspectChangeIntelFeedPresence(cwd)).toBe("never-initialized");

    await mkdir(join(cwd, ".data/change-intel"), { recursive: true });
    await writeFile(
      join(cwd, ".data/change-intel/index.json"),
      JSON.stringify({ version: "change-intel-state/1.0.0" }),
      "utf8",
    );
    expect(await inspectChangeIntelFeedPresence(cwd)).toBe("missing");

    await writeFile(
      join(cwd, ".data/change-intel/latest-feed.json"),
      "{not-json",
      "utf8",
    );
    expect(await inspectChangeIntelFeedPresence(cwd)).toBe("unreadable");

    await writeFile(
      join(cwd, ".data/change-intel/latest-feed.json"),
      JSON.stringify({ version: CHANGE_INTEL_FEED_VERSION, initialized: false }),
      "utf8",
    );
    expect(await inspectChangeIntelFeedPresence(cwd)).toBe("invalid");
  });

  it("records failed attempts without advancing successful-check timestamp", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ci-mon-"));
    await mkdir(join(cwd, ".data/change-intel"), { recursive: true });
    const success = await writeMonitoringAttempt({
      cwd,
      attemptedAt: "2026-11-25T13:19:50.399Z",
      outcome: "success",
      successfulCheckAt: "2026-11-25T13:19:50.399Z",
    });
    expect(success.lastSuccessfulCheckAt).toBe("2026-11-25T13:19:50.399Z");

    const failed = await writeMonitoringAttempt({
      cwd,
      attemptedAt: "2026-12-08T13:16:42.000Z",
      outcome: "failure",
      failureClass: "integrity",
    });
    expect(failed.lastAttemptOutcome).toBe("failure");
    expect(failed.lastAttemptFailureClass).toBe("integrity");
    expect(failed.lastSuccessfulCheckAt).toBe("2026-11-25T13:19:50.399Z");
  });
});
