# Comprehensive project deep dive — December 2, 2026

## Executive scorecard

Source baseline: `d33cee210c1a248f582236af117aa11f28590386`. Local execution with Full Access in the canonical checkout. Ratings apply to the evidence and coverage below, rather than certifying every possible player state.

| Category | Rating | Reason and evidence |
|---|---|---|
| Repository health | GREEN | Clean main matched fresh origin/main; no open PR/issues at initial preflight. A separate audit branch preserves unrelated branches and worktrees. |
| Production health | GREEN within sampled scope | Repairs deployed by successful Pages run 46883016442; public/QA render, live 907 count, asset SHA-256 and repaired fingerprints verified. Sampled screens logged no runtime errors. |
| Registry integrity | GREEN | Fresh 907-row census and registry/graph tests; no Adventures added or removed. |
| New Adventure quality | AMBER | Individual review of all 46 identifies good physical clarity and quiet payoffs, but repeated procedural rhythms and 17 confirmed findings. See individual ledger. |
| Historical integration | AMBER | Historical 861 population remains closed; targeted examples and matrices inspected. This is not another manual audit of all 861. |
| Choice quality | AMBER | Real local tradeoffs coexist with obvious recordkeeping answers, near-equivalent cautious options, and NPC-led decisions. |
| Semantic continuity | AMBER before repair | Route-claim errors reproduced and surgically repaired; no core persistence failure established. |
| Risk and fairness | AMBER | Explicit warnings and safe alternatives are strong. All 46 newest stories are deterministic and contain no chance branches; danger often remains setup rather than an offered risk. |
| Economy | AMBER | Real reward/spending systems work, but current exploratory simulations show early Gear drought and little spending before 50 completions. |
| Gear usefulness | AMBER | All 72 carryable Gear have declared acquisition and requirement references. Availability, encounter timing, and slot value remain uneven; static references do not prove useful experience. |
| Knowledge usefulness | AMBER | Compass chain passes experience/save/recall tests. Six stable facts have acquisition but no requirement references in the census. |
| Lore and History | AMBER | 703 History-producing versus 64 History-reading Adventures; 43 Lore-producing versus 23 Lore-reading. Personal records are valid, but accumulation exceeds callbacks. |
| Contacts and Favors | AMBER | Engine/save/lifecycle tests support the model; grants occur in only four and one Adventures respectively. |
| Merchant ecology | AMBER | Ten fixed-stock encounters support priced purchases, duplicate suppression and limited buyback. Sparse random access and low early balances limit practical reach. |
| Fresh-Traveler experience | AMBER | Fresh routes work; starting knife/lantern are local tools. Many milestone-10 survivors have never retained Gear. Enjoyment is not established by simulation. |
| Long-run progression | AMBER | 10/20 slot milestones and idempotence are tested; survivors fill capacity eventually, but later utility and spending lag accumulation. |
| Bank | GREEN within tested scope | Deposit/full/swap/oversized legacy/disposal/lifecycle and pending-reward tests pass; five-item limit remains explicit. No real saves touched. |
| Save/migration | AMBER | Normal fixtures, namespace isolation and reward interruption are covered. Malformed/unsupported saves fall back to EMPTY_SAVE; recovery UX deserves a separate design task. |
| Selector | GREEN within measured scope | Positive weights, seasonal gates, recency/replay handling and conditional follow-ups are covered. Warm desktop selection is small; no weights changed. |
| Replayability | AMBER | Recency and replay suppression help titles, but cannot prevent repeated premises or emotional rhythms. |
| Mobile presentation | AMBER | Six December openings measured at four requested sizes in Chromium; choices remain visible. Full device, Safari, overlays and every route were not exhaustively exercised. |
| Accessibility | AMBER | Native buttons, named regions, visible focus and reduced-motion CSS exist. No screen-reader, contrast certification or complete keyboard audit was performed. |
| Performance | AMBER | Warm Node selector/transition operations are small; 4.22 MB raw / 1.21 MB gzip JS remains a meaningful cold-load measurement gap. |
| Architecture | GREEN with bounded concerns | Typed data-driven content, central engine, registry Map, cached selector metadata, and central reward/storage boundaries are sound. Migration and main UI remain maintenance concentrations. |
| Test effectiveness | AMBER | Initial 2,661 tests passed while 14 new route-truth reproductions failed. Traversal is necessary but cannot establish truthful prose. New negative contrasts improve this gap. |
| Release process | AMBER | Main is unprotected, no repository rulesets, and no PR validation workflow. Generated gh-pages publication and source identity depend on operator discipline. |
| Automation readiness | UNMEASURED for unattended execution | Repository workflow is inspectable; no scheduled bridge execution was proved. Scheduler state/configuration was not changed or queried. |
| Documentation | AMBER | README count was stale; historical snapshots and contradictory-looking old checkpoints require interpretation. Current Roadmap takes precedence over older fixed continuity-lane targets. |
| Future scalability | AMBER | No immediate runtime rewrite justified. Pairwise diagnostic noise, bundle growth, copy/pasted count assertions and manual release safeguards deserve attention before major growth. |

## A. Executive summary

**SUPPORTED INFERENCE:** The game is technically viable for ordinary play and bounded content expansion after the validated repairs, but technical validity is ahead of evidence for sustained player satisfaction. The strongest systems are central reward placement, save namespace isolation, Bank/lifecycle boundaries, and optional equipment fallback. The largest player-experience concern is the gap between accumulating possessions/memories and encountering meaningful opportunities to use them.

**CONFIRMED OBSERVATION:** Seventeen scoped findings affect 17 of the 46 newer Adventures. They concern route narration, missing information, or reward disclosure, rather than save corruption or broad engine failure. Fourteen targeted tests were run red against the original source, then passed after repair; three additional route contrasts cover related discoveries. The inspection is unusually intensive and targeted: 17/46 is not an estimated defect rate for all 907 or proof of a trend over time.

