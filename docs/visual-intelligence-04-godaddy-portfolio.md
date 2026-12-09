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

## Verified SCD publication figures (preview)

Active claim pin: `snap-aps-2026-applications-string-confirmation-v1` · observed `2026-11-19T03:14:23.180Z`

| Measure | Value |
| --- | --- |
| Applications filed | 77 |
| Distinct original / selected strings | 77 / 77 |
| In official initial contention | 56 |
| Distinct official sets touched | 56 |
| Portfolio exposure | 56/77 = **72.73%** |
| Round footprint | 56/226 = **24.78%** |
| Award outcomes supported | no (0 awarded; date unavailable) |
| Scope mode | `focal-applicant` (Organization concentration pin-incompatible with SCD) |

### Competitive (Applicant grain)

Top shared-set counterparts: Link Freedom Group Ltd (19, Jaccard 0.143), Intercap Registry Inc. (15, 0.171), XYZ.COM LLC (14, 0.126), Radix Technologies Inc SEZC (13, 0.157), ShortDot (Ireland) Limited (13, 0.194).

Organization counterparts: unavailable under SCD pin (explicit UI notice).

### Forecast join (Adjusted V2 primary · snapshot 2026-12-07)

| Band | Portfolio DUM (Σ estimated) |
| --- | --- |
| Low | 214,336 |
| Middle | 449,038 |
| High | 917,361 |

Coverage: 76 estimated / 77 distinct selected (1 unestimated ≠ 0). Contested middle share 85.22%; uncontested 14.78%. Top middle contributors: `.hub` 46,462 (10.35%), `.therapy` 19,067, `.ops` 16,793, `.park` 14,249, `.ship` 14,162.

## Verification evidence

Local rendered captures: `docs/assets/vi-04-godaddy-portfolio/`  
Payload (local `next start` HTML): `/godaddy` ≈ 2.09 MB vs Command Center ≈ 9.8 MB and Forecast ≈ 3.45 MB on the same preview.

Isolated verify: lint 0 errors; typecheck pass; tests 1,786 passed / 8 skipped after known `content-store` temp-sweep flake re-run; build includes `/godaddy`.

## Remaining limitations

- Organization concentration / pair counterparts require a publication-compatible Organization pin; SCD preview correctly falls back to focal-Applicant scope with an explicit limitation.
- Official award/launch dates unavailable in supported fields — stated plainly.
- Portfolio DUM remains conditional/experimental with no cannibalization or award adjustment.

## Unchanged

- Forecast formulas, publication selectors, Legacy routes
- Applicant / Organization profile routes
- Contention / Registry Market primary destinations
- No new acquisition pipeline or production mutation
