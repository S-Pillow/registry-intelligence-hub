# VI-03 — Namespace Intelligence Observatory

Feature branch: `feature/rih-vi-03-command-center`

## Design thesis

Command Center is a **Namespace Intelligence Observatory**: an expressive research entrance (deep-ink hero, signature namespace geometry, exact gTLD search) connected to a precise analytical workspace (round posture, concentration graphics, Change Intelligence, question-led destinations).

Visual language continues VI-02: deep ink atmospheres, mineral teal / luminous mint accents, Source Serif 4 display, Geist Mono metrics, cool reading surfaces.

## Search

`src/lib/gtld-exact-search.ts` — exact match only (normalize leading dots / case / whitespace via `normalizeForecastLabel`).

| Result | Behavior |
| --- | --- |
| Proposed only | Navigate to `/explore?exactLabel=<label>&q=<label>` (exact-label Explore mode) |
| Existing only | Navigate to `/market/<tld>` |
| Both | Choice links for proposed vs market |
| Neither | Explicit absence message |
| Catalog unavailable | Distinguished from absence |

Ordinary Explore free-text search is unchanged. Editing the search field after an exact deep link exits exact-label mode.

## Home-route wiring (VI-03-M)

`src/app/page.tsx` loads Change Intel, Market overview, and Organization concentration independently, then supplies compact views:

- `buildCommandCenterMarketCatalogView` — TLD label set + top domain-base insight + reporting period
- `buildCommandCenterOrgConcentrationView` — top orgs + confirmed/unresolved counts + snapshot hash

Full Market / Org models are not serialized on the Command Center home route.

## Derived intelligence

`src/lib/command-center-observatory-metrics.ts`

- **Applicant concentration** — group by published Applicant; rank; top-5 / top-10 shares; **HHI = 10,000 × Σ(share²)** over the full eligible distribution; denominator = represented application rows.
- **Contention exposure** — distinct application ids in ≥1 official initial contention set ÷ represented rows (not membership-events ÷ apps).
- **Confirmed Organization concentration** — reuse `organization-concentration` model with subset disclosure.
- **GoDaddy footprint** — unique official sets touched ÷ official set count; footprint language only (not award probability).
- **Coverage percent** — `formatCoveragePercent` avoids rounding incomplete coverage to 100%.

Underlying engines (`command-center-intelligence-v2`, insights, org concentration) are reused, not reimplemented.

## Motion

Reveal → Connect → Focus → Settle on the illustrative namespace SVG. Search is immediately usable. `prefers-reduced-motion: reduce` disables entrance animation. Resources cleaned via `requestAnimationFrame` cancel on unmount.

## Verification

```bash
npx vitest run src/lib/gtld-exact-search.test.ts \
  src/lib/command-center-observatory-metrics.test.ts \
  src/components/registry/command-center-hierarchy-1.test.tsx \
  src/components/registry/command-center-intelligence-v2.test.tsx
npm run verify
HUB_URL=http://127.0.0.1:43142/tools/registry-intelligence-hub \
  node scripts/capture-vi-03-command-center-visual.mjs
```

Screenshots land in `.data/visual-acceptance/vi-03-command-center/` (gitignored) and selected copies under `docs/assets/vi-03-command-center/`.

### Sample calculated results (promoted string-confirmation corpus)

| Measure | Value | Denominator / notes |
| --- | --- | --- |
| Official applications | 1,615 | ICANN official aggregate |
| Represented rows / coverage | 1,614 / 99.94% | Not rounded to complete |
| Applicant HHI | 261.47 | Full eligible applicant distribution |
| Top-5 / top-10 applicant share | 30.4% / 39.7% | Of 1,614 represented rows |
| Contention exposure | 43.68% (705/1,614) | Distinct apps in ≥1 official set |
| GoDaddy set footprint | 56 / 226 (24.8%) | Competitive footprint, not award odds |

Organization concentration may show unavailable when the resolution snapshot is not loaded for the preview session — applicant concentration remains valid.

## Scope boundaries

Authorized: Command Center redesign, exact search, derived metrics, motion, tests, docs, branch push.  
Not authorized: production deploy, Forecast math changes, full GoDaddy portfolio page, Market/Contention redesign.
