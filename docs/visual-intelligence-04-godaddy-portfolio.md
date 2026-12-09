# VI-04 — GoDaddy Portfolio Intelligence

**Branch:** `feature/rih-vi-04-godaddy-portfolio`  
**Baseline:** main `74fa2f42dec5330326b0efc96402174d0f94ffc0` (VI-03-M integrated)  
**Production:** untouched (`959247a`)  
**Scope:** Feature-branch research surface only — no merge or production deploy.

## Design thesis

A dedicated **Portfolio Intelligence Brief** at `/godaddy`: an interactive executive research report for GoDaddy’s public registry portfolio. Continues RIH identity (deep ink, mineral teal / luminous mint, editorial display + precise numerical typography) with deliberate hierarchy rather than KPI card grids.

## Identity contract

- Focal Applicant: `Registry Services, LLC` (`GODADDY_FOCAL_APPLICANT_LEGAL_NAME`)
- Confirmed Organization key: `godaddy-registry-services` (when publication-compatible)
- Scope modes:
  - `focal-plus-confirmed-org` when Applicant org context + Organization concentration `godaddyRelative` are available
  - `focal-applicant` with an explicit limitation when Organization snapshot is unavailable or pin-incompatible
- No affiliation inferred from name similarity or historical lineage

## Analytical contracts

| Measure | Formula | Notes |
| --- | --- | --- |
| Portfolio exposure | distinct eligible apps in official initial contention / eligible apps | Applicant grain |
| Round footprint | distinct official initial contention sets touched / official set population | Null if denominator unavailable |
| Applicant Jaccard | shared sets / (focal sets ∪ counterpart sets) | Separate from Organization measures |
| Organization Jaccard | shared sets / (focal org sets ∪ counterpart org sets) | Counterpart set count from concentration row when available |
| Portfolio DUM (L/M/H) | Σ per-string estimated DUM across distinct eligible selected/current strings | Missing/excluded ≠ 0; conditional experimental scenarios only |

Forecast join uses Adjusted V2 primary (`real-data-v2`), selected/current string normalization, and deduplicates by distinct selected string. Contested / uncontested / unknown middle-scenario shares use the same estimated denominator.

## Surfaces

1. Hero + identity scope (inspectable legal entities)
2. Portfolio composition (mutually exclusive status segments + exposure/footprint)
3. Competitive workspace (Applicant counterparts, Organization counterparts, largest sets)
4. Experimental registration scenarios (L/M/H totals, contribution bars, coverage)
5. Change Intelligence freshness pointer
6. Filterable portfolio explorer table with drilldowns

Command Center question “Where is GoDaddy Registry competing?” → `/godaddy` (Competitive Landscape nav remains active highlight).

## VI-04-M integrity corrections

- Declared scope and portfolio math now share one population (org-wide only when Organization snapshot pin matches; otherwise explicit focal-only).
- Forecast joins require application-identity compatibility; withdrawn/unresolved strings are ineligible; no estimable strings → unavailable (not zero totals).
- Composition segments use current SCD evidence separately from official initial contention; awards unsupported → null (not authoritative zero); missing contention overlay → null exposure.
- Organization Jaccard requires a known counterpart set population (otherwise null).
- Opening brief shows scale / exposure / conditional middle DUM; scenario comparison is proportional; contributor bars follow the selected band.

## Verified SCD publication figures (post VI-04-M)

Active claim pin: `snap-aps-2026-applications-string-confirmation-v1` · observed `2026-11-19`

| Measure | Value |
| --- | --- |
| Applications filed | 77 |
| Distinct original / selected strings | 77 / 77 |
| In official initial contention | 56 |
| Distinct official sets touched | 56 |
| Portfolio exposure | 56/77 = **72.73%** |
| Round footprint | 56/226 = **24.78%** |
| Award outcomes supported | no (`awardedApplications: null`) |
| Scope mode | `focal-applicant` (Organization pin incompatible with SCD) |

### Forecast join (Adjusted V2 primary · snapshot 2026-12-07)

Eligibility correction did **not** change SCD totals versus VI-04: all 77 selected strings remained eligible; 76 estimated with compatible application IDs.

| Band | Portfolio DUM (Σ estimated) |
| --- | --- |
| Low | 214,336 |
| Middle | 449,038 |
| High | 917,361 |

Coverage: 76 estimated / 77 eligible (1 unestimated ≠ 0; 0 ineligible). Current SCD contested middle share 85.22%; uncontested 14.78%. Forecast-snapshot contested share 85.22% (separately labeled).

## Verification evidence

Local rendered captures: `docs/assets/vi-04-godaddy-portfolio/` (includes `vi04m-*` opening / scenario / mobile).  
Isolated `npm run verify`: pass (184 test files; `/godaddy` in build).

## Remaining limitations

- Live SCD publication remains focal-only because Organization resolution pin is Reveal Day — correct fail-closed behavior.
- Multi-Applicant org-wide aggregation is verified via synthetic regression fixture (live GoDaddy confirmed mapping is still single Applicant).
- Official award/launch dates unavailable in supported fields.
- Portfolio DUM remains conditional/experimental.

## Unchanged

- Forecast formulas, publication selectors, Legacy routes
- Applicant / Organization profile routes
- Contention / Registry Market primary destinations
- No new acquisition pipeline or production mutation