**SYSTEMIC CONCERN:** Recent authoring often dramatizes correct procedure instead of a conflict with several understandable outcomes. The library benefits from clearer setup, but another inspection followed by an explanation and an honest deferral can become predictable. A later content initiative should give existing Gear, Knowledge, Contacts and money more varied consequences without adding new systems or guaranteed loot.

## B. Repository and production baseline

Canonical local path: `C:\Users\TheVi\.codex\.chatgpt-projects\g-p-6a91702b73b88191b132c0ad74a02d9a\lgsw-859-audit-integration-20261008`.

Origin: `https://github.com/mirpkered/lets-go-shall-we.git`. Starting main and freshly fetched origin/main: `d33cee210c1a248f582236af117aa11f28590386`; worktree clean; ahead/behind 0/0. Audit branch: `codex/comprehensive-project-deep-dive-20261202`. The superseded physical-setup branch was not reopened or altered.

Baseline gh-pages: `c402e86f9b10a31183bf5ff73f5ff5b8555068ed`; successful Pages run 46768519022. Public/QA URLs are the established GitHub Pages project URLs. Baseline JS `index-QDYBld62.js` (4,219,565 bytes), CSS `index-Cq3EZc6T.css` (34,202 bytes). The QA label `payoff-qa-2026-10-07` is a static string in qaPanel.ts and is not a reliable source-build identifier.

Registry: 907; depth 832 ADVENTURE / 59 ENCOUNTER / 16 DEEP_EXPLORATION; risk 331 LOW / 333 MODERATE / 203 HIGH / 40 SEVERE. Gear: 74 definitions, 72 carryable; stable Knowledge: 33.

Historical-corpus findings remain 405 = 395 repaired + 10 healthy/no-longer-reproducible, zero open. Current overrides derive 804 HEALTHY / 57 MINOR CONCERN within the closed 861 population; older ledger fields and checkpoints retain older snapshots. The separate newer-content findings add 17 repaired records, yielding **422 combined registered-library findings = 412 repaired + 10 healthy/no-longer-reproducible, zero open after validation**. Do not add the newer Adventures to the 861 classifications. See [findings](audits/deep-dive-2026-12-02/findings.json). RC12 remains 144 assignments / 124 Adventures / zero open.

## C. Coverage, methods and limitations

| Scope | Work performed | Limits |
|---|---|---|
| A — complete library | Static census of all 907, metadata, 7,968 post-repair scenes, 12,174 choices, declared effects/requirements, all Gear and stable Knowledge references, registry validation, complete pairwise diagnostic counts. | Metadata includes inferred overlapping tags. A reference is not proof of reachability, meaningful use, acquisition, or enjoyment. Historical-only warning pairs were not manually adjudicated. |
| B — newer 46 | All source scenes, choices, variants and endings read; every deterministic path explored under listed fresh, relevant single-Gear condition, and all-stable-Knowledge fixtures; 2,389 states and 1,335 terminal-path traversals, zero stalls. Every choice is reached in at least one fixture. Individual dispositions recorded. | Fixture repetitions are not unique routes. No full powerset of all possessions/memories, every legacy active save, or human playthrough was claimed. There are no chance/random choices in these 46. |
| C — targeted historical | Bridge Out, Empty Cradle, Unwritten Ending, relevant merchant/Contact/Favor callbacks, existing repaired-route tests, historical architecture/risk records and source comparison. | Representative comparison, not exhaustive new manual review of 861. Old content is viewed after substantial repairs, so it is not a pristine early-release cohort. |
| Systems | Engine, selector, storage, Bank/rewards, continuity types/catalogs, progression, UI/CSS, tests, package/lockfile and GitHub workflow evidence. | No penetration test, remote provider configuration audit, real-device Safari test, or full assistive-technology audit. |
| Simulations | 360 seeded Travelers: 40 for each of three visible-choice policies across current 861/901/907 registry subsets, December, up to 200 qualifying completions or death. Existing full-suite audit additionally runs 250 Travelers per five policies in July/October through 50 completions. | Subsets use today's engine/source, not reconstructed historical builds. The existing audit uses effects in scoring and must not be represented as a wholly visible-information policy. Small new samples and survival selection prohibit strong release-to-release causal claims. |
| Browser | Isolated localhost QA origin; six December openings × 320×720, 375×667, 390×844, 430×932; night ending/reload/reward flow; October map and November queue routes. | Existing production QA run preserved. Full merchant/Bank/progression overlays, every ending, normal mobile play and Safari not exhaustively browser-tested. |
| Experiments not completed | Full cold-load/network/heap profiling, enlarged simulation stability study, isolated code mutation campaign, complete contrast/screen-reader test, independent unattended scheduling execution. | These remain UNMEASURED, rather than inferred healthy. |

Evidence vocabulary: **CONFIRMED OBSERVATION** is directly reproduced or read; **SUPPORTED INFERENCE** links observations with explicit limits; **DESIGN CONCERN** requires human editorial judgment; **UNTESTED HYPOTHESIS** has not been reproduced; **UNMEASURED** lacks requested measurement. Individual reviews are in [NEW-CONTENT-REVIEW.md](audits/deep-dive-2026-12-02/NEW-CONTENT-REVIEW.md), with [route fixtures and counts](audits/deep-dive-2026-12-02/route-coverage.json).

Reproduce census/fixtures/desktop microbenchmarks: `node scripts/run-comprehensive-audit.mjs`. Reproduce the exploratory paired simulation: `node scripts/run-comprehensive-audit.mjs --simulate`. The runner creates an exclusive temporary Vitest entry and removes only that entry in finally; it does not change application state or scheduling. Do not run it concurrently with another invocation. If interrupted outside finally, inspect that named temporary entry before removing it.

