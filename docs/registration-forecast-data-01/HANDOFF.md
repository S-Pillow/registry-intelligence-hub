# RIH-FCAST-DATA-02 — Extend Real Registration Evidence (+ model correction)

Continues DATA-01 on `feature/rih-fcast-data-01`.

## Domain panel coverage
ActiveDNS snapshot **2026-11-07**, demand panel:

`.net`, `.org`, `.info`, `.biz`, `.app`, `.dev`, **`.com`** (76,447,469 declared domains; SHA `97e43c6e…f6bfd5`).

Measured fixture: `src/lib/fixtures/forecast-real-data-02/measured-demand-panel-com.json` (pin-verified).

## Historical cohort (GA-anchored v2)
- Seed: 40 open/generic 2012-round labels with curated **general-availability** anchors (not first MRR)
- Included: **39** at documented GA + 48 months (±3)
- Skipped: **1** (`.news` — no transactions CSV periods on ICANN registry-reports page)
- Y≈4 band (p25/p50/p75): **79,891 / 189,289 / 623,088**
- Artifact: `src/lib/fixtures/forecast-real-data-02/historic-y4-cohort-v2.json`
- Anchors: `src/lib/forecast-historic-launch-anchors.ts`

Counterexamples corrected (first MRR ≠ launch):
- `.app`: first MRR `2015-07` → GA `2018-05-08` → Y4 `2022-05` Totals **1,296,202** (was wrongly 472,872 @ 2019-07)
- `.icu`: first MRR `2015-05` → GA `2018-05-29` → Y4 `2022-05` Totals **1,120,953**

Also rechecked: `.xyz` GA `2014-06` → `2018-06` Totals **2,056,860**; `.club` GA `2014-05` → `2018-05` Totals **1,257,523**.

Stale v1 first-MRR+48 fixture removed — not loaded.

## Working model counts (SCD universe)
| Model | Status | Strings with scenarios |
| --- | --- | --- |
| Modern | **experimental** | 792 (exploratory heuristic ≈ 1.347 / 3.641 / 9.057) |
| Historic | available | 805 (shared cohort **reference benchmark**; brands excluded) |
| Blend | **experimental** | 792 (0.5/0.5; does not outrank weaker input) |

Modern cross-era (GA+48 MRR ÷ Nov 2026 ActiveDNS demand) ratios are an **exploratory heuristic**, not validated prospective factors. Legacy 0.8/1.9/3.2 factors are **not** applied to the `.com`-inclusive panel.

## Numerical example (`.ace`)
- Measured (panel incl. `.com`): **178,295**
- Modern (exploratory): 240,225 / 649,196 / 1,614,872
- Historic (shared benchmark): 79,891 / 189,289 / 623,088
- Blend (exploratory): 160,058 / 419,243 / 1,118,980

## Integration fixes
- Aggregate pin SHA verified before accept
- Unmeasured SCD strings retained as `demand_unavailable` (not dropped / not zero-filled)
- Real-data preview failure does **not** silently fall back to the example candidate catalog

## Boundaries
Production release artifact and publication gate untouched. No merge/deploy.

## Verification (focused)
- Launch-anchor correction: `.app` / `.icu` GA+4 CSV Totals match fixture
- GA-anchored recount for `.xyz` / `.club`
- Focused model vitest + `npm run build`

## Screenshot
`docs/registration-forecast-data-01/overview-desktop.png` (prior DATA-02 overview; layout unchanged)
