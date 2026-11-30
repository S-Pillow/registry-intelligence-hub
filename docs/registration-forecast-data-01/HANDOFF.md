# RIH-FCAST-DATA-01 — Real 2026 Forecast Integration

## Sources
- **Applications:** ICANN String Confirmation Day browser payload `snap-aps-2026-applications-string-confirmation-v1` (published 2026-11-17; retrieved 2026-11-18). Contention overlay `snap-aps-2026-contention-string-confirmation-v1`.
- **ActiveDNS:** Mid-panel aggregate `.data/suffix-demand/rih-fcast-04b-2026-11-07-observed-aggregate.json` (snapshot 2026-11-07; panel `.net .org .info .biz .app .dev`).
- **MRR:** Governing market-baseline publication (as-of 2026-10-27, source period 2026-06). Used for existing-registry base context only.

## Application coverage
- Observed 1614 / official 1615 (1 known-excluded). Gap retained honestly.
- Active 1452 · Deactivated 152 · Withdrawn 10.
- Selected current strings (forecast units): 1126 (including brand-designated).
- Brand-closed (scenarios withheld): 321.
- Historical context rows (deactivated originals + withdrawn): 162.

## Model results
| Model | Status | Notes |
| --- | --- | --- |
| **Modern** | Experimental / available | ActiveDNS measured matches × experimental 0.8 / 1.9 / 3.2 factors for word-like labels |
| **Historic** | Unavailable | Governing MRR publication has ≤24 months of recent periods (2024-07..2026-06) — not adequate post-delegation depth for reproducible ~year-four benchmarks. Exact-label existing registry bases shown as context only (not Y+4). |
| **Blend** | Unavailable | Requires both Modern and Historic scenario bands; not invented when Historic is missing |

## Production boundary
- Does **not** overwrite `.data/registration-forecast/publication/experimental-registration-forecast-release-v1.json`.
- Does **not** change `RIH_FORECAST_PUBLICATION_ENABLED` gate behavior.
- Real-data projection loads under local preview (`RIH_FORECAST_LOCAL_PREVIEW=1`); disable with `RIH_FORECAST_REAL_DATA=0` to force the SHA-pinned unpublished candidate.

## Screenshots
- `overview-desktop.png` — SCD coverage, model tabs, rankings
- `detail-ace-desktop.png` — Modern scenarios + Historic/Blend unavailable + applicant links

## Verification
1. Current vs deactivated/withdrawn: current universe from `buildForecastUnits` / selected-current; historical context separate.
2. Representative calc: `.acc` measured 1450 → Low 1160 / Middle 2755 / High 4640 (= round(1450×0.8/1.9/3.2)).
3. Missing evidence never zero-filled into rankings.
4. Focused vitest + `npm run build` passed.