## D. Content evolution and authoring effectiveness

Post-repair mean scenes / choices are: historical 861 **8.83 / 13.53**, October 21 **7.35 / 10.10**, November 2 **8.00 / 11.75**, December 1 **9.83 / 14.33**. These are descriptive counts, not quality scores. Differences are confounded by cohort size, genre, depth, and historical repair.

**SUPPORTED INFERENCE:** Recent content is especially clear about local tools, private property, information limits and uncertain evidence. The slipway names firm working positions; the hive story supplies local equipment and keeps the Traveler out of the flight path; orchard outcomes distinguish full and shallow irrigation; the net story accepts a property loss without inventing a rescue.

**DESIGN CONCERN:** Many recent scenes teach the same general lesson: inspect, avoid overclaiming, preserve uncertainty, let the responsible NPC decide. Stronger emotional examples are the reading-circle chair, late reader, family refrains and funeral return. These show that quiet stories need not be empty. The Bell Before the Flag is weaker because the ruling is the payoff and the race never develops. The new understudy story overlaps the older Unwritten Ending's theatrical missing-page material, but consent/credit differs from choosing a performed interpretation.

Older repaired Bridge Out has a richer interaction among visible rising water, testimony, tool advantages, chance, alternate priorities and partial rescue. Empty Cradle combines route evidence, time and family stakes. They demonstrate patterns worth retaining without requiring every quiet story to imitate a rescue.

Current rules catch real conceptual problems, but checklists alone did not prevent shared-ending leakage. Fourteen newly written route-truth tests failed while the old suite passed. Requiring “another question” can also encourage a formulaic extra inspection instead of genuine narrative development. Recommendations should improve contrasting-route review and editorial diversity, rather than add another long list of rules.

## E. Complete library census and repetition

The [registry artifact](audits/deep-dive-2026-12-02/registry.json) is authoritative for this census. Settings, roles, activities, tones and consequence tags overlap and do not sum to 907. Metadata often infers genre from prose; there is no reliable independent occupation/NPC-role/scene-geometry taxonomy for every Adventure. Those requested dimensions are manually assessed for the newer content and otherwise UNMEASURED.

Settings: town/market/inn 355; road/bridge 207; farm/homestead 189; domestic interior 163; river/ferry/lake 161; forest/wilderness/mountain 134; rail 107; mine/cave/underground 69; industrial/workshop group 59; church/graveyard/ruin 29; shore/dock 23. Activities: labor/repair 384, travel 243, negotiation/trade 222, investigation 190, social 156, survival 138, rescue/care 124, communication/witness 76, competition/game 17. “Combat/defense activity” is not the same category as combat presence: 800 classify NONE for combat, 59 POSSIBLE, 43 AVOIDABLE, 3 MULTIPLE, 2 LIKELY.

Fantasy: NONE 815, AMBIGUOUS 44, EERIE 22, CONFIRMED_SUPERNATURAL 11, FANTASY_THREAT 11, DUNGEON_FANTASY 4. Availability: 862 ALL_YEAR, 8 WINTER, 4 SPRING, 3 AUTUMN, 17 DECEMBER, 13 OCTOBER. All historical-presence tags are NONE, so its selection modifier is dormant.

The baseline analyzer produced 15,842 similarity and 3,415 structural warnings; post-repair regeneration produces **15,858 and 3,419**. Small text/scene changes alter inferred metadata and shape warnings, illustrating why these are not defect totals. Structural signatures compare scene insertion order and outgoing choice counts; they are not graph-isomorphism analysis. Whole-library pair adjudication was not attempted.

[Warning artifacts](audits/deep-dive-2026-12-02/warnings.json) preserve actual new-content/intersection pairs and cohort diagnostics; the baseline December 1 release report preserves the earlier Oct/Nov pair classifications. Historical-only raw pairs can be regenerated and are omitted to avoid redundant multi-megabyte logs.

Significant reviewed pairs:

| Pair | Class | Reason |
|---|---|---|
| Night School map / Old Yard route | A — meaningful repetition | Both ask the Traveler to publish public versus conditional private shortcuts around a sometimes-closed yard gate. |
| Quarry Weighbridge / Tally with Three Columns | A — meaningful repetition to avoid in future | Incorrect borrowed tare, unsettled measurement, qualified record and witness payment form a closely related decision experience. |
| Salt Grass / Cloth That Would Not Dry | A — meaningful repetition to avoid in future | Tested/ready portion versus damp/unready remainder, smaller honest sale versus delay. |
| Compass / Wet Seam | B — harmless metadata overlap, with aggregate formula concern | Different physical problems and outcomes; both still contribute to practical-inspection saturation. |
| Still Waiting / Night Mile | D — intentionally acceptable | Companionship/reunion differs from wayfinding after a missed connection. |
| Unwritten Ending / Understudy | D, editorial watch | Similar theater material; interpretation of a missing ending differs from attribution and consent. |
| Other equal choice-count signatures | C only where route context was inspected; otherwise E | Equal array signatures alone do not establish an equal graph or experience. |
| Remaining unreviewed historical warning pairs | E — needs manual review | No blanket harmless/defective classification is justified. |

Sparse settings are opportunities, not quotas. The more important gap is varied story structure: people who disagree for credible reasons, meaningful irreversible choices, uncertain outcomes that can still succeed, distinctive personalities, and callbacks that create a different decision.

## F–G. Individual new-content review and repairs

The [46-row review ledger](audits/deep-dive-2026-12-02/NEW-CONTENT-REVIEW.md) gives every title, stable ID, cohort, scene/choice count, narrative assessment, continuity observation, semantic disposition and finding ID. [Formal findings](audits/deep-dive-2026-12-02/findings.json) give exact witnesses, source scene, expected/actual behavior, rule, severity, correction and regression reference.

