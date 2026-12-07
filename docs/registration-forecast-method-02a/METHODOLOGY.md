# RIH-FCAST-METHOD-02A — Experimental Adjusted Forecast

**Status:** Source implementation / gated preview only. **Not** authorized to replace production Forecast (`real-data-v1` Modern / Historic / Blend).

## What changed

Adjusted V2 introduces an evidence-informed planning model:

1. **Raw measured demand** — unchanged ActiveDNS seven-TLD suffix matches (Nov 7 panel).
2. **Assumed purity** — provisional planning profiles (not measured rates):
   - General / unreviewed: 50% / 75% / 100%
   - Morphological / ambiguous: 2% / 10% / 25%
3. **Adjusted Demand** = Raw × Assumed Purity
4. **Estimated ~4-year DUM** (ordinary shelf / registrar distribution) =
   `round(Raw × Purity_band × ShelfMultiplier_band)` with Toyroom shelf-class reference **0.15 / 0.20 / 0.29** ([source](https://toyroom.ai/research/next-round)).

No renewal percentage is applied on top of the shelf multipliers (the external reference already reflects mature registry sizes).

## Morphological-risk watchlist (initial)

Centralized in `src/lib/fixtures/forecast-method-02a/purity-profiles-v1.json`:

| Label | Why flagged |
| --- | --- |
| ion | Extremely common English morphological ending |
| age | Common compound ending (package, language, …) |
| ent | Common ending (content, present, …) |
| ity | Nominalizing / morphological ending |
| king | Embedded fragment (parking, banking, …) |
| hop | Short commercial/morphological fragment (shop, …) |
| line | Extremely common compound ending (online, …) |

This list is **not exhaustive**. Unflagged strings are **not** verified pure.

## What is preserved

- November 17, 2026 SCD applications and 1,126 selected/current strings
- ActiveDNS aggregate SHA pin and measured counts
- 39-registry Historic GA+4 cohort benchmark (shown for context; **not** averaged into V2)
- Closed-brand withhold, withdrawn exclusion, replacement-current universe, contested-without-winner
- Production `real-data-v1` artifact, selectors, and Modern/Historic/Blend calculations

## Preview access

```bash
NODE_ENV=development \
RIH_FORECAST_LOCAL_PREVIEW=1 \
RIH_FORECAST_ADJUSTED_V2_PREVIEW=1 \
npm run dev
```

Then open `/forecast/adjusted` (or `/tools/registry-intelligence-hub/forecast/adjusted` behind the hub basePath).

Without `RIH_FORECAST_ADJUSTED_V2_PREVIEW=1`, the route returns HTTP 404.

## Comparison report

```bash
npx tsx src/registration-forecast-adjusted-v2/compare-cli.ts
```

Writes:

- `docs/registration-forecast-method-02a/COMPARISON.md`
- `.data/registration-forecast/method-02a/adjusted-v2-comparison.json` (gitignored)

## Limitations / remaining risks

- Assumed purity is a sensitivity assumption, not observed purity.
- Shelf multipliers are an external observational reference, not RIH-validated intervals.
- Cross-TLD overlap, geographic/professional TAM, registrar placement evidence, and year-by-year renewal modeling are deferred.
- Do not present Adjusted V2 numbers as an authoritative cap on possible registrations.
