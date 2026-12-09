# Registry Intelligence Hub: visual intelligence and clarity plan

**Working product and implementation brief, 9 December 2026.** This records Steven's current direction and the screenshots discussed in chat. It is a living plan: add later feedback here before treating individual screen layouts as final. It authorizes documentation, not an unreviewed production release.

## Purpose and experience

RIH should answer useful questions at a glance, invite investigation, and explain what the evidence can and cannot say. A visitor unfamiliar with registries should understand the headline, the chart, the date, and the next click without learning internal terminology first. Preserve access to exact figures and methods for specialists. Deliver this through short, coherent improvements that reuse the existing data and routes, rather than a long rebuild.

The Command Center becomes a visual research entrance: a distinctive RIH headline, a useful gTLD search, a current evidence story, a few purposeful graphics with takeaways, and question-led links into the product. Forecast, Registry Market, Competitive Landscape, Contention, and a GoDaddy Registry focus page provide the detailed views. Every chart needs a named measure, denominator or comparison basis, observation date, source, and a plain-English reading.

## Visual direction from the supplied screenshots

The reference images communicate **design grammar, not a design to copy**. The dark domain workbench uses cinematic imagery, a large confident title, an immediately useful search, and a clear link to tools. The dark research desk uses a bounded interactive panel with tabs, a trend, a proportion graphic, a search view, and a portfolio composition ring. The report examples use ranked horizontal bars, compact comparisons, momentum lines, scenario bands, dials, and a one-sentence takeaway next to evidence. The GoDaddy slides use large figures with short labels, simple bars, strong color hierarchy, and a visible caution about interpreting an application snapshot.

Make an RIH design with its own typography, palette, geometry, and illustration choices. Use generous hierarchy but keep information density; avoid a hero that pushes all evidence below the fold. Charts should be directly tied to the page's question. A bar should show comparable counts; a stacked bar should explain a whole and its parts; a line should have actual dated observations; a donut should have mutually exclusive, defined categories. Put short interpretation next to the figure and reveal exact definitions or source details on demand. A visual overview must also work as text, with labels, keyboard access, legible contrast, responsive layout, and meaningful empty or stale states. No made-up trend lines, taxonomy, or decorative charts.

Use the supplied Toyroom and GoDaddy screenshots only for layout and storytelling inspiration. Their numbers, proprietary claims, investment models, and internal reporting are not RIH publication inputs. Do not transplant a chart or its conclusion without a separately accepted source and method.

## Page decisions

### Command Center

- Lead with a human question about the 2026 round and a compact, identifiable visual summary. Keep official ICANN aggregates distinct from RIH's represented application rows: currently 1,615 official applications and 1,614 represented rows, with one administrative-check record outside the normal list/export. Explain the coverage gap in one readable sentence and link to details.
- Add an exact gTLD search entry. Normalize a leading dot and case; resolve against the proposed-string catalog and the existing Registry Market catalog. Route to the appropriate string/detail page; if both contexts exist, offer a choice. If absent, say RIH has no record. Do not promise coverage of every gTLD. Search supports keyboard submit and clear suggestions where the index supports them.
- Tell the round story visually: e.g., official application totals beside a valid contention split, a ranked applicant/contested-string bar, or an evidence-backed portfolio comparison. Choose graphics only after verifying source fields and denominators. Keep dates and official-versus-observed labels attached.
- Retain the question-led investigation section; add GoDaddy questions such as “Which strings did GoDaddy apply for?”, “Where is it still competing?”, and “Which of its candidates have the largest experimental registration scenarios?” Point each to a real filtered view. Add an external “Explore the toolkit” link to <https://forgeforward.app/tools>.
- Consolidate the duplicate “Explore applications” and “Search records” actions. Both currently resolve to `/explore` in `src/lib/command-center-intelligence-v2.ts`; present one accurate destination and distinct links only when they perform different jobs.

### Forecast

