# RIH-FCAST-VALIDATION-01 — Post-DATA-04 evidence and validation decision

**Status:** Discovery complete; no model, data, selector, acquisition, or production change authorized by this record.  
**Decision basis:** Accepted DATA-04 activation (2026-12-09 UTC) and existing DATA-03 isolated comparison. This is a repository-document review, not a fresh host inspection or independent backtest.

## Objective and accepted state

Choose the next evidence-producing Forecast unit after December `real-data-v2` publication. The public primary is Adjusted V2 on December 7 measured ActiveDNS evidence; Legacy retains the November 7 artifact and Modern/Historic/Blend bands. Deployed source at activation was `ad5d3962a579e97f46b3f106f45677c10812760a`, BUILD_ID `nj7qICO-EdTlyTXyC3oBt`. The December publication artifact is pinned at SHA-256 `82918cd44231120deb733b913fb096c726e897daf9150fea22322f8bc2858940`. See [the accepted activation](registration-forecast-data-04/PRODUCTION-ACTIVATION.md) and [canonical release record](registration-forecast-production-release.md).

## Evidence already established

| Question | Existing evidence | Interpretation |
| --- | --- | --- |
| What changed between monthly panels? | [DATA-03 evaluation](registration-forecast-data-03/EVALUATION.md): seven-TLD declared panel 89,779,441 → 138,839,133 (+54.6%); same 1,166 measured labels. | Difference in observed source coverage; not proven registration or demand growth. |
| Did the Forecast shift? | DATA-03 isolated overlay: `.hub` middle 32,985 → 46,462; 792 estimated strings; top-six order unchanged; two morphological-watch labels remain top 20. DATA-04 activated that December artifact. | Absolute levels changed substantially while much of the ordering remained stable. This does not validate the DUM estimate. |
| Was raw demand normalized to November? | [DATA-04 preparation](registration-forecast-data-04/PUBLICATION-PREPARATION.md) uses December measured counts directly and discloses coverage. | Normalized per-million figures remain comparative analysis only; they do not replace the published raw scale. |
| What does Adjusted V2 assume? | [METHOD-02A methodology](registration-forecast-method-02a/METHODOLOGY.md): assumed general/morphological purity bands and external shelf multipliers. | These are planning assumptions, not measured purity rates or validated prediction intervals. |
| What is the historical benchmark? | A 39-registry GA-anchored shared year-four cohort; shown as Legacy context. | It is not per-string ground truth for Adjusted V2. |

DATA-03 also found median measured label change +53.9% among 1,154 labels with a nonzero November baseline and 889/1,154 within ±10 percentage points of panel expansion. Those observations support a coverage explanation; they cannot isolate organic demand change from source growth. The raw ActiveDNS lists are private/ignored and are not required for this decision.

## Unresolved validation question

Can a **source-backed, comparable set of launched TLDs** provide independent observed year-four DUM outcomes and appropriate prelaunch demand evidence to test Adjusted V2's ordering and calibration? The existing 39-registry shared cohort provides a contextual distribution, not the required paired string-level observations. No accuracy, error-rate, or calibrated interval claim is supported by the repository evidence reviewed here.

A retrospective pilot would need, before any scoring or adjustment:

1. An identified, citable source and license/usage basis for observed DUM near a specified year-four date, with launch/GA dates, measurement dates, and stable TLD identity.
2. A defensible prelaunch suffix-demand panel or explicit reason the historical proxy is comparable. Current 2026 ActiveDNS counts cannot silently stand in for prelaunch 2012 demand.
3. Inclusion/exclusion rules for closed brands, name changes, IDNs, unusual launch policies and missing histories; record denominator and excluded cases rather than filling gaps with zero.
4. Frozen Adjusted V2 formula, purity/watchlist and shelf assumptions before looking at outcomes; independent measured DUM; reproducible joins and source pins.
5. A small feasibility sample and a predeclared comparison: ranking agreement, error direction and magnitude, coverage/selection bias, and failure cases. Report limits when sample or provenance is inadequate. No recalibration based only on an attractive example.

## Decision and next authorization unit

**Recommended next unit: validation-feasibility discovery**, limited to locating and qualifying the paired historical inputs above and producing a sample-level evidence contract. Stop with **not currently testable** if independent outcomes or comparable prelaunch demand cannot be established. Only after that gate should a separate backtest or model-change unit be considered.

A repeatable monthly publication procedure is operationally useful, but its first design should carry forward DATA-04's exact artifact identity, selector separation, November rollback, source-coverage disclosure, and the PM2 `startOrReload` behavior. Do not authorize unattended downloads, processing, selector flips, or automatic publication on the shared VPS from this discovery. Future large acquisition/processing needs an explicit resource and execution-location decision, as documented in DATA-03. Another monthly snapshot alone would add fresh measurements, not independent forecast validation.

**No immediate model recalibration:** the December change is dominated by expanded observation coverage, while purity and shelf assumptions remain unvalidated. Keep the experimental framing and existing disclosures until the feasibility gate yields decision-changing evidence.

## Boundaries and evidence ownership

- Source of comparison: DATA-03 repository report; release state: DATA-04 accepted Builder-observed activation. No current host probe or raw-list rescan was performed for this document.
- No changes to Modern/Historic/Blend, Adjusted V2, SCD inventory, historic cohort, production selectors, or published artifacts.
- The decision owner must authorize any subsequent acquisition, resource-consuming processing, change to assumptions, or release as a separate bounded unit.
