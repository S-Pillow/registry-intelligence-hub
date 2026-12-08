# RIH-FCAST-METHOD-02B — Public Forecast V2 activation

**Status:** Source prepared. **Not** marked deployed or publicly activated in this ticket.

## Primary versus Legacy

| Experience | Route | Content |
| --- | --- | --- |
| **Primary Adjusted V2** | `/forecast`, `/forecast/[label]` when `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` | Experimental Adjusted Forecast (METHOD-02A model, unchanged) |
| **Legacy Forecast** | `/forecast/legacy`, `/forecast/legacy/[label]` | Preserved Modern / Historic / Blend exploratory methodology |
| **Development preview** | `/forecast/adjusted*` | Still gated by `RIH_FORECAST_ADJUSTED_V2_PREVIEW=1` only |

Default when unset: **`legacy`** (current production behavior).

## Configuration selector

```bash
RIH_FORECAST_PRIMARY_EXPERIENCE=legacy        # default
RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2   # public primary = Adjusted V2
```

Rules:

- Does **not** bypass `RIH_FORECAST_PUBLICATION_ENABLED` / local-preview publication gates.
- Does **not** bypass SHA-pinned `real-data-v1` verification.
- Does **not** replace `RIH_FORECAST_ADJUSTED_V2_PREVIEW` (dev preview remains separate).
- Missing/corrupt real-data catalog under `adjusted-v2` **fails closed** (no silent Modern substitute).

## Public route contract

- Existing `/forecast/[label]` links keep working; under activation they open Adjusted V2 detail.
- Explicit `?model=historic|blend|modern` on `/forecast` redirects to `/forecast/legacy?model=…` when primary is `adjusted-v2`.
- `/forecast/legacy` is never treated as an extension named `legacy`.
- Unknown labels remain HTTP 404.
- Public V2 UI omits development-preview banners; retains experimental / assumed-purity disclosures.

## Methodology (unchanged from METHOD-02A)

- Adjusted Demand = raw ActiveDNS matches × assumed purity (General 50/75/100% or Morphological 2/10/25%).
- Est. ~4-year DUM = `round(raw × purity × Toyroom shelf 0.15/0.20/0.29)`.
- Historic 39-registry band is context only.
- Watchlist, purity rates, shelf multipliers, SCD/ActiveDNS identities, and `real-data-v1` artifact are **not** modified by 02B.

## Activation prerequisites

1. METHOD-02A source deployed with V2 still gated off (verified).
2. This 02B source approved, merged, and deployed with **`RIH_FORECAST_PRIMARY_EXPERIENCE=legacy`** (or unset).
3. Confirm existing `/forecast` Modern/Historic/Blend still healthy.
4. Then set `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` via the established production env/PM2 procedure and restart **only** `registry-intelligence-hub`.

## Production smoke checklist (post-activation)

- [ ] `/forecast` shows Adjusted V2 overview (1,126 strings; no development-preview banner)
- [ ] `/forecast/hub` middle DUM **32,985**; `/forecast/ion` middle **25,358** with morph warning
- [ ] `/forecast/legacy` shows Modern/Historic/Blend
- [ ] `/forecast/legacy/hub` legacy detail works
- [ ] `/forecast?model=historic` lands on legacy historic rankings
- [ ] `/forecast/adjusted` still **404** unless preview flag enabled
- [ ] Forecast artifact SHA `aaec35ef…bbb11c` and selector `real-data-v1` unchanged
- [ ] Explore `.ion` / `.ent` search counts unchanged

## Rollback

Restore `RIH_FORECAST_PRIMARY_EXPERIENCE=legacy` (or unset) and restart `registry-intelligence-hub` with the established PM2 procedure.

Do **not** alter `.data` SCD/Forecast artifacts or replace `real-data-v1` for rollback.

## Remaining risks

- Assumed purity and shelf multipliers remain planning/external references, not validated intervals.
- Short-ending strings outside the watchlist may still rank high under General purity.
- Operators must not confuse `RIH_FORECAST_ADJUSTED_V2_PREVIEW` with public activation.
