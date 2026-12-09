# RIH-FCAST-DATA-04 — December Snapshot Publication Preparation

**Status:** Preparation complete; **production activated 2026-12-09 UTC** as `real-data-v2` (see `PRODUCTION-ACTIVATION.md`).  
**Merged main / deployed source:** `ad5d3962a579e97f46b3f106f45677c10812760a`  
**Baseline main (pre-merge):** `2f778b44540e889c75a0e337b67426406c72790a`  
**Live publication selector after activation:** `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` (primary evidence December 7, 2026; Legacy remains November 7)

Attribution: **Source: ActiveDNS — https://activedns.net/**

---

## 1. Approved source evidence

| Identity | Value |
| --- | --- |
| Production application SHA (locked) | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| Production BUILD_ID | `9b8uGex2TeF4c5dOsnKqN` |
| Primary experience | `adjusted-v2` |
| Live publication selector | `real-data-v1` |
| SCD applications snapshot | `snap-aps-2026-applications-string-confirmation-v1` |
| Contention snapshot | `snap-aps-2026-contention-string-confirmation-v1` |
| Historic cohort | `forecast-historic-y4-cohort-v2` (39 included) |
| November aggregate SHA-256 | `70d5b83733de86f8b9253b40f590e84fcefcecae9a72cc8495fc8aa2ce5d35a1` |
| November publication artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` |
| December evaluated aggregate (DATA-03) | `.data/suffix-demand/activedns-data-03/rih-fcast-data-03-2026-12-07-demand-panel-com-aggregate.json` |
| December evaluated aggregate SHA-256 | `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5` |
| DATA-03 file verification | 7/7 passed |
| Measured candidate labels | 1,166 |
| Selected/current Forecast strings | 1,126 |

Raw ActiveDNS lists were **not** reacquired. Generation reuses the verified DATA-03 aggregate only.

---

## 2. December aggregate and release identities

| Artifact | Path | SHA-256 |
| --- | --- | --- |
| Source evaluated aggregate | `.data/suffix-demand/activedns-data-03/rih-fcast-data-03-2026-12-07-demand-panel-com-aggregate.json` | `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5` |
| Derived compact measured fixture | `src/lib/fixtures/forecast-real-data-04/measured-demand-panel-com-2026-12-07.json` | `2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e` |
| Compact fixture pin | `src/lib/fixtures/forecast-real-data-04/measured-demand-panel-com-2026-12-07.pin.json` | records derived SHA + source evaluated SHA |
| Staged publication artifact | `.data/registration-forecast/staging/fcast-data-04/experimental-registration-forecast-real-data-v2.json` | `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940` |
| Committed fixture copy (tests) | `src/lib/fixtures/forecast-real-data-04/experimental-registration-forecast-real-data-v2.json` | same as staged |
| Publication manifest | `.data/registration-forecast/staging/fcast-data-04/release-manifest-real-data-v2.json` (also under fixtures) | references release SHA above |
| Future production target (not installed) | `.data/registration-forecast/publication/experimental-registration-forecast-real-data-v2.json` | — |

**Release ID:** `experimental-registration-forecast-real-data-v2`  
**Snapshot date:** `2026-12-07`  
**Panel declared domains:** 138,839,133 (prior November panel: 89,779,441)  
**Overall ActiveDNS source domains (index metadata):** 274,748,751

### Deterministic transformation

1. Verify DATA-03 aggregate SHA and 7/7 file records.
2. Build compact measured fixture (sorted label/count pairs + provenance). Verify exact label/count equivalence to the evaluated aggregate (1,166 rows).
3. Load immutable November `real-data-v1` publication artifact (SHA `aaec35ef…`).
4. Overlay December measured counts onto the November catalog strings.
5. **Freeze** November Modern / Historic / Blend scenario bands (no Modern recalibration).
6. Package `real-data-v2` release + manifest with fixed `SOURCE_COMMIT` / `GENERATED_AT`.

Do not conflate source evaluated aggregate SHA with the derived compact fixture SHA.

---

## 3. Reproducible generation

```bash
SOURCE_COMMIT=2f778b44540e889c75a0e337b67426406c72790a \
GENERATED_AT=2026-12-09T00:00:00.000Z \
npm run forecast-stage-real-data-v2
```

Expected output SHAs:

- compact fixture: `2c6c3590eca3482eb899d060e77dbda9c46dd17d1ea7090e03e4c0a741c3644e`
- release artifact: `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940`

Re-running with identical inputs must reproduce identical artifact bytes.

---

## 4. November and December release separation

| Selector | Artifact | Primary Adjusted V2 measured evidence | Legacy Modern/Historic/Blend |
| --- | --- | --- | --- |
| `real-data-v1` (current production) | November publication | November 7 | November 7 |
| `real-data-v2` (staged) | December publication | December 7 | November 7 archive |

- Separate release IDs, paths, manifests, and expected SHA-256 pins.
- Missing/corrupt/mismatched December artifacts fail closed (no silent November substitution under the v2 selector).
- Explicit rollback: `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1`.

### Selector compatibility

- `real-data-v2` is intended with `RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2`.
- When primary experience is legacy and `real-data-v2` is selected, `/forecast` serves the November `real-data-v1` archive to avoid mixed-snapshot Modern/Historic/Blend views.
- `/forecast/legacy*` always resolves to the immutable November archive when publication is enabled.
- `RIH_FORECAST_ADJUSTED_V2_PREVIEW` remains an independent development gate.

---

## 5. Legacy archive behavior

Legacy overview, detail, comparison chart, and model-query redirects preserve November snapshot context.

- `.ace` Modern remains 240,225 / 649,196 / 1,614,872.
- Historic reference remains 79,891 / 189,289 / 623,088.
- Primary V2 “Earlier Modern” values continue to reflect the November Legacy Modern band (frozen in the December overlay catalog).

---

## 6. Coverage interpretation

December primary pages disclose expanded ActiveDNS observation coverage (~138.8M seven-TLD panel vs ~89.8M in November). Changes in estimated registrations reflect expanded observation coverage and must not be read as equivalent growth in actual registration demand. Methodology and planning assumptions are unchanged.

Disclosures bind to validated release provenance (`snapshotDate=2026-12-07` / derived fixture identity). November selection does not show December coverage copy.

---

## 7. Regression results (accepted DATA-03 middles)

| Extension | November middle | December middle |
| --- | ---: | ---: |
| .hub | 32,985 | 46,462 |
| .lab | 30,575 | 45,005 |
| .ion | 25,358 | 39,438 |
| .ent | 10,328 | 16,157 |
| .age | 5,849 | 9,096 |
| .indigenous | 24 | 38 |
| .therapy | 12,566 | 19,067 |
| .wellness | 11,764 | 17,605 |
| .coaching | 10,221 | 15,463 |
| .corp | 12,246 | 18,826 |
| .sign | 4,876 | 7,406 |
| .any | 24,149 | 37,702 |
| .way | 13,636 | 21,085 |
| .ish | 10,610 | 16,326 |

Also verified in automated coverage:

- 1,166 measured labels in compact fixture
- 1,126 selected/current strings
- 792 Adjusted V2 estimated strings
- Top six: hub, lab, ion, any, labs, way
- Morphological-risk labels in top 20: ion, ent
- November rollback restores November primary middles
- Preview gate independence retained

---

## 8. Deployment and activation (executed 2026-12-09 UTC)

Executed on the production host; durable record: `PRODUCTION-ACTIVATION.md` and `docs/registration-forecast-production-release.md`.

1. Merged PR #18 → `ad5d396…`.
2. Backed up production to `/root/backups/rih-fcast-data-04-pre-20261209T050828Z`.
3. Deployed with `real-data-v1` still selected; BUILD_ID `nj7qICO-EdTlyTXyC3oBt`.
4. Verified November primary and Legacy behavior.
5. Installed SHA-verified December artifact alongside November.
6. Activated `RIH_FORECAST_PUBLICATION_RELEASE=real-data-v2` (kept `adjusted-v2`).
7. Verified December primary and November Legacy behavior.
8. Persisted selectors via host env, ecosystem, and `pm2 save`.

---

## 9. Rollback procedure

```bash
RIH_FORECAST_PUBLICATION_RELEASE=real-data-v1
RIH_FORECAST_PRIMARY_EXPERIENCE=adjusted-v2
```

Confirm November artifact SHA-256 remains `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c`.  
Rollback of the source snapshot must not require reverting Adjusted V2 methodology.

---

## 10. Remaining limitations

- Compact fixture omits raw domain lists (by design).
- December Modern/Historic/Blend bands are intentionally frozen November estimates; only measured counts drive Adjusted V2.
- Normalized frequencies remain comparative analytical evidence only (not used to re-normalize published forecasts to November panel size).
- Expanded December observation coverage must not be interpreted as equivalent registration-demand growth.

---

## 11. Execution location note

Preparation, generation, tests, and local verification for this ticket ran in the workspace host under `/root/rih-hist-org-lineage-1-godaddy-neustar-1a5a4e6`. Generation used the already-verified DATA-03 aggregate (no raw-list rescan). Disk headroom was confirmed before writing staged artifacts (~6.7 GiB free at start of preparation).
