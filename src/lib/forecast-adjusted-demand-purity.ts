/**
 * RIH-FCAST-METHOD-02A — Assumed purity profiles for Adjusted Demand V2.
 *
 * Centralized, versioned planning assumptions. Not measured evidence.
 * Designed so measured purity inputs can replace this fixture later without
 * rewriting the calculation engine.
 */

import purityFixture from "@/lib/fixtures/forecast-method-02a/purity-profiles-v1.json";

export const FORECAST_PURITY_PROFILES_KIND =
  "forecast-adjusted-demand-purity-profiles-v1" as const;

export type ForecastPurityProfileId =
  | "general_unreviewed"
  | "morphological_ambiguous";

export type ForecastPurityRates = {
  low: number;
  middle: number;
  high: number;
};

export type ForecastPurityProfileDefinition = {
  id: ForecastPurityProfileId;
  label: string;
  rates: ForecastPurityRates;
  note: string;
};

export type ForecastMorphologicalRiskEntry = {
  stringLabel: string;
  reason: string;
};

export type ForecastPurityProfilesDocument = {
  schemaVersion: number;
  kind: typeof FORECAST_PURITY_PROFILES_KIND;
  classification: "planning_assumption";
  disclaimer: string;
  profiles: Record<ForecastPurityProfileId, ForecastPurityProfileDefinition>;
  morphologicalRiskWatchlist: ForecastMorphologicalRiskEntry[];
  futureReplacementNote: string;
};

export const FORECAST_PURITY_PROFILES_V1 =
  purityFixture as ForecastPurityProfilesDocument;

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase().replace(/^\.+/, "");
}

export function morphologicalRiskReason(
  stringLabel: string,
  document: ForecastPurityProfilesDocument = FORECAST_PURITY_PROFILES_V1,
): string | null {
  const key = normalizeLabel(stringLabel);
  const hit = document.morphologicalRiskWatchlist.find(
    (entry) => normalizeLabel(entry.stringLabel) === key,
  );
  return hit?.reason ?? null;
}

export function isMorphologicalRiskLabel(
  stringLabel: string,
  document: ForecastPurityProfilesDocument = FORECAST_PURITY_PROFILES_V1,
): boolean {
  return morphologicalRiskReason(stringLabel, document) != null;
}

/**
 * Select the assumed purity profile for a string.
 * Watchlisted morphological-risk labels → morphological_ambiguous;
 * everything else eligible → general_unreviewed.
 * Unflagged does not mean verified pure.
 */
export function selectAssumedPurityProfile(
  stringLabel: string,
  document: ForecastPurityProfilesDocument = FORECAST_PURITY_PROFILES_V1,
): {
  profileId: ForecastPurityProfileId;
  profile: ForecastPurityProfileDefinition;
  morphologicalRisk: boolean;
  morphologicalRiskReason: string | null;
  classification: "planning_assumption";
} {
  const reason = morphologicalRiskReason(stringLabel, document);
  const profileId: ForecastPurityProfileId = reason
    ? "morphological_ambiguous"
    : "general_unreviewed";
  const profile = document.profiles[profileId];
  if (!profile) {
    throw new Error(`Missing purity profile definition: ${profileId}`);
  }
  return {
    profileId,
    profile,
    morphologicalRisk: reason != null,
    morphologicalRiskReason: reason,
    classification: "planning_assumption",
  };
}

export function listMorphologicalRiskLabels(
  document: ForecastPurityProfilesDocument = FORECAST_PURITY_PROFILES_V1,
): string[] {
  return document.morphologicalRiskWatchlist.map((entry) =>
    normalizeLabel(entry.stringLabel),
  );
}