Seventeen repairs are limited to the post-861 scenario modules. They do not add Adventures or modify the engine, save schema, selector, capacity or reward amounts. Sixteen findings are LOW and the vote-erasure finding is MEDIUM. Stable existing scene IDs remain; three new terminal IDs preserve already-accomplished actions without restructuring the story. Legacy/no-proof defaults for the spring and siding remain neutral rather than guessing a route.

Minor clarifications also change “unread” to “without reading aloud” in Page with No Owner and “out of service” to “unused” for the tow post. No extra formal defect was invented for these wording changes.

**Compatibility limit:** The new variants use additive run-local flags. They do not migrate every historical active route; neutral defaults avoid false reconstruction where prior state lacks new proof. Existing pending saves still reference valid scenes. The historical audit records, existing 405 dispositions and original closure remain intact.

## H. Economy, Gear and merchants

Static declarations identify money effects in 513 Adventures (earnings and costs combined), gainItems in 368 (including temporary/non-Gear items), gainSupplies in 10, stable Knowledge-entry effects in 38, Lore in 43, History in 703, Contacts in 4, Favors in 1, repairs in 7, damage in 20, and no explicit breakItems writes. These are **opportunity declarations**, not rewards actually retained. Chance effects are inspected recursively; “money effects” is not “money earned.”

[Gear matrix](audits/deep-dive-2026-12-02/gear-matrix.json) covers all 74 definitions with source paths for acquisition, requirement references, condition effects and upgrades. The zero direct gainItems entries are the noncarryable starting Small Knife and Lantern; startRun supplies them, so they are not missing acquisition defects. Every carryable Gear has acquisition and requirement references in the current census. The matrix does not prove all references are useful, mandatory or accessible with a fresh wallet; bonus-only and unstructured prose utility need source interpretation.

Examples of breadth: Travel Rope is referenced by requirements in 81 Adventures, Pocket Toolkit 39, Heavy Leather Gloves 31. Narrower examples: Pack Frame and Folding Brush Saw each have requirement references in two Adventures; Brass Room Key has one acquisition Adventure and two requirement-reference Adventures. These are static counts, not grounds to delete an item. Condition changes and repair availability are concentrated, so apparent catalog breadth is not equally rich maintenance play.

Ten fixed-stock merchants offer posted products and a no-purchase exit; each transaction closes the encounter. Buying is not a persistent shop menu. Gear already carried or banked is excluded, affordability is explicit, Supply stack limits apply, and selected sellers accept only narrow carried-item buyback. The Bank is not a remote sale inventory. No generic universal repair/identification service was established.

**SUPPORTED INFERENCE:** Coins have genuine purchasing value, but access and practical spending are sparse in random journeys. Low median balances early and median cumulative spending of zero through 50 completions in these visible-text policies explain why the economy can feel inert. Do not solve this by broadly increasing payouts. A bounded follow-up should test clearer optional trade/repair opportunities and meaningful uses for Gear the Traveler already owns.

## I. Knowledge, Lore and world memory

[Knowledge matrix](audits/deep-dive-2026-12-02/knowledge-matrix.json) lists all 33 stable facts and exact acquisition/requirement source paths. Some readings are narration variants rather than consequential actions; they are not automatically meaningful applications. Acquisition presence does not prove that every route learns truthfully across the old library.

Six facts have acquisition references but **zero stable/prose requirement references**: water-hidden-behind-cladding; bell-tower-brace-warning-signs; fire-damage-hidden-structural-tie; ramp-load-bearing-at-support-feet; tie-rod-and-bracket-load-path; sorting-table-feed-jam. Classification: ACQUIRABLE BUT UNUSED in this scanned mechanism. Other facts remain NEEDS MANUAL REVIEW for strength of actual downstream utility unless individually traced; the compass fact is ACTIVE AND MEANINGFUL, with modest outcome leverage. Free-text generic Knowledge is not part of the 33-fact catalog and can explain simulation memory counts above 33.

The compass chain passes six focused tests: fresh no-Gear route, NORMAL/DAMAGED/BROKEN Trail Compass availability, no fact before the second bearing, saved early exit without fact, earned fact through reward completion/reload/an unrelated Bell Adventure, later gated recall, an uninformed viable lane route, and a deliberately chosen ridge delay despite knowing the fact. It is a good example of **experience → learning → later recognition → optional action**, but not a model for strong mechanical differentiation: ordinary directions already lead to the same safe lane.

History's 703 producing / 64 reading Adventure counts demonstrate a large personal-record surface and smaller callback network. Standalone History can be a meaningful authored self-description; it should not be presented as downstream world response unless another source consumes it. Lore's 43 producing / 23 reading counts likewise distinguish remembrance from later utility. Existing narrow Contact/Favor callbacks are coherent but too sparse to feel like a broad relationship system.

## J–K. Progression, playstyles and reproducible simulations

The 0–9 / 10–19 / 20+ Gear capacities are 1 / 2 / 3. Progression tests cover milestones, reward-independent qualification, idempotence, QA exclusion, explicit short exits, death, retirement and save handling. An important current rule differs from the prompt’s simplified “refusals do not count”: marked nonSubstantive endings earn a one-time hidden credit; **three distinct credited quick exits convert to one completion**. Success is substantive by default, so an unmarked brief refusal can count fully. This is a documented authoring/policy concern, not an engine change made here.

Injuries reduce run health; startRun uses max health and completion restores health. They do not create a verified persistent injury campaign. Character death ends personal Gear, money, Knowledge, Lore, History, Supplies, Assets, Contacts and Favors; Bank and device histories remain.

New simulations use three explicit policies: balanced uniformly samples available visible choices; cautious gives 3× weight to ask/wait/leave/retreat/observe/careful/check/listen/safe/decline labels; curious gives 3× to inspect/search/learn/examine/investigate/follow/read/try/compare labels. Policies do not inspect hidden rewards, probabilities or future outcomes. Requirements filter availability normally. First offered reward is carried when possible, overflow banked when possible, otherwise declined; first banked Gear is withdrawn if no Gear is carried. No optimal utility swap is modeled.

