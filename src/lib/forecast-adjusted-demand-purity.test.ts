import { describe, expect, it } from "vitest";
import {
  FORECAST_PURITY_PROFILES_V1,
  isMorphologicalRiskLabel,
  listMorphologicalRiskLabels,
  selectAssumedPurityProfile,
} from "@/lib/forecast-adjusted-demand-purity";

const INITIAL_WATCHLIST = ["age", "ent", "hop", "ion", "ity", "king", "line"] as const;

/** Ranking-quality morphological omissions corrected after METHOD-02A top-20 review. */
const RANKING_QUALITY_WATCHLIST = [
  "ace",
  "air",
  "all",
  "ans",
  "ass",
  "ber",
  "enter",
  "her",
  "ins",
  "log",
  "port",
  "sign",
  "try",
  "use",
  "ver",
] as const;

describe("forecast-adjusted-demand-purity (METHOD-02A)", () => {
  it("centralizes versioned planning-assumption profiles", () => {
    expect(FORECAST_PURITY_PROFILES_V1.kind).toBe(
      "forecast-adjusted-demand-purity-profiles-v1",
    );
    expect(FORECAST_PURITY_PROFILES_V1.classification).toBe("planning_assumption");
    expect(FORECAST_PURITY_PROFILES_V1.profiles.general_unreviewed.rates).toEqual({
      low: 0.5,
      middle: 0.75,
      high: 1,
    });
    expect(FORECAST_PURITY_PROFILES_V1.profiles.morphological_ambiguous.rates).toEqual({
      low: 0.02,
      middle: 0.1,
      high: 0.25,
    });
    expect(FORECAST_PURITY_PROFILES_V1.disclaimer).toMatch(/not measured/i);
  });

  it("flags the documented morphological-risk watchlist including ranking-quality corrections", () => {
    expect(listMorphologicalRiskLabels().sort()).toEqual(
      [...INITIAL_WATCHLIST, ...RANKING_QUALITY_WATCHLIST].sort(),
    );
    expect(isMorphologicalRiskLabel(".ION")).toBe(true);
    expect(isMorphologicalRiskLabel("hub")).toBe(false);
    expect(isMorphologicalRiskLabel("indigenous")).toBe(false);
    for (const label of RANKING_QUALITY_WATCHLIST) {
      expect(isMorphologicalRiskLabel(label)).toBe(true);
      const selected = selectAssumedPurityProfile(label);
      expect(selected.profileId).toBe("morphological_ambiguous");
      expect(selected.profile.rates).toEqual({ low: 0.02, middle: 0.1, high: 0.25 });
      expect(selected.morphologicalRiskReason).toBeTruthy();
      expect(selected.classification).toBe("planning_assumption");
    }
  });

  it("selects morphological vs general profiles without claiming measured purity", () => {
    const ion = selectAssumedPurityProfile("ion");
    expect(ion.profileId).toBe("morphological_ambiguous");
    expect(ion.morphologicalRisk).toBe(true);
    expect(ion.morphologicalRiskReason).toMatch(/morphological/i);
    expect(ion.classification).toBe("planning_assumption");

    const sign = selectAssumedPurityProfile(".sign");
    expect(sign.profileId).toBe("morphological_ambiguous");
    expect(sign.morphologicalRiskReason).toMatch(/design|assign/i);

    const hub = selectAssumedPurityProfile("hub");
    expect(hub.profileId).toBe("general_unreviewed");
    expect(hub.morphologicalRisk).toBe(false);
    expect(hub.profile.note).toMatch(/not mean verified pure/i);
  });
});
