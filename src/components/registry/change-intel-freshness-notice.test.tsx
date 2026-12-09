// @vitest-environment happy-dom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChangeIntelFreshnessNotice } from "@/components/registry/change-intel-freshness-notice";
import { CommandCenterRecentChangesCard } from "@/components/registry/changes-content";
import { makeRepresentativeFeed } from "@/change-intel/fixtures";
import type { ChangeIntelFreshnessAssessment } from "@/change-intel/types";

function freshness(
  state: ChangeIntelFreshnessAssessment["state"],
  overrides: Partial<ChangeIntelFreshnessAssessment> = {},
): ChangeIntelFreshnessAssessment {
  return {
    state,
    staleAfterMs: 36 * 60 * 60 * 1000,
    lastSuccessfulCheckAt: "2026-11-25T13:19:50.399Z",
    lastAttemptAt: "2026-12-08T13:16:42.000Z",
    lastAttemptOutcome: state === "failed" ? "failure" : "success",
    hasMeaningfulChangesInLatestSuccessfulCheck: false,
    primaryMessage:
      state === "failed"
        ? "The latest monitoring attempt failed. Previously collected information remains available."
        : state === "overdue"
          ? "Monitoring is overdue. Showing the last successful observation."
          : "Last successful check: November 25, 2026.",
    secondaryMessage:
      state === "recent-without-changes"
        ? "No public changes found in the latest successful check."
        : "Last successful check: November 25, 2026.",
    ...overrides,
  };
}

describe("Change Intelligence freshness UI", () => {
  it("renders failed and overdue notices distinctly", () => {
    const { rerender } = render(
      <ChangeIntelFreshnessNotice freshness={freshness("failed")} testId="demo-freshness" />,
    );
    expect(screen.getByTestId("demo-freshness")).toHaveAttribute("data-freshness-state", "failed");
    expect(screen.getByTestId("demo-freshness-primary")).toHaveTextContent(/attempt failed/i);

    rerender(<ChangeIntelFreshnessNotice freshness={freshness("overdue")} testId="demo-freshness" />);
    expect(screen.getByTestId("demo-freshness")).toHaveAttribute("data-freshness-state", "overdue");
    expect(screen.getByTestId("demo-freshness-primary")).toHaveTextContent(/overdue/i);
  });

  it("Command Center recent-changes card communicates failed freshness consistently", () => {
    const { zeroChangeFeed } = makeRepresentativeFeed();
    const feed = {
      ...zeroChangeFeed,
      freshness: freshness("failed"),
    };
    render(<CommandCenterRecentChangesCard feed={feed} />);
    expect(screen.getByTestId("cc-recent-changes")).toHaveAttribute("data-freshness-state", "failed");
    expect(screen.getByTestId("cc-recent-changes-freshness-primary")).toHaveTextContent(/attempt failed/i);
    expect(screen.getByTestId("cc-recent-changes-status")).toHaveTextContent(/Last successful check/i);
    expect(screen.getByTestId("cc-view-changes-cta")).toHaveAttribute("href", "/changes");
  });
});
