# RIH-FCAST-DATA-02 — Extend Real Registration Evidence

Continues DATA-01 on `feature/rih-fcast-data-01`.

## Domain panel coverage
ActiveDNS snapshot **2026-11-07**, demand panel:

`.net`, `.org`, `.info`, `.biz`, `.app`, `.dev`, **`.com`** (76,447,469 declared domains; SHA `97e43c6e…f6bfd5`).

Measured fixture: `src/lib/fixtures/forecast-real-data-02/measured-demand-panel-com.json` (pin-verified).

## Historical cohort
- Seed: 40 open/generic 2012-round labels resolved from ICANN registry-reports index
- Included: **39** with first-MRR-period + 48 months (±3)
- Skipped: **1** (`.news` — index page is not a registry-report transactions page)
- Y≈4 band (p25/p50/p75): **88,016 / 233,305 / 613,988**
- Artifact: `src/lib/fixtures/forecast-real-data-02/historic-y4-cohort-v1.json`

Example checked against source CSV: `.xyz` 2018-02 Totals `total-domains` = **2,221,567**.

## Working model counts (SCD universe)
| Model | Status | Strings with scenarios |
| --- | --- | --- |
| Modern | available | 792 (calibrated factors ≈ 1.762 / 4.174 / 9.041) |
| Historic | available | 805 (cohort benchmark; brands excluded) |
| Blend | available | 792 (0.5/0.5 Modern+Historic) |

Legacy 0.8/1.9/3.2 factors are **not** applied to the `.com`-inclusive panel.

## Numerical example (`.ace`)
- Measured (panel incl. `.com`): **178,295**
- Modern: 314,220 / 744,251 / 1,611,879
- Historic: 88,016 / 233,305 / 613,988
- Blend: 201,118 / 488,778 / 1,112,934

## Integration fixes
- Aggregate pin SHA verified before accept
- Unmeasured SCD strings retained as `demand_unavailable` (not dropped / not zero-filled)
- Real-data preview failure does **not** silently fall back to the example candidate catalog

## Boundaries
Production release artifact and publication gate untouched. No merge/deploy.

## Verification (focused)
- SCD cohort: 1,126 selected current / 1,452 active / 152 deactivated / 10 withdrawn
- Suffix recount: demand panel incl. `.com`; aggregate pin in `measured-demand-panel-com.pin.json`
- Historic check: `.xyz` 2018-02 Totals `total-domains` = 2,221,567 vs cohort artifact
- Missing-data: unmeasured retained as `demand_unavailable`; real-data load fail-closed (no example fallback)
- Focused vitest (40) + `npm run build` passed

## Screenshot
`docs/registration-forecast-data-01/overview-desktop.png` (Historic tab; DATA-02)
