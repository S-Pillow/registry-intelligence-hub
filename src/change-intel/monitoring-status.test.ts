import { mkdir, readFile } from "node:fs/promises";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  publicFailureSummary,
  readMonitoringStatus,
  writeMonitoringAttempt,
} from "@/change-intel/monitoring-status";
import { changeIntelLatestFeedPath } from "@/change-intel/paths";
import { CHANGE_INTEL_FEED_VERSION } from "@/change-intel/types";
import { writeFile } from "node:fs/promises";

describe("monitoring-status sidecar", () => {
  it("exposes operator-safe failure summaries only", () => {
    expect(publicFailureSummary("integrity")).toMatch(/integrity check rejected/i);
    expect(publicFailureSummary("integrity")).not.toMatch(/\/root\//);
    expect(publicFailureSummary("acquisition")).not.toMatch(/exception/i);
  });

  it("preserves an existing LKG feed file when recording failures", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "ci-lkg-"));
    await mkdir(join(cwd, ".data/change-intel"), { recursive: true });
    const feedPath = changeIntelLatestFeedPath(cwd);
    const feed = {
      version: CHANGE_INTEL_FEED_VERSION,
      initialized: true,
      lastCheckedAt: "2026-11-25T13:19:50.399Z",
      lastMeaningfulChangeAt: null,
      currentObservationId: "obs-1",
      previousObservationId: null,
      comparedWithObservedAt: null,
      latestDiff: null,
      recentMeaningfulDiffs: [],
      applicationSource: null,
      contentionSource: null,
      marker: "do-not-touch",
    };
    await writeFile(feedPath, `${JSON.stringify(feed, null, 2)}\n`, "utf8");
    const before = await readFile(feedPath, "utf8");

    await writeMonitoringAttempt({
      cwd,
      attemptedAt: "2026-12-08T13:16:42.000Z",
      outcome: "failure",
      failureClass: "integrity",
    });

    const after = await readFile(feedPath, "utf8");
    expect(after).toBe(before);
    const status = await readMonitoringStatus(cwd);
    expect(status?.lastAttemptOutcome).toBe("failure");
    expect(status?.lastSuccessfulCheckAt).toBeNull();
  });
});
