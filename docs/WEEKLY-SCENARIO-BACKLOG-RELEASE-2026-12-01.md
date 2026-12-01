# Weekly Scenario Backlog Reconciliation & Release — 2026-12-01

## Outcome and scope

Starting from the published 901-adventure registry, no unmerged authored scenario batch dated after November 2 was found in local or remote branches, available worktrees, stashes, scenario source modules, or the retained local reports inspected. The November 2 batch was already integrated (PR #6). The November 8, 15, 22, and 29 cycles had planning handoffs but no authored scenario source, tests, or commits: each was PLANNING ONLY. To reconcile those missed cycles without treating planning concepts as existing work, six new Adventures were authored in four date-specific modules. No duplicate was included.

**Count reconciliation:** 901 starting Adventures + 0 recovered scenarios + 6 newly authored scenarios − 0 duplicates excluded = **907 registered Adventures**. The current Roadmap’s 20–25 weekly count remains a quality target, not a quota; six was the defensible set after concept review, and no filler was added to approximate the four-week theoretical 80–100.

| Weekly date | Authored work found before this task | Prior status | Final disposition |
| --- | --- | --- | --- |
| Nov 2 | 20 Adventures in `weeklyNovemberBatch.ts` | Already integrated in main / PR #6 | Retained; not duplicated |
| Nov 8 | No authored source/tests/commit found | Planning only | 3 newly completed Adventures |
| Nov 15 | No authored source/tests/commit found | Planning only | 1 newly completed Adventure |
| Nov 22 | No authored source/tests/commit found | Planning only | 1 newly completed Adventure |
| Nov 29 | No authored source/tests/commit found | Planning only | 1 newly completed Adventure |
| Other Nov 2–Dec 1 work | No additional authored batch found | None located | No recovery required |

The earlier human-QA dispositions remain current: **Skipping Stones** is healthy and intentional; **The Dog That Returns** owner route is plausible/coherent. The physical-setup legacy branch remains fully superseded under its existing reconciliation record. No semantic finding or historical audit scope was reopened. The recurring scheduler was not changed.

## Current library audit

The current analyzer classifies all **907/907** entries. These tags overlap and are not additive except within a single dimension.

| Dimension | Current distribution |
| --- | --- |
| Depth | 832 ADVENTURE; 59 ENCOUNTER; 16 DEEP_EXPLORATION |
| Risk | 331 LOW; 333 MODERATE; 203 HIGH; 40 SEVERE |
| Setting | town/market/inn 355; road/bridge 207; farm/homestead 189; domestic interior 163; river/ferry/lake 161; forest/wilderness/mountain 134; railroad/train/station 107; mine/cave/underground 69; workshop/mill/quarry/warehouse 59; church/graveyard/ruin 29; shore/dock 23; other 3 |
| Player roles | traveler/passenger 394; worker 262; helper/rescuer 258; investigator/explorer 94; witness 94; negotiator/buyer/seller 88; guest 47; competitor 26; messenger 26; accidental participant 21; mediator 7; other role 6; participant 4; temporary worker and judge 3 each; performer, skeptic, and audience participant 2 each; accidental culprit, opportunist, and student 1 each |
| Activities | labor/repair 384; travel/exploration 243; negotiation/trade 221; investigation/mystery 189; social interaction 156; survival 138; rescue/care 124; communication/witness 75; animals 68; puzzle/problem-solving 58; moral prioritization 24; competition/game 17; combat/defense 5; other 1 |
| Structure | branching 838; multi-stage 412; time-pressure 144; run-specific variable 88; short-focused 24; other 26 |
| Tone | tense/dangerous 489; adventurous 295; warm/hopeful 237; peaceful 159; mysterious/eerie 122; humorous/absurd 56; melancholy/tragic 55; grim 4; other 4 |
| Combat | none 800; possible 59; avoidable 43; multiple 3; likely 2 |
| Fantasy density | NONE 815; AMBIGUOUS 44; EERIE 22; confirmed supernatural 11; fantasy threat 11; dungeon fantasy 4 |
| Entry | accidental encounter 443; hired/posted work 301; other 95; witnesses incident 85; asks for lodging 75; voluntary curiosity 57; invited/known contact 55; stranded during travel 39; buys/sells/trades 60 |
| Outcomes | success/partial 854; walk-away/refusal 632; escape/survival 206; peaceful resolution 153; negotiated compromise 133; death 82; unresolved mystery 65; scenario-defined resolution 53; costly success/no-perfect-outcome possible 246 |
| Reward metadata | continuity reward possible 767; narrative-only payoff 691; no tangible persistent reward detected 50; lodging/food 52; relationship/referral 52 |
| Consequence metadata | time/opportunity 794; health/injury 251; gear/property/objective 248; no serious physical loss 202; relationship 134; money/wages 100; death 82; scenario-defined 34 |
| Availability | ALL_YEAR 862; WINTER 8; SPRING 4; AUTUMN 3; DECEMBER 17; OCTOBER 13 |
| History metadata | NONE for 907; no historical cameo/event content is currently tagged |

**Saturated or common:** town/market/inn, road/bridge, farm, domestic interiors, waterways, labor/repair, traveler/worker roles, branching graphs, and time/opportunity consequences. **Sparse among the proposed setting families:** shore/dock (23), church/graveyard/ruin (29), workshop/mill/quarry/warehouse (59). This release deliberately did not force any of these sparse settings. It adds varied civic adjudication, performance consent, field measurement, water allocation, and travel navigation rather than another sequence of room-centered or outdoor-maintenance tasks.

Current inventory is **74 Gear definitions (72 carryable)** and **33 stable Knowledge facts**. The semantic ledger remains **405 findings: 395 repaired, 10 verified healthy/no longer reproduces, 0 open**. Its historical population remains **861 Adventures**, with historical classifications 804 HEALTHY / 57 MINOR CONCERN / 0 CONFIRMED DEFECT / 0 NEEDS MANUAL REVIEW. RC12 remains **144 assignments across 124 Adventures, 142 repaired, 2 no-longer-reproduces, 0 open**.

## October 21 and November 2 warning regeneration

The current analyzer was run directly against each 20-scenario module. October 21 regenerated **6 similarity pairs** (an older planning note reported 7) and **21 structural pairs**. November 2 regenerated **13 similarity pairs** and **24 structural pairs**. Similarity/structure warnings are review prompts, not defects; these batches were not edited to force warning totals to zero.

### October 21 similarity pairs

| Pair | Class | Review |
| --- | --- | --- |
| The Portrait from the Side Window — The Chair Left for an Absence | B — harmless metadata overlap | Different portrait/evidence and absence stories; shared quiet public-life tags only. |
| Two Voices for One Song — The Chair Left for an Absence | A — meaningful repetition to avoid | Both lean on quiet civic participation and an absent/limited voice; avoid another room-centered civic absence premise. |
| The Gate That Stayed Open — The Route through the Old Yard | A — meaningful repetition to avoid | Both make a public route/gate condition the central choice. |
| The Chair Left for an Absence — The Room for a Late Reader | A — meaningful repetition to avoid | Quiet shared-space / who belongs or is missing in a public room. |
| The Chair Left for an Absence — The Last Board at the Exhibit | A — meaningful repetition to avoid | Quiet civic interior with a public record/exhibit and an absent perspective. |
| The Room for a Late Reader — The Last Board at the Exhibit | A — meaningful repetition to avoid | Adjacent public reading/exhibit-room experience and low-stakes interpretive choice. |

### October 21 structural pairs

Every pair below has the same authored scene count and outgoing-choice-count signature; manual inspection found graph-shape overlap, not the same story. All are **C — harmless graph-shape overlap**.

| Pair | Scenes; signature | Class |
| --- | --- | --- |
| The Weather Book’s Blank Week — The Stone with Two Labels | 7; 4-2-2-2-0-0-0 | C |
| The Gate That Stayed Open — The Tally with Three Columns | 9; 3-2-2-2-2-0-0-0-0 | C |
| The Clock with No Noon — The Chair Left for an Absence | 7; 3-2-2-2-0-0-0 | C |
| The Clock with No Noon — A Moth at the Glasshouse | 7; 3-2-2-2-0-0-0 | C |
| The Clock with No Noon — The Room for a Late Reader | 7; 3-2-2-2-0-0-0 | C |
| The Clock with No Noon — A Voice under the Stair | 7; 3-2-2-2-0-0-0 | C |
| The Clock with No Noon — The Kettle for the Waiting Room | 7; 3-2-2-2-0-0-0 | C |
| The Candle behind the Curtain — The Cloth That Would Not Dry | 6; 3-2-2-2-0-0 | C |
| The Candle behind the Curtain — The Last Board at the Exhibit | 6; 3-2-2-2-0-0 | C |
| The Chair Left for an Absence — A Moth at the Glasshouse | 7; 3-2-2-2-0-0-0 | C |
| The Chair Left for an Absence — The Room for a Late Reader | 7; 3-2-2-2-0-0-0 | C |
| The Chair Left for an Absence — A Voice under the Stair | 7; 3-2-2-2-0-0-0 | C |
| The Chair Left for an Absence — The Kettle for the Waiting Room | 7; 3-2-2-2-0-0-0 | C |
| The Cloth That Would Not Dry — The Last Board at the Exhibit | 6; 3-2-2-2-0-0 | C |
| A Moth at the Glasshouse — The Room for a Late Reader | 7; 3-2-2-2-0-0-0 | C |
| A Moth at the Glasshouse — A Voice under the Stair | 7; 3-2-2-2-0-0-0 | C |
| A Moth at the Glasshouse — The Kettle for the Waiting Room | 7; 3-2-2-2-0-0-0 | C |
| The Room for a Late Reader — A Voice under the Stair | 7; 3-2-2-2-0-0-0 | C |
| The Room for a Late Reader — The Kettle for the Waiting Room | 7; 3-2-2-2-0-0-0 | C |
| A Voice under the Stair — The Kettle for the Waiting Room | 7; 3-2-2-2-0-0-0 | C |
| The Lamp in the Quiet Room — The Route through the Old Yard | 7; 3-2-2-2-2-0-0 | C |

### November 2 similarity pairs

| Pair | Class | Review |
| --- | --- | --- |
| The Slipway at Low Water — The Charcoal Watch under Wind | B — harmless metadata overlap | Different loading mechanics and remote fire observation. |
| The Salt Grass after the Surge — The Split Fir Mark | A — meaningful repetition to avoid | Both outdoor production decisions weigh ambiguous condition evidence against an irreversible work/economic choice. |
| The Salt Grass after the Surge — The Queue at Market Cross | B — harmless metadata overlap | Harvest quality/buyer timing differs from public pump access and repair work. |
| The Salt Grass after the Surge — The Coach’s Unclaimed Dispatch | B — harmless metadata overlap | Product-quality choice differs from custody and evidence for a sealed message. |
| The Towline at the Bent Post — The Charcoal Watch under Wind | B — harmless metadata overlap | Barge release timing differs from remote charcoal/fire monitoring. |
| The Split Fir Mark — The Wheel That Ticks at Willow Bend | B — harmless metadata overlap | Forestry marking/custody differs from mill machinery and grain-order decisions. |
| The Steps at St. Brigid’s Yard — The Ferry Lantern on the Moving Bank | A — meaningful repetition to avoid | Both make a changed access route central; funeral accessibility and moving-bank ferry safety remain distinct. |
| The Knife-Grinder’s Sunday Wheel — The Queue at Market Cross | A — meaningful repetition to avoid | Two market-side service-work stories about customer flow and keeping work moving. |
| The Knife-Grinder’s Sunday Wheel — The Fish Cart before the Toll | A — meaningful repetition to avoid | Mobile trade, equipment/load handling, and a market deadline are close in aggregate feel. |
| The Knife-Grinder’s Sunday Wheel — The Coach’s Unclaimed Dispatch | B — harmless metadata overlap | Mobile craft service differs from way-station custody dispute. |
| The Queue at Market Cross — The Temporary Line at Hayfield | A — meaningful repetition to avoid | Public access/line management and allocation among competing users recur as the central work tension. |
| The Queue at Market Cross — The Coach’s Unclaimed Dispatch | B — harmless metadata overlap | Water-pump access differs from a specific package-claim investigation. |
| The Fish Cart before the Toll — The Coach’s Unclaimed Dispatch | B — harmless metadata overlap | A perishable load crossing differs from a sealed dispatch custody question. |

### November 2 structural pairs

The pairs marked C share only scene count and outgoing-choice-count signature after route review. The two marked A repeat a more specific situation in addition to graph shape.

| Pair | Scenes; signature | Class |
| --- | --- | --- |
| The Salt Grass after the Surge — The Lime Kiln’s Windward Stack | 7; 3-2-2-2-2-0-0 | C |
| The Salt Grass after the Surge — The Spring below the Ridge | 7; 3-2-2-2-2-0-0 | C |
| The Salt Grass after the Surge — The Wheel That Ticks at Willow Bend | 7; 3-2-2-2-2-0-0 | C |
| The Salt Grass after the Surge — The Ferry Lantern on the Moving Bank | 7; 3-2-2-2-2-0-0 | C |
| The Towline at the Bent Post — The East Orchard Water Turn | 9; 3-2-2-2-2-2-0-0-0 | A — competing allocation of scarce water around active work |
| The Net Floats behind the Breakwater — The Quarry Weighbridge | 8; 3-2-2-2-2-0-0-0 | C |
| The Net Floats behind the Breakwater — The Churchyard Drain | 8; 3-2-2-2-2-0-0-0 | C |
| The Net Floats behind the Breakwater — The Steps at St. Brigid’s Yard | 8; 3-2-2-2-2-0-0-0 | C |
| The Quarry Weighbridge — The Churchyard Drain | 8; 3-2-2-2-2-0-0-0 | C |
| The Quarry Weighbridge — The Steps at St. Brigid’s Yard | 8; 3-2-2-2-2-0-0-0 | C |
| The Lime Kiln’s Windward Stack — The Spring below the Ridge | 7; 3-2-2-2-2-0-0 | C |
| The Lime Kiln’s Windward Stack — The Wheel That Ticks at Willow Bend | 7; 3-2-2-2-2-0-0 | C |
| The Lime Kiln’s Windward Stack — The Ferry Lantern on the Moving Bank | 7; 3-2-2-2-2-0-0 | C |
| The Split Fir Mark — The Rain Board above the Bee Boxes | 8; 3-2-2-2-2-2-0-0 | C |
| The Split Fir Mark — The Charcoal Watch under Wind | 8; 3-2-2-2-2-2-0-0 | C |
| The Split Fir Mark — The Fish Cart before the Toll | 8; 3-2-2-2-2-2-0-0 | C |
| The Churchyard Drain — The Steps at St. Brigid’s Yard | 8; 3-2-2-2-2-0-0-0 | A — exterior churchyard maintenance/access with competing public use |
| The Rain Board above the Bee Boxes — The Charcoal Watch under Wind | 8; 3-2-2-2-2-2-0-0 | C |
| The Rain Board above the Bee Boxes — The Fish Cart before the Toll | 8; 3-2-2-2-2-2-0-0 | C |
| The Charcoal Watch under Wind — The Fish Cart before the Toll | 8; 3-2-2-2-2-2-0-0 | C |
| The Spring below the Ridge — The Wheel That Ticks at Willow Bend | 7; 3-2-2-2-2-0-0 | C |
| The Spring below the Ridge — The Ferry Lantern on the Moving Bank | 7; 3-2-2-2-2-0-0 | C |
| The Temporary Line at Hayfield — The Coach’s Unclaimed Dispatch | 6; 3-2-2-2-0-0 | C |
| The Wheel That Ticks at Willow Bend — The Ferry Lantern on the Moving Bank | 7; 3-2-2-2-2-0-0 | C |

## Newly completed scenarios

All six are ALL_YEAR, LOW-risk, noncombat, ADVENTURE-depth scenarios, with fresh-character routes. They use existing graph, selector, reward, Knowledge, History, and save systems; no save-schema or selector change was made.

| Date | Title / stable ID | Experience / setting | Continuity and reward |
| --- | --- | --- | --- |
| Nov 8 | **The Bell Before the Flag** — `the-bell-before-the-flag` | County footrace start dispute; judge and witnesses distinguish a false start from an unclear signal. | Non-reward; route outcome is narrated without a persistent flag. |
| Nov 8 | **Applause Is Not a Vote** — `applause-is-not-a-vote` | Village association open green; separates audience enthusiasm from the recorded public decision. | History records a vote only when the Traveler chooses to make and enter a counted vote; no Gear/Knowledge. |
| Nov 8 | **The Line Left for the Understudy** — `the-line-left-for-the-understudy` | Traveling troupe; performer must decide how to adapt a line without erasing an understudy’s authorship or consent. | Non-reward; route-specific credit/permission outcomes. |
| Nov 15 | **The Compass among Iron Pegs** — `the-compass-among-iron-pegs` | Farm field survey at an iron-strapped gate; a second clear-ground bearing distinguishes local deflection from an unresolved property boundary. | Adds reusable Knowledge `nearby-iron-can-deflect-a-compass` only after the actual recheck; later used by Nov 29. Optional use of existing `trailCompass`; provisional-marker History outcome. No Gear added. |
| Nov 22 | **The Wet Seam below the Race** — `the-wet-seam-below-the-race` | Millrace exterior wall and dry service path; investigates a damp seam after rain while a household flour order is in progress. | History records whether the Traveler stopped the mill, posted a delay, monitored the seam, or kept reduced flow pending inspection; the text never claims an unproved leak or repair. No Gear/Knowledge. |
| Nov 29 | **The Night Mile past the Siding** — `the-night-mile-past-the-siding` | Night railway siding and signed lane; contrasts an iron-distorted compass reading, known directions, a clouded ridge cut, and waiting. | Applies the Nov 15 Knowledge as an optional second-bearing action; fresh-character paths remain available. No persistent reward. |

Continuity classification: **4/6 meaningful continuity opportunities** (Applause History; Compass Knowledge and provisional History; Millrace consequential History; Night Mile application of new Knowledge) and **2/6 non-reward**. The distribution is intentionally not forced to a numeric ratio. No new Gear, Lore, Contact, Favor, or merchant content was added. Three scenarios make route-specific History entries; one reusable Knowledge fact is added and then used downstream. The optional `Trail Compass` action respects its existing capability and ownership requirement.

### Similarity and concept review for the new work

Across the six scenarios, the analyzer produces **1 within-batch similarity advisory and 0 structural warnings**. Full-library comparisons involving new scenarios produce two warnings and no structural warning involving the new IDs:

| Pair | Analyzer score / shared tags | Class | Review |
| --- | --- | --- | --- |
| The Compass among Iron Pegs — The Wet Seam below the Race | .78; structure, tone, risk, length, fantasy, entry, outcome, reward | B — harmless metadata overlap | Both are low-risk, all-year practical work. One tests a compass bearing and leaves a boundary provisional; the other investigates a damp millrace wall and weighs stopping against monitoring. Their physical problem, route choices, state, and payoff differ. |
| Still Waiting — The Night Mile past the Siding | .73; role, activity, tone, risk, length, fantasy, entry, outcome, reward | D — intentionally acceptable similarity | Both involve a traveler at rail infrastructure. One is companionship and a family reunion/missed connection; the other is wayfinding after a missed coach. Distinct player decisions, complications, and endings preserve different play experiences. |

No meaningful duplicate or structural repetition remains in the new work. Important near-duplicates rejected or redesigned during concept review: a vacant-lot boundary dispute (too close to *Milkman and the Moon*, *Ledger Under Canvas*, and *Inn-Yard Watch*); a public ring-toss contest (overlaps *The Three-Ring Toss*); a textile-color story (too close to the October 21 *The Cloth That Would Not Dry* warning cluster); and an initial scarce-water allocation at the millrace (too close to the November 2 *The East Orchard Water Turn*). The millrace story was redesigned around an uncertain wall seam, production interruption, and truthful inspection follow-through.

## Validation and release record

Validation after the final millrace redesign:

- Full Vitest suite: **136 files and 2,661 tests passed; 0 failed**.
- Focused November 22 route/state tests: **3 passed**, covering stop-and-post, monitor at reduced flow, and defer decisions.
- TypeScript and production build: **passed** (`npm run build`). Vite emitted the existing large-bundle advisory; the build completed successfully.
- RC12 ledger: **144 assignments across 124 Adventures; 142 repaired, 2 no longer reproduce, 0 open** (`node scripts/validate-rc12-verification-ledger.mjs`).
- Registry, stable-ID, graph/reachability, fresh-character actionability, reward, inventory, Knowledge/History, save/migration, selector, QA launch, responsive/mobile, Worker, and semantic-integrity checks: **passed in the full test suite**.
- Current inventory: **907 Adventures** (832 ADVENTURE, 59 ENCOUNTER, 16 DEEP_EXPLORATION), **74 Gear definitions / 72 carryable**, and **33 stable Knowledge facts**.
- Semantic ledger remains **405 findings: 395 repaired, 10 verified healthy/no longer reproducible, 0 open**; historical 861-Adventure audit scope is unchanged.
- `git diff --check`: **passed** before release-note update; it will be rerun after the final documentation edit.

Historical audit snapshots remain historical. Newly authored scenarios are not added to the 861-Adventure semantic-audit population.