The December 7 ActiveDNS publication `real-data-v2` is the primary Adjusted V2 experience. Legacy remains a November archive. Make the first screen answer: *What was observed? What was assumed? What does the scenario estimate? Why can it differ from Legacy?*

| Current label | Reader-facing explanation or treatment |
| --- | --- |
| Raw matches | Observed domain names ending in the letters of the proposed extension; some endings are accidental. |
| Assumed purity | The **assumed share** of those matches relevant to possible demand. This percentage has not been measured for each proposed extension. |
| General / unreviewed | Default assumption for a string without a specific overlap warning; it does **not** mean the matches were individually verified. |
| Morphological / morph risk | The letters can occur as part of ordinary words, such as `ion` in `station`; raw suffix matches can greatly exaggerate likely interest. Use a stronger caution and a separate planning assumption. |
| Adjusted demand (mid) | Raw matches multiplied by the middle assumed relevance share. It is an intermediate modeled quantity, not registrations. |
| Shelf multipliers | External planning factors for a modest distribution launch. They translate modeled demand into low, middle, and high four-year registration scenarios; they are not measured conversion rates or validated confidence intervals. |
| Legacy Forecast | An older Modern/Historic/Blend model retained for comparison using the November evidence. Its methods and source snapshot differ from Adjusted V2. Start with the primary view and offer a brief “Why do these differ?” explanation. |

Show a worked example near `.hub`: **309,746 observed matches → 232,310 middle adjusted demand** (75% assumed relevance) **→ 46,462 middle four-year domains under management** (20% external planning factor, rounded). Clearly distinguish measured input, assumption, and scenario. The formula and alternative assumptions can be expanded below. The “morphological watchlist” count should become a plain-language caution, such as “22 endings need extra caution because they appear inside ordinary words,” with a link or reveal for the list. Replace dense “not validated” prose with a concise visible caveat plus detail; do not suppress uncertainty.

Explain the December source coverage: about 138.8 million observed domains across seven reference TLDs versus 89.8 million in the November snapshot. A higher December estimate can reflect broader observation, not equivalent growth in actual demand. Preserve the November Legacy results and release selector behavior.

### GoDaddy Registry focus

Create a dedicated public-data view for GoDaddy Registry Services and carefully defined related applicant entities. Start with **applications/strings filed, uncontested strings, strings in official contention, and outcome confirmed by official source**. State whether each count is applications, distinct strings, or contention-set memberships; one string can have multiple applications. A status flow or segmented portfolio bar can show the split, with a drillable string list and source dates. Do not treat withdrawal, lack of a rival in a snapshot, or a slide's “where we stand” phrase as a confirmed award.

Update the page as accepted ICANN application/contender/outcome records are refreshed. A win counter appears only when an authoritative outcome field is available and mapped. If per-TLD expected launch dates become official, show dates with their source and status; until then show “not published” instead of predicting them. Include a “potential registration size” section for matching GoDaddy strings using RIH's **experimental** Forecast, clearly separate from likelihood of award, actual registrations, revenue, ROI, or GoDaddy's own projection.

An industry ring is attractive but needs a reproducible industry taxonomy and classification evidence. The first portfolio graphic can use supported categories (for example, confirmed status categories) while industry classification remains an explicit follow-on. Do not infer industries solely from the spelling of a TLD. Internal GoDaddy slide metrics and strategy require a separate publication decision and source agreement before use.

### Registry Market, Competitive Landscape, Contention

Replace uninterrupted number grids with a meaningful graphic and a takeaway on each page. Registry Market can rank existing TLDs by a defined MRR measure and period, or compare periods only where both reports are available. It is a period-specific public Monthly Registry Reports baseline; it is **not a daily live market feed**. Competitive Landscape can show a ranked applicant footprint or share of represented applications with explicit denominator. Contention can show distribution by number of applicants per official initial set and a drilldown into important sets, without mixing application counts and set counts. Keep full tables accessible below the graphic and make filters work with the visual. Do not create a chart simply to fill space.

