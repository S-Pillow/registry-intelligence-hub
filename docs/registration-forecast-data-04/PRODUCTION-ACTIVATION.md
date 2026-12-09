# RIH-FCAST-DATA-04 — Production activation record

**Status:** **ACCEPTED** — December `real-data-v2` activated in production.  
**Activated:** 2026-12-09 UTC  
**Deployed source:** `ad5d3962a579e97f46b3f106f45677c10812760a`  
**BUILD_ID:** `nj7qICO-EdTlyTXyC3oBt`

See also: `docs/registration-forecast-production-release.md` (canonical production release record).

## Live identities after activation

| Item | Value |
| --- | --- |
| Prior source / BUILD_ID | `a874c62…` / `9b8uGex2TeF4c5dOsnKqN` |
| Publication selector | `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` |
| Primary experience | `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` |
| December artifact | `.data/registration-forecast/publication/experimental-registration-forecast-real-data-v2.json` |
| December artifact SHA-256 | `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940` |
| November artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` (retained) |
| Pre-deploy backup | `/root/backups/rih-fcast-data-04-pre-20261209T050828Z` |

## Accepted checks

- Primary `.hub` middle **46,462**; December 7 evidence; source-coverage disclosure
- Legacy November 7 evidence; `.ace` Modern **240,225 / 649,196 / 1,614,872**; Historic **79,891 / 189,289 / 623,088**
- Selectors persisted via `/etc/registry-intelligence-hub/env`, ecosystem, and `pm2 save`

## Rollback

Set `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1`, keep `adjusted-v2`, then:

```bash
pm2 startOrReload /etc/registry-intelligence-hub/ecosystem.config.cjs --update-env && pm2 save
```
