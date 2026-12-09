# VI-05 — Market, Competitive and Contention Intelligence

**Branch:** `feature/rih-vi-05-market-competitive-intelligence`  
**Baseline:** main `f69753bb74af7dce01898fefc5c008bac03198ed` (VI-04-M integrated)  
**Production:** untouched (`959247a`)  
**Scope:** Feature-branch research surfaces only — no merge or production deploy.

## Design thesis

Three complementary analytical research surfaces that share RIH identity (deep ink, mineral teal / luminous mint, editorial display + precise numerical typography) while keeping distinct analytical jobs:

| Surface | Research question | Lead intelligence |
| --- | --- | --- |
| Registry Market | Where is reported registration volume concentrated? | Same-period TLD domain-base concentration + comparable MoM movement |
| Competitive Landscape | Who is positioned across portfolio scale and contention exposure? | Applicant scatter (apps × exposure) + Applicant HHI + shared contention counterparts |
| Contention | How intense is official initial competition? | Set-size distribution + selected-set membership relationship graphic |

## Analytical contracts

### Registry Market

| Measure | Formula | Denominator / notes |
| --- | --- | --- |
| Represented reported domains | Σ available TLD `totalDomains` for source period | Missing reports excluded (not zeroed) |
| Top-five / top-ten share | Σ top N ranked bases / represented total | Same available-report population |
| MoM % | Accepted overview MoM growth ranking | Comparable periods only; not interpolated |
| Approx. absolute Δ | `round(domains − domains / (1 + MoM))` | Distinguishes volume from percentage |
| TLD history series | Dated AVAILABLE observations only | &lt;2 points → insufficient (no invented trend) |

Source: ICANN Monthly Registry Reports publication via `market-baseline-ui` / server loaders. Not a live market feed.

### Competitive Landscape

| Measure | Formula | Notes |
| --- | --- | --- |
| Positioning X | Represented applications per Applicant | Full eligible Applicant population |
| Positioning Y | Contested apps / Applicant apps | Exposure share — not loss probability |
| Applicant HHI | Σ (share)² × 10,000 scale via VI-03 `buildApplicantConcentration` | Application activity concentration |
| Applicant Jaccard | shared sets / (focal ∪ counterpart set counts) | Only when both populations known |
| Organization Jaccard | same, confirmed Organization grain | Kept separate from Applicant; subset disclaimer preserved |

Scatter uses exposure share on Y (preferred count-vs-count would compress small Applicants and exaggerate large portfolios on both axes). Exact contested counts remain inspectable in focus + accessible table.

### Contention

| Measure | Formula | Notes |
| --- | --- | --- |
| Opening census | Full official set population | Distinct from filtered intensity |
| Intensity median/mean/shares | From selected/filtered set universe | Same population for numerator & denominator |
| Relationship graphic | Selected set members grouped by Applicant | Co-membership ≠ commercial affiliation |

Snapshots: official initial contention overlay vs String Confirmation vs Change Intelligence remain distinct in copy and `asOf` fields.

## Surfaces & interaction

1. **Market** — hero coverage, ranked concentration bars (links to TLD detail), MoM table with absolute Δ, detail history SVG when ≥2 dated points; explorer table retained.
2. **Competitive** — interactive scatter with GoDaddy highlight + keyboard focus, concentration bars, Applicant/Organization counterpart lists, `/godaddy` link; ranking/filters/RSP/org panels preserved below.
3. **Contention** — publication opening metrics, intensity bars synced to filters, SVG relationship for selected set (deep-link `?set=`), existing filters/list/detail retained.

Motion: short bar/point settle via `data-motion`; respects `prefers-reduced-motion`.


## Verified SCD / MRR figures (local preview)

Active claim pin: `snap-aps-2026-applications-string-confirmation-v1` · observed `2026-11-19`  
Contention pin: `snap-aps-2026-contention-string-confirmation-v1`  
Market period: June 2026 MRR publication

| Surface | Measure | Value |
| --- | --- | --- |
| Market | Reports available / missing | 1,113 / 206 |
| Market | Represented reported domains | 263,857,618 |
| Market | Top-five / top-ten share | 80.4% / 87.5% |
| Competitive | Applicants / applications | 480 / 1,614 |
| Competitive | Top-five / top-ten / HHI | 30.4% / 39.7% / 261.47 |
| Competitive | GoDaddy focal | 77 apps · 56 contested · 72.7% exposure |
| Contention | Official sets / memberships | 226 / 705 |
| Contention | Distinct apps / Applicants | 705 / 130 |
| Contention | GoDaddy set footprint | 56 |
| Contention | Median / mean apps per set | 3 / 3.12 |
| Contention | Share size=2 / size≥5 | 48.2% / 15.9% |
| Contention | Largest set | 12 apps |

## Verification evidence

Local rendered captures: `docs/assets/vi-05-market-competitive-contention/` (desktop/mobile first+full, TLD history, scatter, relationship empty+selected, reduced-motion, motion frames + `desktop-motion.webm`).  
Isolated `npm run verify` (VI-05-M): lint 0 errors (10 pre-existing warnings); typecheck pass; **1806 passed / 8 skipped** (188 files); build pass. Claim actuality aside during verify. Updated captures: `docs/assets/vi-05-market-competitive-contention/vi05m-*`.

SSR HTML bytes (preview): `/` 9.79MB; `/market` 2.88MB; `/competitive-landscape` 3.23MB; `/contention` 2.19MB — visual panels use compact derived VMs; no Command Center payload expansion.


## VI-05-M corrections

- Market history placed on reporting-month calendar with explicit gaps and broken segments; readable axis ticks; optional non-zero baseline labeled.
- MoM absolute Δ uses prior absolute when known, else previous ≈ current/(1+MoM); invalid ratios withheld; copy corrected.
- Concentration denominator is the complete available reporting population (valid zero included; missing excluded).
- Scatter withholds Y when contention overlay unavailable (not zero); axis ticks/grid; identical coordinates grouped without jitter; full searchable/paginated Applicant table.
- Contention selection persists when closing the detail drawer; relationship uses numbered nodes + legend; SVG applicant links use `withBasePath`.

## Remaining limitations

- Market absolute Δ remains reconstructed when prior absolute is not published in the overview ranking.
- Organization concentration/pairs remain pin-gated; incompatible pins show subset-unavailable states without fabricating round-wide Organization census.
- Scatter Y uses exposure share for readability; contested counts are exact in the table/focus panel.
- Relationship graphic shows one selected set (not the full multipartite network).

## Unchanged

- Forecast formulas and publication selectors
- Command Center payload shape beyond shared navigation reuse
- No new acquisition pipeline, database, or production mutation
