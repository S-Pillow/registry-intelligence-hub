# Experimental registration forecast — production release record

**Status:** **ACCEPTED REAL-DATA PRODUCTION RELEASE** (public forecast publication enabled).
Completed **2026-11-30 UTC** (RIH-FCAST-DATA-PROD). UI navigation correction deployed **2026-12-07 UTC** (RIH-FCAST-UXFIX-01). Explore/Search correction deployed **2026-12-07 UTC** (RIH-SCD-SEARCH-01). Adjusted V2 gated source deployed **2026-12-08 UTC** (RIH-FCAST-METHOD-02A). Public Adjusted V2 primary activated **2026-12-08 UTC** (RIH-FCAST-METHOD-02B); Legacy Forecast preserved at `/forecast/legacy`. December ActiveDNS snapshot publication activated **2026-12-09 UTC** (RIH-FCAST-DATA-04) as `real-data-v2`.

This document is the durable release record and operational reference.

## RIH-FCAST-DATA-04 production deployment and December activation (2026-12-09 UTC)

**Status:** **ACCEPTED** — PR #18 merged; approved source deployed; December ActiveDNS measured evidence activated as `real-data-v2` for Adjusted V2 primary. November `real-data-v1` artifact retained for rollback and Legacy archive. Methodology, purity, shelf multipliers, SCD inventory, and historic cohort unchanged.

