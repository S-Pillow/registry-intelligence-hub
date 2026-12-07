# Experimental registration forecast — production release record

**Status:** **ACCEPTED REAL-DATA PRODUCTION RELEASE** (public forecast publication enabled).
Completed **2026-11-30 UTC** (RIH-FCAST-DATA-PROD). UI navigation correction deployed **2026-12-07 UTC** (RIH-FCAST-UXFIX-01).

This document is the durable release record and operational reference.

## RIH-FCAST-UXFIX-01 production deployment (2026-12-07 UTC)

**Status:** **ACCEPTED** — Forecast Hub navigation / methodology UI correction deployed; forecast data and publication selector unchanged.

| Fact | Value |
| --- | --- |
| PR | [#13](https://github.com/S-Pillow/registry-intelligence-hub/pull/13) **MERGED** (fast-forward) |
| `main` at merge | `3b1906501ccab9c440568d9e64a1ce80df7b0f6e` |
| Deployed source | `3b1906501ccab9c440568d9e64a1ce80df7b0f6e` |
| Prior production source | `ad5930c02b31e04bb7a101a58bf61da17c87d058` |
| New BUILD_ID | `l9tiqzNE6eITbRBz02pCk` |
| Prior BUILD_ID | `_jTAHRH7hWYcPl1xg-q39` |
| Pre-deploy backup | `/root/backups/rih-fcast-uxfix-01-pre-20261207T103906Z` |
| Publication selector | `real-data-v1` unchanged |
| Real-data artifact SHA-256 | `aaec35ef…bbb11c` unchanged |
| Nginx / unrelated PM2 apps | not modified / not restarted |

### Accepted live verification (Builder-observed)

- Command Center primary nav includes **Forecast**; click opens real-data overview
- Overview: **1,126** selected/current SCD strings; Modern/Historic/Blend available
- Modern & Blend labeled experimental; Historic labeled shared 39-registry benchmark
- Methodology: measured ActiveDNS vs modeled estimates; `.com` included; factors `1.347 / 3.641 / 9.057`
- `/forecast/indigenous` detail → Forecast nav returns same real-data overview
- No legacy example catalog; no development-preview banner
- HTTP 200 on Command Center, Explore, Forecast overview/detail

### Known residual

- Lightweight `command-center-forecast-entry` (“Open Registration Forecast”) sits on the classic Command Center title block and is **not shown** on the live Orientation V2 Command Center surface. Primary-nav Forecast satisfies the authorized acceptance path.


## Current production release facts (observed)

| Fact | Value |
| --- | --- |
| Production source (detached) | `3b1906501ccab9c440568d9e64a1ce80df7b0f6e` (RIH-FCAST-UXFIX-01 UI correction; PR #13 FF into `main`) |
| Accepted catalog baseline embedded in artifact | `39f076cb63e9cc7a1341d5561125a32289c62357` (unchanged) |
| Production BUILD_ID | `l9tiqzNE6eITbRBz02pCk` |
| Active publication release | **`real-data-v1`** via `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1` (**unchanged**) |
| Real-data artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` (**unchanged**) |
| Real-data artifact path (host) | `.data/registration-forecast/publication/experimental-registration-forecast-real-data-v1.json` |
| Manifest identity | `experimental-registration-forecast-real-data-v1` (`src/lib/fixtures/forecast-real-data-02/release-manifest-real-data-v1.json`) |
| Publication gate | **`RIH_FORECAST_PUBLICATION_ENABLED=1`** (live) |
| Local preview gate | Off (`RIH_FORECAST_LOCAL_PREVIEW=0`) |
| Public overview | https://forgeforward.app/tools/registry-intelligence-hub/forecast |
| PM2 application | `registry-intelligence-hub` only (Node **22.23.2**; persisted via host ecosystem + `env_file` + `pm2 save`) |
| SCD applications snapshot | `snap-aps-2026-applications-string-confirmation-v1` (present on host) |
| ActiveDNS aggregate pin | `70d5b83733de86f8b9253b40f590e84fcefcecae9a72cc8495fc8aa2ce5d35a1` (seven-TLD panel incl. `.com`) |
| Historic cohort | GA-anchored v2, **39** registries |

### Observed model coverage

| Model | Availability | Strings with scenarios |
| --- | --- | --- |
| Modern | experimental | 792 |
| Historic | available (shared cohort benchmark) | 805 |
| Blend | experimental | 792 |

Selected current strings: **1,126**.

### Accepted live HTTP / browser smoke (Builder-observed, 2026-11-30 UTC)

| Route | Result |
| --- | --- |
| `/forecast` | **200** SCD real-data overview (no development-preview banner) |
| `/forecast?model=modern` | **200** experimental Modern |
| `/forecast?model=historic` | **200** GA-anchored shared benchmark |
| `/forecast?model=blend` | **200** experimental Blend |
| `/forecast/ace` | **200** detail with applicant links + three models |
| `/forecast/zzznolabelxyz` | **404** |
| Command Center (`/` follow redirect) | **200** |
| Explore | **200** |
| Applicant `?name=XYZ.COM%20LLC` | **200** |

### Accepted `.ace` Low / Middle / High

- Modern (experimental): **240,225 / 649,196 / 1,614,872**
- Historic (shared benchmark): **79,891 / 189,289 / 623,088**
- Blend (experimental): **160,058 / 419,243 / 1,118,980**

### Backup / rollback

| Item | Location |
| --- | --- |
| UXFIX-01 pre-deploy backup | `/root/backups/rih-fcast-uxfix-01-pre-20261207T103906Z` (`.next` + BUILD_ID + PM2 evidence; prior source `ad5930c…` / BUILD `_jTAHRH7hWYcPl1xg-q39`) |
| DATA-PROD pre-deploy backup | `/root/backups/rih-fcast-data-prod-pre-20261130T140107Z` |
| Prior mid-panel source SHA | `360021d720dd9af0ba2a57d78325714dfcd5d3c5` |
| Prior mid-panel BUILD_ID | `RIi1jQHCv9i0QKF60LhuY` |
| Prior v1 artifact (still on host) | `.data/registration-forecast/publication/experimental-registration-forecast-release-v1.json` |
| Prior v1 SHA-256 | `748a691d4d38fef346e56bcfbc2b084d0f1788b4f7d038b7516b631a3f3cb383` |

**v1 remains recoverable:** set `RIH_FORECAST_PUBLICATION_RELEASE=v1` (or unset), keep publication enabled, restart only `registry-intelligence-hub`. Do not delete the v1 artifact.

### Release checklist (DATA-PROD)

- [x] Production readiness confirmed against live host (prior SHA/artifact/gate/PM2/Node/SCD)
- [x] Real-data release artifact generated + SHA pinned in source
- [x] Production loader + selector merged via FF (`ad5930c…`, PR #11)
- [x] Host backup recorded
- [x] Source/build installed at `/root/registry_hub`
- [x] Real-data artifact staged outside `public/` and SHA-verified
- [x] Selector activated; local preview remains off
- [x] PM2 RIH-only restart; process healthy; env persisted (`pm2 save`)
- [x] Public/browser acceptance smoke passed
- [ ] Host reboot persistence drill — **not performed**

### Explicit qualifications

- Modern and Blend remain **experimental** exploratory heuristics; Historic remains a **shared GA+4 cohort reference benchmark**, not a string-specific validated forecast.
- Raw ActiveDNS lists are not redistributed; production serves the derived release artifact only.
- Corrupt-artifact HTTP **503** fail-closed behavior is implemented in loader/proxy; not destructively retested against the live production artifact during this activation.
- Nginx was not modified.

## Prior mid-panel v1 release (rollback target)

| Fact | Value |
| --- | --- |
| Source | `360021d720dd9af0ba2a57d78325714dfcd5d3c5` |
| BUILD_ID | `RIi1jQHCv9i0QKF60LhuY` |
| Artifact SHA-256 | `748a691d4d38fef346e56bcfbc2b084d0f1788b4f7d038b7516b631a3f3cb383` |
| Panel | `.net` `.org` `.info` `.biz` `.app` `.dev` (no `.com`) |
| Factors | 0.8 / 1.9 / 3.2 |

## Source-usage pointer

`docs/activedns-forecast-source-usage.md`

## Experimental methodology (operator-readable)

Measured matches count existing domains whose second-level names equal or literally end with a proposed extension string on the ActiveDNS demand panel (`.net`, `.org`, `.info`, `.biz`, `.app`, `.dev`, `.com`). Modern Low/Middle/High multiply that count by an exploratory cross-era heuristic (~1.347 / 3.641 / 9.057). Historic Low/Middle/High are the shared p25/p50/p75 band from 39 GA-anchored 2012-round registries near year four. Blend is an equal-weight exploratory combination and does not increase validity beyond its inputs.
