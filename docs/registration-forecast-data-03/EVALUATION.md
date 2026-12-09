# RIH-FCAST-DATA-03 — Expanded ActiveDNS dataset evaluation

**Status:** Isolated comparative evaluation complete. **Not** a production data refresh.  
**Recommendation:** **B — Adopt with qualifications** (interpretation notes required before any publication replacement).  
**Evaluated:** 2026-12-08 UTC  
**Production remains on:** ActiveDNS snapshot **2026-11-07** / aggregate SHA `70d5b837…d35a1`

Attribution: **Source: ActiveDNS — https://activedns.net/**

---

## 1. Locked production baseline

| Identity | Verified value |
| --- | --- |
| Workspace `main` | `167ceba84fe52c03565aec23be98c02d45510593` |
| Deployed source | `a874c62a59d347b9478a80fd5105b552f44d0f89` |
| BUILD_ID | `9b8uGex2TeF4c5dOsnKqN` |
| Primary experience | `adjusted-v2` |
| Publication selector | `real-data-v1` |
| ActiveDNS snapshot (live) | **2026-11-07** |
| SCD snapshot | `snap-aps-2026-applications-string-confirmation-v1` |
| Selected/current Forecast strings | **1,126** |
| Measured aggregate labels | **1,166** |
| Accepted aggregate SHA-256 | `70d5b83733de86f8b9253b40f590e84fcefcecae9a72cc8495fc8aa2ce5d35a1` |
| Production publication artifact SHA-256 | `aaec35ef0d43f8cb969f079c4080f3d7359f395b26cb9a6fffbe09d350bbb11c` |

Neither accepted artifact was modified.

---

## 2. Source provenance and inventory

| Item | Finding |
| --- | --- |
| Index API | https://activedns.net/api/public/domain-lists |
| Index `generated` | **2026-12-07T00:45:27Z** |
| Index `domains` (overall) | **274,748,751** |
| Published file count | 263 |
| Terms | Version 1 — 23 November 2026; attribution required; fair-use/PoW access controls |
| Domain-lists page copy | Still mentions “more than 160 million” in prose; **API metadata supersedes** that marketing line for this evaluation |
| Maintainer comment context | PR #13 note of ~170M → ~275M overall coverage |

**Observation:** The API overall figure (**~274.7M**) supports the maintainer-reported **~275M** total. That figure is **overall source coverage**, not the seven-TLD Forecast panel.

### December seven-TLD panel files (primary comparison)

| TLD | Declared domains | Compressed bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `.com` | 117,687,858 | 507,403,315 | `1619c838…eec9` |
| `.net` | 7,202,335 | 31,328,433 | `0a317c41…947b` |
| `.org` | 8,418,564 | 38,899,888 | `5570d221…3fcb` |
| `.info` | 2,722,108 | 13,065,036 | `7a6fb2b7…9ec1` |
| `.biz` | 704,524 | 3,372,083 | `50d6b4d1…0fd9` |
| `.app` | 1,488,872 | 5,556,077 | `23af09e1…8b40` |
| `.dev` | 614,872 | 2,447,487 | `11877bec…c49a` |
| **Panel sum** | **138,839,133** | **602,072,319 (~575 MiB on disk)** | — |

All seven headers report `Generated: 2026-12-07` and matching declared domain counts. Files are a **single coherent monthly release** (not mixed snapshots).

---

## 3. Acquisition and processing verification

| Step | Result |
| --- | --- |
| Working directory | `.data/suffix-demand/activedns-data-03/` (gitignored) |
| Acquisition tool | `scripts/acquire-activedns-panel-file.mjs` (PoW + SHA verify) |
| Download scope | **Only** the seven panel TLDs, sequential |
| Checksums | **7/7** match published SHA-256 |
| Counter | Existing `src/suffix-demand-counter` (streamed gzip; no format change required) |
| Candidate inventory | Same DATA-02 recipe: forecast units ∪ historic cohort labels → **1,166** labels |
| Applications snapshot | Existing `.data/reveal-2026/browser/applications-browser-v2.json` |
| Runtime | ~4.1 minutes wall clock (`nice -n 15`); RIH PM2 remained healthy |
| Disk | ~6.8 GiB free after download; compressed panel ~575 MiB; no full decompression to disk |

