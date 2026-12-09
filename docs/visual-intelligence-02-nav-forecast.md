# VI-02 — Navigation and Forecast Intelligence

**Branch:** `feature/rih-vi-02-nav-forecast-intelligence`  
**Baseline:** `959247a` (main / production after VI-01B-D)  
**Scope:** Feature-branch presentation only — no production deploy in this unit.

## Design thesis

RIH is a visual intelligence research product. VI-02 replaces inconsistent chrome and card-grid Forecast grammar with:

1. **One shared navigation system** — Forge/Forward brand, Tools → `https://forgeforward.app/tools`, Hub primary destinations, Data & methodology, and compact mobile navigation with keyboard-accessible sheet dismissal.
2. **Editorial Forecast hierarchy** — first screen answers what we estimate, what was observed, which assumptions apply, which scenarios result, and why December vs Legacy differ — without changing Accepted Forecast mathematics.

### Material visual decisions

- **Shared chrome:** `HubAppChrome` owns Forge header + primary nav for Command Center and all `HubStandaloneChrome` surfaces (profiles, Forecast, Compare).
- **Changes:** removed from primary nav; `/changes` remains; linked from Command Center updates and Data & methodology.
- **Duplicate Explore CTAs:** consolidated “Explore applications” / “Search records” (both `/explore`) into a single Explore applications action.
- **Forecast display face:** Source Serif 4 (`--font-forecast-display`) for research headlines; Forge mono brand preserved.
- **Atmosphere:** cool mist page field + ink hero / evidence panels (teal accent `#007d65` / `#72dfb4`) — not purple gradients or cream-terracotta editorial clichés.
- **Calculation:** connected five-step flow (measured → assumption → derived → assumption → scenario) with measured/assumption/scenario tonal distinction and short reveal motion.
- **Scenarios:** proportional range bars with exact L/M/H values; explicitly not a confidence interval.
- **Motion:** scoped CSS reveal/grow; `prefers-reduced-motion: reduce` keeps full information without animation. No fabricated numeric counters.

## Unchanged Forecast contracts

- Adjusted V2 math, purity profiles, shelf multipliers, publication selectors (`real-data-v2`, `adjusted-v2`).
- Legacy Modern / Historic / Blend routes and November artifact.
- `.hub` middle scenario **46,462** (authoritative model rounding).
- Change Intelligence freshness behavior and publication values.

## Navigation coverage

Primary: Command Center, Explore, Competitive Landscape, Registry Market, Contention, Forecast (+ Data & methodology).  
Also chrome-covered: applicant/org profiles, Compare, Forecast overview/detail/legacy, Changes (no primary highlight), Data Health.

## Verification evidence

Local rendered captures (not production): `docs/visual-intelligence-02/screenshots/`

| File | Content |
| --- | --- |
| `01-forecast-overview-desktop.png` | Editorial overview + evidence |
| `02-forecast-calculation-desktop.png` | `.hub` connected calculation (46,462 middle) |
| `03-forecast-scenarios-desktop.png` | L/M/H scenario range |
| `04-forecast-methodology-desktop.png` | Glossary / reading the model |
| `05-forecast-nav-desktop.png` | Active Forecast + Tools chrome |
| `06-forecast-calculation-motion.webm` | Calculation reveal + string switch |
| `07`–`09` | Mobile overview, nav, menu |
| `10`–`13` | Shared nav on CC / Explore / Data Health / Changes |

`.hub` middle-band parity checked in UI and unit test: 309,746 × 75% → 232,310 × 20% → **46,462**.

Isolated `npm run verify`: lint 0 errors; typecheck pass; tests 1,764 passed / 8 skipped (one unrelated `content-store` temp-sweep flake passed on re-run); build pass. Workspace claim actuality was aside’d during verify so promoted `.data` did not contaminate unpublished fixtures.
