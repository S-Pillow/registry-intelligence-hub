# RIH-FCAST-METHOD-02B — Public Forecast V2 activation

**Status:** **ACCEPTED** — Public primary Forecast activated as Experimental Adjusted Forecast V2 on **2026-12-08 UTC**. Legacy Modern / Historic / Blend preserved at `/forecast/legacy`.

## Primary versus Legacy

| Experience | Route | Content |
| --- | --- | --- |
| **Primary Adjusted V2** | `/forecast`, `/forecast/[label]` when `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` | Experimental Adjusted Forecast (METHOD-02A model, unchanged) |
| **Legacy Forecast** | `/forecast/legacy`, `/forecast/legacy/[label]` | Preserved Modern / Historic / Blend exploratory methodology |
| **Development preview** | `/forecast/adjusted*` | Still gated by `RIH_FORECAST_ADJUSTED_V2_PREVIEW=1` only |

## Production activation record

| Fact | Value |
| --- | --- |
| PR | [#16](https://github.com/S-Pillow/registry-intelligence-hub/pull/16) **MERGED** (fast-forward) |
| Approved / merged application SHA | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| Verified `main` baseline before merge | `a03316fd2ed7ca8e19e0d77c4de0ff97429df44b` |
| Deployed source | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| Prior production source | `dafc8c177f091ff390ebc9057d604a734bf72b42` |
| New BUILD_ID | `9b8uGex2TeF4c5dOsnKqN` |
| Prior BUILD_ID | `9cEGFhlhwRNiVHyOIhfAo` |
| Pre-deploy backup | `/root/backups/rih-fcast-method-02b-pre-20261208T051848Z` |
| Activation timestamp (UTC) | **2026-12-08T05:23:00Z** (selector flip after legacy-mode deploy acceptance) |
| Persisted primary selector | `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` (host `env` + ecosystem + `pm2 save`) |
| Publication selector / artifact | `real-data-v1` / `aaec35ef…bbb11c` **unchanged** |
| V2 development preview | unset / disabled (`RIH_FORECAST_ADJUSTED_V2_PREVIEW`) |
| Nginx / unrelated PM2 apps | not modified / not restarted |

## Configuration selector

```bash
RIH_FORECAST_PRIMARY_EXPERIENCE=legacy        # default / rollback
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
- Legacy table and Middle comparison chart links both target `/forecast/legacy/[label]`.

## Methodology (unchanged from METHOD-02A)

- Adjusted Demand = raw ActiveDNS matches × assumed purity (General 50/75/100% or Morphological 2/10/25%).
- Est. ~4-year DUM = `round(raw × purity × Toyroom shelf 0.15/0.20/0.29)`.
- Historic 39-registry band is context only.
- Watchlist (22 strings), purity rates, shelf multipliers, SCD/ActiveDNS identities, and `real-data-v1` artifact are **not** modified by 02B.

## Activation sequence (executed)

1. FF-merge PR #16 at approved SHA; CodeQL / language analysis passed; Codex re-review on `a874c62` had no unresolved findings; Bugbot neutral due to usage limit (documented).
2. Host backup of prior build/source/env evidence.
3. Deploy `a874c62` with `RIH_FORECAST_PRIMARY_EXPERIENCE=legacy` and confirm Modern/Historic/Blend + Explore gates.
4. Flip selector to `adjusted-v2`, restart only `registry-intelligence-hub`, persist via `pm2 save`.
5. Public acceptance + desktop/mobile screenshots under `docs/registration-forecast-method-02b/screenshots/prod-activation-20261208/`.

## Production smoke checklist (post-activation)

- [x] `/forecast` shows Adjusted V2 overview (1,126 strings; no development-preview banner)
- [x] `/forecast/hub` middle DUM **32,985**; `/forecast/ion` middle **25,358** with morph warning
- [x] `/forecast/legacy` shows Modern/Historic/Blend
- [x] `/forecast/legacy/hub` legacy detail works
- [x] Legacy Middle comparison chart links stay on `/forecast/legacy/[label]`
- [x] `/forecast?model=historic` (and modern/blend) land on legacy rankings
- [x] `/forecast/adjusted` still **404** unless preview flag enabled
- [x] Forecast artifact SHA `aaec35ef…bbb11c` and selector `real-data-v1` unchanged
- [x] Explore `.ion` / `.ent` search counts unchanged (**5** / **1**)

### Accepted middle DUM regression (primary V2)

| Extension | Middle DUM |
| --- | ---: |
| .hub | 32,985 |
| .lab | 30,575 |
| .ion | 25,358 |
| .ent | 10,328 |
| .age | 5,849 |
| .indigenous | 24 |

## Rollback

Restore `RIH_FORECAST_PRIMARY_EXPERIENCE=legacy` (or unset) in `/etc/registry-intelligence-hub/env` and ecosystem, then `pm2 restart registry-intelligence-hub --update-env && pm2 save`.

If the deployed application build itself is defective, restore from `/root/backups/rih-fcast-method-02b-pre-20261208T051848Z` per that backup’s `ROLLBACK.md`.

Do **not** alter `.data` SCD/Forecast artifacts or replace `real-data-v1` for rollback.

## Remaining risks

- Assumed purity and shelf multipliers remain planning/external references, not validated intervals.
- Short-ending strings outside the watchlist may still rank high under General purity.
- Operators must not confuse `RIH_FORECAST_ADJUSTED_V2_PREVIEW` with public activation.