### Changes and navigation

Keep `/changes` as a separate useful page, remove “Changes” from the main top navigation, and link it from the Command Center's updates/question area and Data & Methodology. Make the global Forge/Forward and RIH navigation consistent across Command Center, Registry Market, Forecast, and detail pages; “Tools” should not appear on one page and disappear on another without a reason. Use a compact mobile pattern with the same destinations and active state.

The visible “Last checked Nov 25, 2026, 1:19 PM UTC” is stale as of this brief. Investigate the server-side change-intelligence refresh timer/service, logs, working directory and environment, latest feed, and acquisition errors. The current reader loads `.data/change-intel/latest-feed.json` through `src/change-intel/load-feed-server.ts`; the timer is documented as `rih-change-intel-refresh.timer` in `docs/change-intelligence-2-discovery.md`. Preserve the last good feed on failures, show the time of the **last successful check** accurately, and expose a stale/error state when refreshing stops. Do not equate “no public changes” with “not checked,” and do not claim a root cause before host inspection.

## Source and status contract

Each displayed figure or status should carry `measure`, `unit`, `population/denominator`, `as_of` (and period when applicable), `source`, `evidence_type` (official observed, RIH observed, derived, assumed, or scenario), and a drilldown/provenance route. Dataset refreshes must preserve provenance and reject incompatible or missing inputs. GoDaddy statuses must distinguish filed, still contested at the snapshot, uncontested at the snapshot, withdrawn, and officially resolved only when sources support those distinctions. Recalculate the page from the accepted data snapshot; avoid manually typed portfolio totals that go stale.

## Practical delivery sequence

1. **Trust and navigation:** diagnose the stalled Changes check; show honest freshness; unify navigation; remove duplicate `/explore` action. Verify desktop/mobile and route behavior.
2. **Forecast clarity:** rewrite the first screen and table labels, add the `.hub` visual calculation and model comparison explanation; verify December Adjusted versus November Legacy separation and failure states.
3. **Command Center:** build the distinct hero/search, one or two source-backed graphics, concise takeaways, question-led destinations, and toolkit link. Verify official/represented coverage and search routing.
4. **GoDaddy and market views:** build the public GoDaddy portfolio view with status provenance; add targeted charts to Registry Market, Competitive Landscape, and Contention from verified existing data. Stage any new outcome ingestion or industry taxonomy as a separate scoped addition if current sources do not support it.

Review each slice with desktop and mobile screenshots, chart data checks against source records, keyboard/text alternatives, focused tests for routing and data transformation, and regression checks for Forecast release separation. A visual slice should be useful on its own; avoid a six-month all-or-nothing project. Production deployment remains a distinct decision and verification step.

## Open decisions and later feedback

- Select the exact hero art and final RIH palette after seeing a small visual prototype. Use the reference mood without copying it.
- Confirm which GoDaddy-related legal/applicant names form the public portfolio and how subsidiaries are represented.
- Identify an authoritative, refreshable ICANN outcome source before showing won/awarded counts or launch dates.
- Decide whether an industry taxonomy has enough documented evidence to publish; otherwise use factual status composition.
- Incorporate Steven's next screenshots and comments into this brief before finalizing page-level layouts.

## Reference and current-state anchors

- Supplied chat screenshots: circled Forecast vocabulary and table; current Command Center/footer/nav, Registry Market/Forecast header; GoDaddy slide-style summaries; dark research and domain-workbench examples. These are design references, not licensed data sources.
- Production release identity and model separation: `docs/registration-forecast-production-release.md`; December primary `real-data-v2`, November Legacy preserved.
- Duplicate actions: `src/lib/command-center-intelligence-v2.ts` (`exploreApplicationsHref` and `searchRecordsHref` both `/explore`).
- Change feed loader and service discovery: `src/change-intel/load-feed-server.ts`; `docs/change-intelligence-2-discovery.md`.
- External toolkit destination: <https://forgeforward.app/tools>.
