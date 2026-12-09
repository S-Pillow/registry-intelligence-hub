import { describe, expect, it } from "vitest";
import { buildWorkedExampleOptions } from "@/lib/forecast-worked-example-options";

function row(label: string, estimated: boolean) {
  return {
    stringLabel: label,
    extension: `.${label}`,
    estimatedDum: estimated ? { low: 1, middle: 2, high: 3 } : null,
  };
}

describe("buildWorkedExampleOptions", () => {
  it("keeps .hub first and includes the current selection even beyond the 80-row window", () => {
    const many = Array.from({ length: 120 }, (_, i) => row(`s${String(i).padStart(3, "0")}`, true));
    const hub = row("hub", true);
    const late = row("zzlate", true);
    const strings = [...many, hub, late];

    const options = buildWorkedExampleOptions(strings, "zzlate");
    expect(options[0]?.stringLabel).toBe("hub");
    expect(options.some((o) => o.stringLabel === "zzlate")).toBe(true);
    expect(options.length).toBeLessThanOrEqual(82); // hub + selection + ≤80 others
  });

  it("does not invent options for labels absent from the catalog", () => {
    const strings = [row("ace", true), row("hub", true)];
    const options = buildWorkedExampleOptions(strings, "missing");
    expect(options.map((o) => o.stringLabel)).toEqual(["hub", "ace"]);
  });
});