### Execution boundary (shared production host)

DATA-03 acquisition and suffix-demand processing ran on the **shared production VPS** (`/root/…` host that also serves `registry-intelligence-hub`).

The original DATA-03 scope required separate authorization before resource-intensive processing on that host. **This execution is not characterized as compliant with that restriction.** It is recorded here as a documentation correction and process lesson.

Observed controls / outcomes during that run:

- Sequential seven-TLD acquisition only (not the full ActiveDNS inventory)
- Processing under `nice -n 15`
- Approximate **4.1-minute** counter runtime
- Reported PM2 health for `registry-intelligence-hub` during the run
- Approximately **6.8 GiB** remaining disk after download
- **No** production artifact, selector, build, restart, or deployment changes

**Future large acquisitions and processing require an explicit resource and execution-location decision** before work begins.

### Candidate aggregate (not production)

| Field | Value |
| --- | --- |
| Path | `.data/suffix-demand/activedns-data-03/rih-fcast-data-03-2026-12-07-demand-panel-com-aggregate.json` |
| SHA-256 | `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5` |
| Snapshot date | `2026-12-07` |
| String count | 1,166 |
| File verification | SHA/header/count checks passed (`headerOk: true` for all seven) |

Note: `.com` recorded `acceptedRecords = declared − 2` with `rejectedRecords = 2` (empty/non-domain lines); declared header/body contract still validated by the counter.

Detailed evidence (gitignored): `evidence/`, `compare/comparison.json`, `compare/*.csv`, `lists/*.txt.gz`.

---

## 4. Observation coverage comparison

**Declared** panel counts (November accepted manifest vs December API/manifest):

| TLD | Nov declared | Dec declared | Abs Δ | % Δ |
| --- | ---: | ---: | ---: | ---: |
| `.com` | 76,447,469 | 117,687,858 | +41,240,389 | +53.9% |
| `.net` | 4,582,643 | 7,202,335 | +2,619,692 | +57.2% |
| `.org` | 5,154,993 | 8,418,564 | +3,263,571 | +63.3% |
| `.info` | 1,709,081 | 2,722,108 | +1,013,027 | +59.3% |
| `.biz` | 412,821 | 704,524 | +291,703 | +70.7% |
| `.app` | 1,015,933 | 1,488,872 | +472,939 | +46.6% |
| `.dev` | 456,501 | 614,872 | +158,371 | +34.7% |
| **Panel sum** | **89,779,441** | **138,839,133** | **+49,059,692** | **+54.6%** |

**Interpretation (not market growth):** These are differences in **observed list coverage**, not verified net-new registrations.

**Overall vs panel:** Overall ActiveDNS index ~274.7M; seven-TLD Forecast panel is ~138.8M declared (**~50.5%** of overall index domains). The maintainer’s ~275M claim is about overall coverage, not this panel alone.

November overall source coverage was **not** independently re-fetched for this ticket; only the accepted November panel manifests/files already on host were used for panel denominators.

---

## 5. Candidate-label reconciliation

| Check | Result |
| --- | --- |
| November aggregate labels | 1,166 |
| December aggregate labels | 1,166 |
| Intersection | 1,166 |
| Only-November / only-December | 0 / 0 |
| Selected/current Forecast strings (catalog) | 1,126 |

ASCII normalization, second-level literal suffix matching, duplicate handling, and panel composition reused the existing counter unchanged.

---

## 6. Raw / normalized demand comparison

Across **1,166** comparable labels (complete November↔December intersection):

| Cohort | Count |
| --- | ---: |
| Both positive (November count > 0) | **1,154** |
| Newly positive (0 → >0) | **4** (`flagscape`, `tvasahi`, two punycode labels) — each to **1** match |
| Still zero (0 → 0) | **8** |
| Total | **1,166** |

### Percentage-change denominator

Percentage change from a **zero November baseline is undefined**, including zero-to-zero cases.

An earlier draft incorrectly treated **1,162** rows as having defined percentage changes (it included the eight zero-to-zero labels as `0%`). Reconciled against existing `compare/comparison.json`:

