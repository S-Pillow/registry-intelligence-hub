/** @vitest-environment happy-dom */

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HubAppChrome } from "@/components/registry/hub-app-chrome";
import { HUB_TOOLS_URL } from "@/lib/hub-primary-nav";

afterEach(() => cleanup());

describe("HubAppChrome", () => {
  it("renders shared Tools destination and Forecast without Changes", () => {
    render(<HubAppChrome active="Forecast" />);
    expect(screen.getByTestId("hub-tools-link")).toHaveAttribute("href", HUB_TOOLS_URL);
    const nav = screen.getByTestId("hub-primary-nav");
    expect(within(nav).getByRole("link", { name: "Forecast" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).queryByRole("link", { name: "Changes" })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Command Center" })).toBeInTheDocument();
    expect(within(nav).getByTestId("data-methodology-link")).toHaveAttribute("href", "/data-health");
  });

  it("exposes a mobile navigation trigger with accessible label", () => {
    render(<HubAppChrome active="Explore" />);
    expect(screen.getByTestId("hub-mobile-nav-trigger")).toHaveAttribute("aria-label", "Open navigation");
  });
});