Seed = 1200001 + Traveler index × 7919 + policy index × 104729, reused across registry sizes. December; 40 Travelers per cell; stop at death, 200 qualifying completions, 400 attempts, or a stalled route. [Configuration, per-Traveler results and percentile summaries](audits/deep-dive-2026-12-02/simulation.json) permit reproduction. These are current-engine registry subsets, **not old production snapshots**.

Current 907 results:

| Policy | Reached 10; never retained Gear | First Gear acquisition attempt median / p90, among acquirers | Reached 50; median carried Gear / money / spent | Reached 100 / 200 |
|---|---|---|---|---|
| Balanced | 39; 18 (46%) | 7 / 32 | 24; 3 / 8 / 0 | 11 / 5 |
| Cautious | 36; 24 (67%) | 14 / 39 | 21; 2 / 6 / 0 | 11 / 4 |
| Curious | 37; 16 (43%) | 5 / 17 | 14; 2 / 7 / 0 | 6 / 0 |

First-acquisition percentiles exclude Travelers who never acquired Gear and are censored by death; they are not expected waiting times for all players. Milestone summaries condition on survival and qualification. At 200 completions samples are too small for meaningful balancing decisions. Death totals by the 200-completion horizon are 35/40 balanced, 36/40 cautious, 40/40 curious, not early-game mortality rates.

At 10 completions, never-Gear counts in the 861 subsets were 19/36, 24/36 and 18/39; in 901 they were 17/37, 21/33 and 20/40. These small paired sequences diverge when the selector pool changes; they do not establish that six additions caused better or worse survival or acquisition. The robust directional finding is **an appreciable early-game no-Gear population remains in every subset**.

At 50, p90 longest drought under the defined Gear/net-positive-coin/new-Knowledge metric is 12, 14 and 9 attempts for the current policies. This excludes Lore, History and story value; it is not “nothing happened.” Strict gated carried-Gear and Knowledge-choice use medians are zero through 50. This metric omits bonus-only use and passive recognition; it still supports investigating useful action exposure rather than creating more inventory definitions.

Different playstyles remain technically viable. Caution does not guarantee survival, curiosity is not always profitable, and Gear/Knowledge do not eliminate choice. No human enjoyment study establishes which approach is satisfying. The small sample does not justify a moral or optimal-play conclusion.

## L–M. Selector, persistence and lifecycle

The selector filters seasons and explicit character-gated follow-ups, excludes the last five eligible IDs when possible, draws among primary activities with recent-category pressure, then applies risk, seasonal affinity, historical and replay factors. Replay weights fall to .15, .045 and .012 after one, two, and three-plus plays. Long-run risk pressure changes with completions and recent risks. These mechanics are inspected in scenarioSelection.ts and exercised by the full suite; none changed.

Registration does not make conditional follow-ups available to a fresh character. Two outcome-rooted follow-ups intentionally need prior state. Content breadth in overlapping metadata is not equal selection probability, and repeat suppression of titles cannot prevent repeated “check, qualify, defer” experiences. Effective rarity of every individual Adventure was not independently estimated.

Bank tests cover fifth-item acceptance, sixth-item refusal without loss, explicit swaps, legacy over-capacity preservation, carried versus banked separation, discard confirmation and lifecycle persistence. Reward tests cover pending/full-storage decisions, repeated click/reload idempotence, duplicate suppression and unclaimed rewards lost at lifecycle end. Storage tests cover namespace isolation, randomized selections, old active saves, conditions/upgrades/provenance, risk history and reward screens. The extra compass fixture round-trips real normal save helpers in an isolated in-memory store.

**SYSTEMIC CONCERN:** loadSave catches malformed/unsupported content and returns an empty state. The raw string is not explicitly backed up or explained to the player by this path. No legitimate current save was shown lost here; recovery UX and handling a future unsupported version deserve a separate bounded task. Do not label that a reproduced production data-loss incident. No save schema or real player save changed.

## N. Mobile and accessibility

The browser was the Codex in-app Chromium surface on Windows. An existing production QA run was detected and preserved; all interactive fixture work used localhost port 5187 and its separate origin. No claim of iOS hardware, Safari, human playtesting, mobile-network speed or assistive technology is made.

All six December openings were measured at the four requested sizes, including the millrace's four-choice layout. No measured choice rect was outside the viewport or horizontally beyond it. Minimum choice heights were roughly 51–68 px; 320 px width used approximately 66 px heights. At 375×667, the QA document heights were 689–735 px while choice controls remained visible. This is vertical scrolling, not confirmed clipping; normal-play/no-QA height was not exhaustively compared.

The waiting ending survived browser reload; prepare/complete reward flow rendered correctly without items. October Night School showed the repaired information before publication. November Market Cross preserved the bench movement before payment/marking choices. No error-level console logs were captured in those interactions. This small sample does not verify every overlay or every route.

Native buttons, Actions regions, h1 headings, labels, visible focus outlines, reduced-motion CSS and native confirmation dialogs are present. Full keyboard traversal, focus announcement after every story replacement, contrast measurement, touch misactivation and screen-reader reading order remain recommended human checks.

## O–P. Performance, architecture, dependencies and test effectiveness

The repaired build is approximately 4,221.86 kB JS / 1,209.95 kB gzip; CSS remains 34.20 kB / 8.77 kB gzip. Vite's >500 kB advisory remains. Normal startup imports the entire scenario registry; production content is synchronous. A registry Map makes ID lookup direct; selector metadata uses WeakMap caches. Pairwise diversity runs are audit/QA-only, and their many warnings are a diagnostic-maintenance cost.