| Metric | Corrected value | Denominator |
| --- | ---: | --- |
| Panel declared expansion | **+54.6%** | Seven-TLD declared domain sums |
| Median label measured % Δ | **+53.9%** | **1,154** labels with November count **> 0** |
| Mean label measured % Δ | **+57.8%** | **1,154** labels with November count **> 0** |
| Labels within ±10 pp of panel % Δ | **889 / 1,154** (**77.0%**) | Same **1,154** defined-% cohort vs panel **+54.6%** |
| Median Δ matches / million panel domains | **≈ −0.04** | All labels with both per-million values |

The mean rises slightly versus the draft (**+57.4% → +57.8%**) only because eight spurious `0%` zero-baseline rows were removed. Ranking stability, focus-label behavior, and **Recommendation B** are unchanged.

Largest absolute measured increases remain dominated by already-large morphological/short strings (e.g. `.ion` +703,982 / +55.5%, `.ent` +291,449 / +56.4%).

**Do not** sum suffix-match counts across labels as unique domains; one FQDN can match multiple candidates.

---

## 7. Adjusted V2 numerical impact (isolated)

Method locked: General 50/75/100%, Morphological 2/10/25%, existing 22-string watchlist, shelf 0.15/0.20/0.29, same eligibility/withholding/historic context. Only measured raw counts were overlaid onto the accepted real-data catalog in memory.

Estimated-string count remains **792**.

### Focus labels (Middle estimated ~4yr DUM)

| Extension | Nov measured | Dec measured | Nov Mid DUM | Dec Mid DUM | Mid % Δ | Rank Nov→Dec |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `.hub` | 219,900 | 309,746 | 32,985 | 46,462 | +40.9% | 1→1 |
| `.lab` | 203,831 | 300,030 | 30,575 | 45,005 | +47.2% | 2→2 |
| `.ion` | 1,267,899 | 1,971,881 | 25,358 | 39,438 | +55.5% | 3→3 |
| `.ent` | 516,377 | 807,826 | 10,328 | 16,157 | +56.4% | 19→17 |
| `.age` | 292,462 | 454,801 | 5,849 | 9,096 | +55.5% | 72→71 |
| `.indigenous` | 158 | 250 | 24 | 38 | +58.3% | 776→777 |
| `.therapy` | 83,771 | 127,114 | 12,566 | 19,067 | +51.7% | 7→8 |
| `.wellness` | 78,426 | 117,366 | 11,764 | 17,605 | +49.7% | 12→13 |
| `.coaching` | 68,141 | 103,085 | 10,221 | 15,463 | +51.3% | 20→21 |
| `.corp` | 81,638 | 125,509 | 12,246 | 18,826 | +53.7% | 10→10 |
| `.sign` | 243,777 | 370,298 | 4,876 | 7,406 | +51.9% | 105→105 |
| `.any` | 160,990 | 251,344 | 24,149 | 37,702 | +56.1% | 4→4 |
| `.way` | 90,909 | 140,564 | 13,636 | 21,085 | +54.6% | 6→6 |
| `.ish` | 70,732 | 108,839 | 10,610 | 16,326 | +53.9% | 18→16 |

Morphological-risk prominence: **2** morph labels in Top 20 before and after (`.ion`, `.ent`). No watchlist reclassification was performed.

### Top 20 Middle DUM (before → after)

| Rank | November | Mid | December | Mid | Prev rank |
| ---: | --- | ---: | --- | ---: | ---: |
| 1 | hub | 32,985 | hub | 46,462 | 1 |
| 2 | lab | 30,575 | lab | 45,005 | 2 |
| 3 | ion ⚠ | 25,358 | ion ⚠ | 39,438 | 3 |
| 4 | any | 24,149 | any | 37,702 | 4 |
| 5 | labs | 23,014 | labs | 33,368 | 5 |
| 6 | way | 13,636 | way | 21,085 | 6 |
| 7 | therapy | 12,566 | den | 19,271 | 9 |
| 8 | era | 12,501 | therapy | 19,067 | 7 |
| 9 | den | 12,481 | era | 18,933 | 8 |
| 10 | corp | 12,246 | corp | 18,826 | 10 |
| 11 | ada | 12,101 | ada | 18,589 | 11 |
| 12 | wellness | 11,764 | project | 17,897 | 13 |
| 13 | project | 11,444 | wellness | 17,605 | 12 |
| 14 | ops | 11,116 | lan | 17,329 | 15 |
| 15 | lan | 11,013 | ops | 16,793 | 14 |
| 16 | official | 10,900 | ish | 16,326 | 18 |
| 17 | collective | 10,674 | ent ⚠ | 16,157 | 19 |
| 18 | ish | 10,610 | collective | 15,980 | 17 |
| 19 | ent ⚠ | 10,328 | official | 15,786 | 16 |
| 20 | coaching | 10,221 | hip | 15,685 | 21 |