| Fact | Value |
| --- | --- |
| PR | [#18](https://github.com/S-Pillow/registry-intelligence-hub/pull/18) **MERGED** |
| `main` at merge / deployed source | `ad5d3962a579e97f46b3f106f45677c10812760a` |
| Prior production source | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| New BUILD_ID | `nj7qICO-EdTlyTXyC3oBt` |
| Prior BUILD_ID | `9b8uGex2TeF4c5dOsnKqN` |
| Pre-deploy backup | `/root/backups/rih-fcast-data-04-pre-20261209T050828Z` |
| Primary experience (persisted) | `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` |
| Publication selector (persisted) | `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` |
| December publication artifact SHA-256 | `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940` |
| November publication artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` (**unchanged**) |
| December source evaluated aggregate SHA-256 | `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5` |
| Derived compact fixture SHA-256 | `2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e` |
| ActiveDNS snapshot (primary) | **2026-12-07** |
| ActiveDNS snapshot (Legacy archive) | **2026-11-07** |
| Nginx / unrelated PM2 apps | not modified / not restarted |

### Deploy sequence (Builder-observed)

1. Preflight: verified live baseline `a874c62…` / BUILD_ID `9b8uGex2…` / selectors `real-data-v1` + `adjusted-v2`; November hub middle **32,985**.
2. Verified DATA-03 aggregate, November artifact, committed December artifact SHAs; reproduced generation with fixed `SOURCE_COMMIT` / `GENERATED_AT` (matching hashes).
3. Forecast regression + typecheck + lint + nice-priority production build on shared host after explicit resource decision (disk ~6.6 GiB free).
4. Backup under `/root/backups/rih-fcast-data-04-pre-20261209T050828Z`.
5. Deploy detached `ad5d396…` with `real-data-v1` still selected; BUILD_ID `nj7qICO-EdTlyTXyC3oBt`; verified November primary + Legacy.
6. Installed SHA-verified December artifact alongside November (November not overwritten).
7. Activated `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` in `/etc/registry-intelligence-hub/env` + ecosystem; `pm2 startOrReload … --update-env`; `pm2 save`.

### Accepted live verification after activation

- `/forecast` **200** Adjusted V2 December evidence; `.hub` middle **46,462**; December 7 snapshot; source-coverage disclosure present
- `/forecast/hub` **200** December coverage + December 7 evidence
- `/forecast/legacy` **200** November 7 evidence; no December coverage disclosure
- `/forecast/legacy/ace` Modern **240,225 / 649,196 / 1,614,872**; Historic **79,891 / 189,289 / 623,088**
- Selectors persisted in host env, ecosystem, and `pm2 save` dump as `real-data-v2` + `adjusted-v2`
- November artifact SHA unchanged; Explore/Command Center healthy; only `registry-intelligence-hub` restarted

### Rollback

```bash
# Preferred selector rollback
RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1
RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2
# then: pm2 startOrReload /etc/registry-intelligence-hub/ecosystem.config.cjs --update-env && pm2 save
```

Full application rollback: `/root/backups/rih-fcast-data-04-pre-20261209T050828Z/ROLLBACK.md`.

## RIH-FCAST-METHOD-02B production deployment and public activation (2026-12-08 UTC)

**Status:** **ACCEPTED** — PR #16 fast-forward merged; approved source deployed; Experimental Adjusted Forecast V2 activated as public primary Forecast. Modern/Historic/Blend preserved as Legacy Forecast. No forecast methodology, purity, shelf, SCD, or ActiveDNS changes.

| Fact | Value |
| --- | --- |
| PR | [#16](https://github.com/S-Pillow/registry-intelligence-hub/pull/16) **MERGED** (fast-forward) |
| `main` at merge / deployed source | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| Prior production source | `dafc8c177f091ff390ebc9057d604a734bf72b42` |
| New BUILD_ID | `9b8uGex2TeF4c5dOsnKqN` |
| Prior BUILD_ID | `9cEGFhlhwRNiVHyOIhfAo` |
| Pre-deploy backup | `/root/backups/rih-fcast-method-02b-pre-20261208T051848Z` |
| Primary experience (persisted) | `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` |
| V2 preview env | absent / disabled (`RIH_FORECAST_ADJUSTED_V2_PREVIEW` unset; `RIH_FORECAST_LOCAL_PREVIEW=0`) |
| Public `/forecast/adjusted` | **HTTP 404** (expected) |
| Forecast selector / artifact | `real-data-v1` / `aaec35ef…bbb11c` unchanged |
| Browser payload / graph / ActiveDNS | `0c33394b…a31cbd` / `1d8ba53c…f80ad` / `70d5b837…d35a1` unchanged |
| Nginx / unrelated PM2 apps | not modified / not restarted |

### Deploy sequence (Builder-observed)

1. Preflight: remote `main` = `a03316f…`; PR head = `a874c62…`; CodeQL + Analyze passed; Codex re-review completed with no unresolved findings; Bugbot skipped (usage limit).
2. Fast-forward merge PR #16 → `main` at `a874c62…`.
3. Host backup of prior `.next` / BUILD_ID / source / forecast env evidence.
4. Deploy detached `a874c62…` with `RIH_FORECAST_PRIMARY_EXPERIENCE=legacy`; BUILD_ID `9b8uGex2TeF4c5dOsnKqN`; pre-activation gate passed (Modern/Historic/Blend on `/forecast`, `.ace` Modern **240,225 / 649,196 / 1,614,872**, Explore `.ion`=5 / `.ent`=1, adjusted preview 404).
5. Activate `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2`; restart only `registry-intelligence-hub`; `pm2 save`.

### Accepted live verification after activation

- `/forecast` **200** Adjusted V2; **1,126** selected/current; no development-preview banner; experimental / assumed-purity disclosures present
- Middle DUM: `.hub` **32,985**, `.lab` **30,575**, `.ion` **25,358**, `.ent` **10,328**, `.age` **5,849**, `.indigenous` **24**; morph warnings on `.ion` / `.ent`
- `/forecast/legacy` **200** Modern/Historic/Blend; `/forecast/legacy/hub` legacy detail; Middle comparison chart links remain under `/forecast/legacy/[label]`
- `/forecast?model=modern|historic|blend` → **307** to `/forecast/legacy?model=…` (requested model preserved)
- `/forecast/adjusted`, `/forecast/adjusted/ion`, unknown labels → **404**
- Command Center and Explore healthy; screenshots in `docs/registration-forecast-method-02b/screenshots/prod-activation-20261208/`

## RIH-FCAST-METHOD-02A production deployment (2026-12-08 UTC)

**Status:** **ACCEPTED** — Gated Experimental Adjusted Forecast V2 source deployed; public Forecast remains `real-data-v1` Modern/Historic/Blend. `RIH_FORECAST_ADJUSTED_V2_PREVIEW` not enabled.

| Fact | Value |
| --- | --- |
| PR | [#15](https://github.com/S-Pillow/registry-intelligence-hub/pull/15) **MERGED** (fast-forward) |
| `main` at merge | `dafc8c177f091ff390ebc9057d604a734bf72b42` |
| Deployed source | `dafc8c177f091ff390ebc9057d604a734bf72b42` |
| Prior production source | `8aa86100bd0be7b5b2cf4c65858c78aa70a259e9` |
| New BUILD_ID | `9cEGFhlhwRNiVHyOIhfAo` |
| Prior BUILD_ID | `MRxPyX39HY1B1U6Pa5dLY` |
| Pre-deploy backup | `/root/backups/rih-fcast-method-02a-pre-20261208T032438Z` |
| V2 preview env | absent / disabled (`RIH_FORECAST_ADJUSTED_V2_PREVIEW` unset; `RIH_FORECAST_LOCAL_PREVIEW=0`) |
| Public `/forecast/adjusted` | **HTTP 404** (expected) |
| Forecast selector / artifact | `real-data-v1` / `aaec35ef…bbb11c` unchanged |
| Browser payload / graph | `0c33394b…a31cbd` / `1d8ba53c…f80ad` unchanged |
| Nginx / unrelated PM2 apps | not modified / not restarted |

### Accepted live verification (Builder-observed)

- Command Center, Explore, Forecast overview/detail HTTP healthy
- Explore `.ion` = **5**, `.ent` = **1**
- Forecast overview: **1,126** selected/current; Modern / Historic / Blend available
- `.ace` Modern unchanged: **240,225 / 649,196 / 1,614,872**
- V2 routes `/forecast/adjusted` and `/forecast/adjusted/ion` return **404**
- V2 modules present in deployed source; no public Forecast nav bypass

## RIH-SCD-SEARCH-01 production deployment (2026-12-07 UTC)

**Status:** **ACCEPTED** — Explore/Search exact TLD discoverability fix deployed; SCD browser payload and Forecast publication identities unchanged.

| Fact | Value |
| --- | --- |
| PR | [#14](https://github.com/S-Pillow/registry-intelligence-hub/pull/14) **MERGED** (fast-forward) |
| `main` at merge | `8aa86100bd0be7b5b2cf4c65858c78aa70a259e9` |
| Deployed source | `8aa86100bd0be7b5b2cf4c65858c78aa70a259e9` |
| Prior production source | `3b1906501ccab9c440568d9e64a1ce80df7b0f6e` |
| New BUILD_ID | `MRxPyX39HY1B1U6Pa5dLY` |
| Prior BUILD_ID | `l9tiqzNE6eITbRBz02pCk` |
| Pre-deploy backup | `/root/backups/rih-scd-search-01-pre-20261207T112047Z` |
| Browser payload SHA-256 | `0c33394b…a31cbd` unchanged |
| Application graph hash | `1d8ba53c…f80ad` unchanged |
| Forecast selector / artifact | `real-data-v1` / `aaec35ef…bbb11c` unchanged |
| Nginx / unrelated PM2 apps | not modified / not restarted |

### Accepted live Explore verification (Builder-observed)

| Search | Records |
| --- | ---: |
| `.ion` / `ion` | **5** (4 Active applied-`ion`; 1 Withdrawn `.bit` with deactivated replacement-`ion`) |
| `.ent` / `ent` | **1** (`XL2625T-T60418`) |
| `indigenous` | **1** |
| `indi` | **3** |
| `XL2625T-T43580` | **1** |
| `XYZ.COM` | **139** |

Also confirmed: empty Explore order stable; region/IDN filters work; Command Center loads; Forecast still shows **1,126** selected/current strings with Modern/Historic/Blend.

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


## Current production release facts (accepted DATA-04 activation, 2026-12-09 UTC)

This table reflects the accepted activation record above; it is not a fresh independent host inspection. Earlier dated deployment and smoke sections below remain historical evidence for their stated dates.

| Fact | Value |
| --- | --- |
| Production source (detached) | `ad5d3962a579e97f46b3f106f45677c10812760a` (DATA-04, PR #18; later `0aed04e` is docs only) |
| Production BUILD_ID | `nj7qICO-EdTlyTXyC3oBt` |
| Primary experience | **`adjusted-v2`** via `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2` |
| Active publication release | **`real-data-v2`** via `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` |
| December publication artifact SHA-256 | `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940` |
| December artifact path (host) | `.data/registration-forecast/publication/experimental-registration-forecast-real-data-v2.json` |
| December source aggregate / derived fixture SHA-256 | `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5` / `2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e` |
| November rollback and Legacy artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` (retained, unchanged) |
| Publication gate | **`RIH_FORECAST_PUBLICATION_ENABLED=1`** (live) |
| Local / Adjusted V2 preview gates | Off (DATA-04 live acceptance) |
| Public / Legacy overviews | https://forgeforward.app/tools/registry-intelligence-hub/forecast / https://forgeforward.app/tools/registry-intelligence-hub/forecast/legacy |
| PM2 application | `registry-intelligence-hub` only; selectors persisted in env, ecosystem and PM2 dump |
| SCD applications snapshot | `snap-aps-2026-applications-string-confirmation-v1` (unchanged) |
| Browser payload SHA-256 | `0c33394b0e8eccfa615ba1eca532ca44eb38bfc3769e3d602d96d9eff3a31cbd` (unchanged) |
| Application graph hash | `1d8ba53c6042e9ed13cf012b15ac1ec6b74eb2f272a548cf8c217fed8d2f80ad` (unchanged) |
| Historic cohort | GA-anchored v2, **39** registries (Legacy archive) |

### Observed model coverage

| Surface | Availability | Notes |
| --- | --- | --- |
| Primary Adjusted V2 | public primary | 792 adjusted estimates; 22-string morphological watchlist |
| Legacy Modern | experimental (archive) | 792 strings with scenarios |
| Legacy Historic | available (shared cohort benchmark) | 805 |
| Legacy Blend | experimental (archive) | 792 |

Selected current strings: **1,126**.

### Historical live HTTP / browser smoke (Builder-observed, 2026-11-30 UTC)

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
| METHOD-02B pre-deploy backup | `/root/backups/rih-fcast-method-02b-pre-20261208T051848Z` (`.next` + BUILD_ID + PM2 evidence; prior source `dafc8c1…` / BUILD `9cEGFhlhwRNiVHyOIhfAo`) |
| METHOD-02A pre-deploy backup | `/root/backups/rih-fcast-method-02a-pre-20261208T032438Z` (`.next` + BUILD_ID + PM2 evidence; prior source `8aa8610…` / BUILD `MRxPyX39HY1B1U6Pa5dLY`) |
| SEARCH-01 pre-deploy backup | `/root/backups/rih-scd-search-01-pre-20261207T112047Z` (`.next` + BUILD_ID + PM2 evidence; prior source `3b19065…` / BUILD `l9tiqzNE6eITbRBz02pCk`) |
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