[Desktop microbenchmark](audits/deep-dive-2026-12-02/performance.json): 500 warm samples, selector p50 ~1.19 ms / p95 ~2.41 ms; simple choice p50 ~0.046 ms; fresh-save serialization p50 ~0.008 ms. These measurements exclude browser rendering, network, cold parsing and long-lived saves. They do not establish mobile startup health.

An intentionally simplistic size-proportional projection from 907 entries gives approximately 4.65/6.98/9.30 MB raw JS at 1,000/1,500/2,000, or 1.33/2.00/2.67 MB gzip if compression scales identically. This is arithmetic under an **UNTESTED HYPOTHESIS**, not a benchmark or forecast; fixed engine cost and changing content density invalidate exact linearity. Measure throttled cold start and representative device parsing before choosing content loading changes.

Engine/content separation is sound. Main.ts owns broad rendering/event responsibilities; storage.ts contains ordered compatibility logic. These are maintenance hotspots, not proof of a current architectural defect. Copy/pasted whole-registry count assertions across many test files make additive releases noisy; a shared test invariant could reduce churn without weakening per-scenario semantics.

Initial full suite: **136 files, 2,661 tests passed**. Existing route traversal proves actionability, destinations and effects but not the meaning of arbitrary prose. The original suite also explicitly asserted the ambiguous siding phrase “choose to wait or continue.” That assertion was replaced with neutral legacy-copy evidence, and new actual route contrasts now distinguish waiting from ridge continuation. Fourteen red reproductions plus repair show sensitivity for those cases; a separate systematic mutation campaign was not completed.