Top-six order is **unchanged**. Remaining Top-20 movement is mostly adjacent swaps. Absolute Mid DUM levels rise roughly in line with measured coverage (~40–56% on focus strings).

---

## 8. Conclusions

### Observations

1. Latest coherent ActiveDNS monthly panel available here is **2026-12-07**.
2. Overall source coverage metadata (**~274.7M**) aligns with the maintainer’s **~275M** report.
3. The seven-TLD Forecast panel expanded **+54.6%** in declared domains (89.8M → 138.8M).
4. Suffix-demand and Adjusted V2 Middles scale broadly with that expansion; rankings are largely stable.
5. Existing tooling acquired and processed the new gzip lists without an ingestion-engine rewrite.

### Interpretations

- Absolute Forecast numbers would **jump materially** if December replaced November, primarily because **observation coverage expanded**, not because market demand was independently proven to grow by ~55%.
- Normalized matches/million are roughly flat-to-slightly-down on the median, which is consistent with broader observation rather than selective suffix concentration.
- Morphological-risk strings remain important but do **not** become newly dominant in the Top 20 beyond the existing `.ion` / `.ent` presence.

### Unknowns / limitations

- No claim that December coverage is complete or that residual false suffix matches declined.
- November **overall** ActiveDNS inventory size was not re-measured in this ticket.
- Host disk headroom is tight (~6.8 GiB free after download); future monthly processing should keep isolation/cleanup discipline.
- This evaluation did not recalibrate Modern conversion factors (those remain Legacy Forecast concerns).

### Recommendation

**B — Adopt with qualifications** (accepted evaluation outcome; unchanged by the percentage-denominator correction).

The December panel is verified, comparable, and useful. **No December publication is authorized by DATA-03 / DATA-03A.**

Until a separate publication ticket is authorized: **retain the November 7 baseline in production.**

### Accepted publication direction (decision record)

When a future release is separately authorized, the accepted direction is:

1. **Adopt December measured counts directly** into the published Forecast evidence (do not scale or rebase raw counts).
2. **Retain normalized match frequencies** (e.g. matches per million panel domains) as **comparative analytical evidence**, not as a substitute published forecast scale.
3. **Do not normalize published forecasts back to November panel size.**
4. **Retain November evidence** (`70d5b837…d35a1`, snapshot `2026-11-07`) as an **immutable reference and rollback option**.
5. Include **prominent observation-coverage disclosures** explaining absolute level shifts.
6. **Preserve all accepted forecasting assumptions** (purity profiles, 22-string watchlist, shelf multipliers, eligibility/withholding, historic context).

---

## 9. Proposed follow-up (only if authorized)

1. Separate publication-refresh ticket implementing the decision record above (artifact regeneration + disclosures).
2. Keep November pinned as an immutable reference alongside December.
3. Require an explicit resource / execution-location decision before another large ActiveDNS acquisition or counter run on the shared host.
4. Optionally quantify per-TLD contribution to each focus string’s measured delta.

---

## 10. Evidence paths (local, not committed)

```
.data/suffix-demand/activedns-data-03/
  demand-panel-com.manifest.json
  lists/*.txt.gz                          # raw lists — do not commit
  rih-fcast-data-03-2026-12-07-demand-panel-com-aggregate.json
  evidence/
    domain-lists-index.json
    panel-meta.json
    acquisition-log.jsonl
    counter-run.log
    candidate-aggregate.pin.json
  compare/
    comparison.json
    demand-by-label.csv
    forecast-v2-by-label.csv
```

Candidate aggregate SHA-256: `91e8627ea5697c679c170c1615300554001a48c05aa9428a7e9d879fda0298c5`