Dependency inspection reports seven vulnerable package nodes: 3 moderate, 2 high, 2 critical; all packages are development dependencies or their transitives. No package/lockfile upgrade was performed. The [Vitest UI advisory](https://github.com/advisories/GHSA-5xrq-8626-4rwp) concerns exposed API/UI and Windows browser/UI modes; ordinary test execution is not proof of that attack condition. The [esbuild advisory](https://github.com/advisories/GHSA-67mh-4wv8-2f99) concerns its development-server serving behavior. Other reported nodes include Vite, tinypool, source-map-js and vite-node. No exploitability certification or production compromise is claimed. A separate toolchain update should evaluate all advisories, compatible versions and CI behavior.

The known Pages annotation comes from GitHub's generated Pages workflow using upload-artifact@v4 with a deprecated Node 20 target forced onto Node 24. The deployment succeeded; it is not a gameplay failure. This dynamic workflow is not a checked-in gameplay deployment workflow that this audit can narrowly patch.

## Q. Release and unattended workflow readiness

GitHub API reports main **not protected** and an empty repository ruleset list. The only checked-in Actions workflow deploys the optional completion counter manually; Pages is GitHub-generated. No PR test/build check is attached. Therefore a change can merge without enforcing the local validation described in reports.

Source main and published gh-pages are separate histories. Manual build/copy/commit publication can publish an older or differently configured build unless source tree, environment and assets are deliberately verified. The static QA build string cannot prevent this. Existing gh-pages history provides known prior trees to restore via a new ordinary commit, but a full rollback drill was not performed.

Recommendations: attach required PR tests/build/ledger checks, generate source/asset identity at build time, and document exact publication and verification commands. These are recommendations only; no settings, protections, CI workflow or deployment architecture changed.

The repository's weekly instructions specify library-first planning, live rules, fresh ancestry, validation and failure reporting. They do not establish a durable scheduled execution bridge, authenticated runner setup, concurrent-run lock, idempotent batch identity or automatic recovery for staged/unpublished work. Demonstrated cloning/testing/pushing/PR/Pages/browser capability is not proof that unattended scheduling invokes them reliably. A future execution protocol should use a stable cycle ID, record source/branch/artifacts/status, detect an existing batch before authoring, and report blocked/staged states. Scheduler configuration was outside the inspected evidence and was not modified.

## R. Validation record

- Initial independent full run: 136 files / 2,661 tests passed, duration 715.65 seconds on this host.
- Fourteen new reproductions: 14 failed against original source; all passed after correction.
- Focused scenario/route run before three final added contrasts: 7 files / 39 tests passed.
- Compass lifecycle: 6 tests passed.
- Census/route/microbenchmark reproduction runner: passed.
- RC12: 144 assignments, 124 Adventures, 142 repaired, 2 no-longer-reproduce, 0 open/unreviewed.
- Registry and graph validation: included in census and full suite; stable Adventure IDs/count unchanged.
- TypeScript and production build: passed with existing bundle-size advisory.
- Final full suite: **138 files / 2,684 tests passed**, zero failures, 323.01 seconds. This includes the 17 new route-truth tests and six compass lifecycle cases. The source was stable throughout this final run.
- No weakened tests, package changes, save-schema changes, Gear-capacity changes or selector changes.

## S. Source control and deployment record

Audit commit `4431b2bf794b1d92354952f7057cb2e120d4edd5` was normally pushed on `codex/comprehensive-project-deep-dive-20261202` and squash-merged through [PR #10](https://github.com/mirpkered/lets-go-shall-we/pull/10) as source main `1916bf9592433a0e3ae0295207ccb624e3171055`. The complete diff and historical comparison passed. A fresh pre-publication fetch still reported baseline `d33cee2`, with no competing open PRs/issues. The merged tree exactly matched the validated tree. GitHub reported no PR checks; local validation is the evidence, not an enforced server gate.

Generated Pages commit `cf4adda30793447d02a1bc7336f71c8ac521edab` directly descends from `c402e86f9b10a31183bf5ff73f5ff5b8555068ed` and was normally pushed to gh-pages after rechecking main and Pages ancestry. [Pages run 46883016442](https://github.com/mirpkered/lets-go-shall-we/actions/runs/46883016442) completed successfully on December 2, 2026. No force-push or shared-history rewrite occurred.

**Release status: DEPLOYED AND LIVE VERIFIED.** Public and QA HTTP responses were 200; both browser screens loaded `index-Byb8fZnZ.js` (4,221,860 bytes) and `index-Cq3EZc6T.css` (34,202 bytes). Downloaded production JS and local validated JS share SHA-256 `e63205c440d1b1e7fe07ff2f168948cb6eb66af3195b06b65a5fcc9f5784a13a`. Vote preservation, stopped mill, restored spring and siding-wait fingerprints were present. QA's diagnostic button reports 907 Adventures. Public and QA rendered with no captured error-level console messages in this sample. The old static QA label remains `payoff-qa-2026-10-07`; it is not a reliable source identity.

Production verification preserved the existing normal For Whom the Bell Tolls run and QA Market Afternoon run. No run was cleared, abandoned or reset. Local route/layout work used the separate localhost origin. A documentation-only follow-up records this evidence without another gameplay deployment. The final chat report supplies the resulting documentation-main SHA and worktree state. The audit's own dev server was stopped; old branches, worktrees, untracked files and scheduler state were untouched.

Supporting artifacts include the [system inventory](audits/deep-dive-2026-12-02/SYSTEM-INVENTORY.md), [individual coverage ledger](audits/deep-dive-2026-12-02/NEW-CONTENT-REVIEW.md), [registry census](audits/deep-dive-2026-12-02/registry.json), [Gear matrix](audits/deep-dive-2026-12-02/gear-matrix.json), [Knowledge matrix](audits/deep-dive-2026-12-02/knowledge-matrix.json), [warning pairs](audits/deep-dive-2026-12-02/warnings.json), [browser measurements](audits/deep-dive-2026-12-02/browser-coverage.json), and [simulation configuration/results](audits/deep-dive-2026-12-02/simulation.json). Regenerate census/routes/performance with `node scripts/run-comprehensive-audit.mjs`; simulations with the same command plus `--simulate`; reconcile scope with `node scripts/validate-deep-dive-ledger.mjs`. Run from the repository root with lockfile dependencies installed.

## T. Proposed improvement roadmap — recommendation only

| Priority | Specific problem / evidence | Proposed bounded initiative and player benefit | Complexity / risk / dependencies / validation / human input |
|---|---|---|---|
| P0 | No unrepaired critical correctness/save-loss incident established | No emergency redesign justified. Preserve working lifecycle and reward rules. | Continue current regression checks; investigate any concrete save-loss reproduction immediately. |
| P1 | Missing enforced PR gates and source/build identity | Add test/build/registry/ledger checks and a verifiable build manifest; reduce accidental unvalidated or stale production releases. | Medium / low–medium; GitHub permissions and publishing decisions; test failed-check rejection and staged deployment; operator input required. |
| P1 | Early Gear drought across policies; low spending and rare later use | Run a focused first-20-completions playtest/expanded simulation and design a few useful acquisition/use/trade opportunities for existing Gear. Avoid broad payout changes. | Medium / medium; player intent and merchant encounter evidence; paired seeds plus human journals; design input required. |
| P1 | New-content prose defects survived graph traversal | Add contrasting incoming-route review for every shared ending and verify the premise, action and reward claims, including negative paths. | Small–medium / low; existing authoring tests; seed deliberate false claims in isolated fixtures; editorial input useful. |
| P1 | Development-toolchain advisories | Separate compatible Vite/Vitest/transitive update with a fresh lockfile, clean install, full tests and build; address actual dev-server/API exposure. | Medium / medium; version compatibility; no production dependency redesign; engineering decision required. |
| P2 | Six stable facts have no requirement references; Contacts/Favors very sparse | Prioritize meaningful later choice consequences for existing facts/relationships over new catalog entries. | Medium / medium; individual fact/character review; acquisition→save→later action tests and no-memory viability; author input required. |
| P2 | Repeated qualified-inspection rhythm | Editorial batch review of goals, NPC personalities, emotional stakes and endings; reserve practical inspection for premises that earn it. | Medium / low implementation risk; human playtests; compare actual player experience rather than warning count; design input required. |
| P2 | Unsupported/corrupt save fallback is silent | A bounded recovery UX/backup design before future schema work; preserve recoverable raw data and explain unsupported versions. | Medium / medium; storage contract and privacy; malformed/future/partial save fixtures and browser recovery; design input required. |
| P2 | Cold mobile startup and long-session costs unmeasured | Measure throttled first load, parse/render, long save sizes and memory on representative mobile devices before selecting lazy-loading changes. | Small investigation, potential medium implementation / medium risk; device access; before/after traces; architecture decision only after evidence. |
| P2 | Many count assertions and manual release steps | Centralize test-only registry expectations and preserve a concise release checklist with reproducible commands. | Small / low; keep per-scenario promises; full suite plus intentionally changed count; no gameplay design input. |
| P3 | Existing quiet stories deserve richer callbacks | Reuse a small number of named people/places with a different dilemma; avoid a universal reputation system. | Small per story / low–medium; continuity source registry; fresh and returning-character tests; editorial input required. |
| P3 | Accessibility confidence incomplete | Screen-reader and keyboard sessions on existing UI; fix only reproduced focus/label/contrast failures. | Small–medium / low; assistive technology access; observed tasks; user evaluation valuable. |

## U. Human playtest shortlist

Use QA for controlled starting state and normal saves for progression. These are recommendations, not completed human tests.

| # | Adventure / system and starting route | Decision / reason | Healthy feel; reportable issue |
|---|---|---|---|
| 1 | Fresh Traveler, first ten normal Adventures, no seeded Gear | Keep a short journal of offers, choices, coins and remembered outcomes | Understandable progress without farming; report persistent directionlessness or no visible reward choices. |
| 2 | Compass among Iron Pegs, no Gear: ask Ada → clear ground → record comparison | Decide marker versus county record | Learn through experience without becoming a boundary expert; report fact before actual recheck. |
| 3 | Night Mile, learned fact after reload and an unrelated story | Recheck beyond rails, then compare signed lane versus ridge | Recognition should aid a decision; report if the extra Knowledge feels merely decorative. |
| 4 | Night Mile without Knowledge | Ask Ivo, then wait; contrast continue ridge | Clear route-specific shelter/delay, no claim of an unchosen journey. |
| 5 | The Line Left for the Understudy | Ask Sella, announce adaptation, choose credited ending | A human creative dilemma with respect for both actors; report if agency feels like filling in a consent form. |
| 6 | Bell Before the Flag | Hear runners, accept first movement versus restart | Ruling should feel consequential; report if story ends before the interesting event. |
| 7 | Chair Left for an Absence | Add another chair versus share remembered chair | Quiet emotional distinction; report whether either route erases absence or makes the newcomer a substitute. |
| 8 | The Empty Cradle, fresh versus carried suitable tool | Family account versus ground clues, attempt rescue | Fair danger and personal stakes; report missing physical setup or automatic tool success. |
| 9 | Bridge Out, fresh then suitable tool | Inspect support versus help people; experience a failed brace | Failure follows visible risk and alternatives remain understandable; report arbitrary unavoidable punishment. |
| 10 | The Net Floats behind the Breakwater | Recover mesh, then cut lead section versus mark return | Real property tradeoff; report if both endings feel identical. |
| 11 | The Fish Cart before the Toll | Fit board, cross slowly, then hold for repair | Arrival position remains true; report any claim the crossing never occurred. |
| 12 | Applause Is Not a Vote | Count vote, decline personal certification | The vote remains real; report if refusal overturns others’ decision. |
| 13 | The Portrait from the Side Window | Ask household, approve cropped proof | Privacy and the two-coin fee should be legible; report invisible payment or presumed consent. |
| 14 | The Spring below the Ridge | Clear feeder then leave with barrel | Restored trickle persists in narration without promising full water supply. |
| 15 | The Roadside Tinker, enough coins, empty relevant slot | Buy existing wrench, then meet Broken Wheel | Price and later usefulness should make sense; report no meaningful reason to spend. |
| 16 | Last Clean Apron → A Loaf Set Aside with the named Favor | Accept help, later consume meal offer | A remembered person and one-use offer, not generic reputation; report duplicated consumed Favor. |
| 17 | Bank with five items and a carried item | Deposit requiring swap, cancel discard, reload | Explicit consent, no silent loss, same condition/upgrades/provenance. |
| 18 | Traveler at 9 then 19 qualifying completions | Complete substantive route and resolve pending rewards | Slot unlock and messages occur exactly once; report duplicated or premature count. |
| 19 | Long-lived Traveler, 50+ completions | Review Gear, Knowledge, coins, Bank and actual uses | Possessions express a useful journey; report many accumulated items/facts with no remembered use. |
| 20 | Millrace and Quarry Weighbridge in the same session | Choose monitoring/limited count versus stopping/defer | Test whether distinct settings still feel like the same inspection quiz; report unclear authority or payment. |

## V. Direct project conclusions

1. **Healthy enough to expand?** Supported after validated repairs, with AMBER editorial/economy/release concerns. No broad engine rewrite or capacity change is justified.
2. **Has quality improved?** Physical setup and information discipline are stronger in recent examples; comparative enjoyment is unmeasured, and recent shared-ending defects prevent an unconditional “yes.”
3. **Are rules effective?** Partly. They protect equipment and epistemic boundaries, but rule compliance is not proven by traversal and can encourage procedural sameness.
4. **Largest player weakness?** Useful continuity often arrives later or is used rarely; early Gear drought and low spending compound an inspection-heavy story rhythm.
5. **Largest technical risk?** Unenforced release gates and unverifiable build/source identity; cold mobile bundle cost is the largest unmeasured scaling risk.
6. **Fresh economy satisfying?** Not established. The no-Gear-at-ten population and minimal spending warrant human testing and a bounded opportunity study.
7. **Long-term progression meaningful?** Capacity functions and survivors fill it; whether items/facts earn those slots is less convincing.
8. **Gear/Knowledge integrated enough?** Catalog support is broad but actual encounter/use is sparse; six facts have no scanned requirement use.
9. **More repetitive?** Repetition is demonstrable among recent practical-record stories, but no controlled library-wide temporal enjoyment trend was measured.
10. **Feature needing support?** Existing Knowledge, Contacts/Favors and merchant/repair opportunities deserve content before new persistence systems.
11. **Next major initiative?** Release reliability plus a focused first-20-completions continuity-opportunity project, informed by human playtests.
12. **Future batches?** Distinct goals, personalities, consequence shapes and meaningful existing-state applications; fewer interchangeable inspection/qualification endings.
13. **User playtests?** The twenty targeted sequences above, especially first ten normal starts, compass→night, quiet chair, risky bridge and Bank milestone flows.
14. **Immediate repair?** The scoped route defects were necessary and are repaired; systemic proposals require separate decisions.
15. **Leave alone?** Gear capacity, save schema, selector weights, broad coin balance, stable IDs, central reward/Bank lifecycle and the closed historical audit.

**Primary investigation status: COMPREHENSIVE DEEP DIVE PARTIALLY COMPLETE — LIMITATIONS DOCUMENTED.** The complete-library census, individual 46-story source/fixture review, scoped repairs and full automated validation are complete. Cold mobile startup, Safari/physical-device testing, complete accessibility/overlay coverage, exhaustive state powersets, large stable long-run samples, and a systematic mutation campaign remain uncompleted. These limits do not constitute an established gameplay blocker. A complete-library census and finite 46-story review do not constitute exhaustive human review of 907 Adventures.
