# Phase 4 — Narrative Diversity, Adventure Depth and Authoring Quality

Date: 2026-12-03
Baseline: `e56b98f6e2173be8f68344e9b76c769c5125c62a`
Branch: `codex/phase-4-narrative-quality-20261203`

## Executive summary

The source evidence supports a bounded improvement to **The Bell Before the Flag**. The earlier deep dive found that its start ruling ended the story before the footrace played out. The revision makes the ribbon stakes explicit and gives the existing restart, first-movement, and uncertain-result choices three truthful outcomes. It preserves the Adventure’s identity and route structure.

The targeted review also supports leaving many apparently procedural or quiet stories alone: source shows distinct human priorities, real alternatives, intentional ambiguity, or a compact payoff. The principal cross-library concern remains repetition in some practical record/inspection premises and a tendency for the most careful answer to become the only interesting answer. It is a selection and editorial concern, not a reason to rewrite the historical library.

Subjective player enjoyment remains unverified. Phase 4 therefore accepts the Bell revision with limitations and includes a focused mobile playtest plan.

## Baseline and coverage

| Evidence | Baseline observation |
|---|---|
| Canonical main and starting branch base | `e56b98f6e2173be8f68344e9b76c769c5125c62a` |
| Origin | `https://github.com/mirpkered/lets-go-shall-we.git` |
| Registered Adventures | 907: 832 ADVENTURE, 59 ENCOUNTER, 16 DEEP_EXPLORATION |
| Gear / Knowledge | 74 Gear definitions; 33 stable Knowledge facts |
| Semantic ledger | 422 findings: 412 repaired, 10 healthy/no-longer-reproduces, 0 open |
| RC12 | 144 assignments / 124 Adventures / 0 open |
| Current production | Gameplay source `f7af9fc316352bfecaa9e24cca5a6d9abcc7b9ff`; 907 Adventures. Main has since included tooling/documentation changes. |
| Targeted source review | 24 historical Adventures, five reference stories, selected December 1 stories and six named similarity pairs. See the review ledger for the actual population and evidence. |
| Reused evidence | Existing 46 post-audit source/route review, route fixtures, registry census, and December 2 similarity dispositions. Not rerun. |

The historical sample was selected across six Adventures per risk tier and a range of activities. It is a purposive editorial sample, not a statistically representative estimate of whole-library quality. The 46 newer Adventures retain their December 2 route-coverage record; this Phase 4 effort did not repeat that exhaustive review.

## Narrative findings

- The strongest sampled stories distinguish the immediate choice from its consequence: `bridge-out` separates people, cargo, waiting, and retreat; `the-empty-cradle` lets testimony and physical traces redirect a search; `the-last-post-at-miller-fence` gives both property owners legitimate reasons and allows a temporary repair.
- Quiet stories such as `the-chair-left-for-an-absence`, `the-room-for-a-late-reader`, and `two-voices-for-one-song` offer human choices without requiring danger or persistent rewards.
- The recurring concern is a cluster of stories where the Traveler inspects evidence, qualifies a record, and leaves the responsible party to decide. Some instances are distinct and useful; the repeated experience becomes noticeable when the role, decision pattern, emotional tone, and payoff also match.
- A number of intentionally unresolved mysteries work because retreat itself is a meaningful decision. A terminal text that only narrates the act of waiting without a changed situation is less satisfying, but that observation alone does not establish a defect.
- The **Bell** was the clearest bounded improvement: the start discrepancy was clear, but a restart only began another race off-screen. The choice to uphold first movement also lacked a realized race result.

## Implementation ledger

| Adventure | Change | What remains unchanged | Regression coverage |
|---|---|---|---|
| The Bell Before the Flag — `the-bell-before-the-flag` | Names Mara and Len, establishes the blue ribbon as the race stake, and gives restart, upheld first movement, and uncertain record distinct race outcomes. | Stable Adventure ID; all nine scene IDs; all choices and destinations; risk/depth; reward effects; persistent state; selector behavior; save schema. | New route-contrast test traverses the evidence route to all three judgments, checks their different results, asserts the prior scene-ID set, and verifies no money/History change. Existing all-route fresh-character and Knowledge-chain tests remain in place. |

The fixed finish in a completed race is authored outcome text, not a claim that the engine models runner skill or a randomized contest. This is a narrative payoff, not a new contest mechanic.

**Disposition: ACCEPT WITH LIMITATIONS.** The revision addresses the source-based concern and retains technical/semantic integrity. Human confirmation is still needed for whether the fixed finish feels fair and satisfying.

## Authoring-process improvement

`docs/AUTHORING_CHECKLIST.md` now asks authors to make a brief concept note stating what the Traveler experiences, what changes when they engage, and how the closest existing story differs in role, goal, relationship, choice, consequence, or payoff. It adds a batch-level check for repeated experience and emotional rhythm, alongside metadata. It explicitly allows a compact encounter to be complete and warns against forcing extra complications or category quotas.

This makes the existing originality and payoff rules easier to apply without adding a new universal scene formula. The repository’s scheduled weekly task prompt was not changed; no scheduler or Phase 2 infrastructure was touched.

## Review ledger, examples, and future planning

The detailed [narrative review ledger](audits/phase-4-narrative-2026-12-03/NARRATIVE-REVIEW.md) contains:

- the complete stratified 24-Adventure source sample and all nine editorial dimensions;
- the recent-content follow-up, similarity dispositions, and candidate decisions;
- concise before/after evidence;
- reference examples for short, practical, quiet, discovery, alternate-route, continuity, and non-reward storytelling;
- 12 optional future concept seeds, not authored or registered;
- a specific Phase 5 handoff using existing Gear and Knowledge only.

The concept list is planning material, not a quota. It must be compared against the then-current library before any later use.

## Semantic and save safety

The Bell revision is prose-only. It introduces no flags, effects, reward changes, or requirement changes. No stable scene ID was removed or renamed. The test asserts the existing nine IDs; `comprehensiveKnowledgeChain.test.ts` still traverses the Bell and reloads before Night Mile. No historical defect record was added or changed. Historical 861 scope remains unchanged, and no new Adventure is added or removed.

## Human playtest package

### Normal play

Play naturally and notice only what stands out: whether a situation draws you in, whether people feel distinct, whether the choices express different intentions, whether the ending reflects your choice, and whether repeated story rhythms become noticeable. Do not optimize rewards or try to complete a checklist. Optional feedback: *Adventure / moment that stayed with me / choice that felt unclear or false / anything that felt repeated.*

### Targeted QA

| Adventure / system | Starting state and route | Healthy experience | Report if… |
|---|---|---|---|
| The Bell Before the Flag — `the-bell-before-the-flag` | Fresh Traveler; ask both runners; compare the restart, first movement, and uncertain record routes. | Each judgment changes the event and record; nobody is labeled dishonest without evidence. | A finish seems unfairly predetermined, a route claims an unchosen action, or the ribbon/result is unclear. |
| Applause Is Not a Vote — `applause-is-not-a-vote` | Fresh; compare counted vote, open proposal, and leave. | Applause is not converted into consent; the player can decline responsibility. | The scene feels like a lesson with no human reason to care. |
| The Line Left for the Understudy — `the-line-left-for-the-understudy` | Fresh; ask Sella or Elias, announce the adaptation, then choose credited ending or leave the page open. | Consent and authorship remain with the actors; either ending is complete. | The Traveler seems to decide for either actor or the credit claim is false. |
| The Camp with Fresh-Cut Wood — `camp-with-fresh-cut-wood` | Fresh; inspect then wait; compare to marking/withdrawing. | The uncertainty is deliberate and the cautious choice feels complete enough. | Waiting feels like a button that does nothing or the story implies knowledge never observed. |
| The Whistle and the Wind — `the-whistle-and-the-wind` | Fresh; listen first, then compare scoring imitation versus including the bird’s reply. | The light contest remains playful; no one pretends the bird entered. | The contest outcome ignores the chosen rule. |
| The New Spoke Key — `the-new-spoke-key` | Fresh; test the unloaded spare, observe the weak tooth, harden or defer. | Feedback names exactly what the tool can and cannot do; ownership is explicit. | The tool is treated as safe or successful beyond the test. |
| The Last Post at Miller Fence — `the-last-post-at-miller-fence` | Fresh; compare immediate drive, boundary-book agreement, temporary brace, coin, and pliers. | Both owners’ stakes are respected; temporary work does not settle the boundary. | Payment/tool transfer does not match the selected route. |
| Bridge Out — `bridge-out` | Fresh/no rope; choose people-first and lower route. Optionally repeat with a usable rope and compare. | Rope changes the approach but not the current, load, or outcome certainty. | The tool guarantees rescue or the ending moves someone across without that route. |
| The Empty Cradle — `the-empty-cradle` | Fresh; ask family first, follow prints to the creek, then compare search/retreat choices. | Conflicting evidence and time matter; a false lead does not claim a rescue. | The player cannot understand the physical route or the outcome ignores time/choice. |
| Night Mile past the Siding — `the-night-mile-past-the-siding` | Play once without Knowledge, then with `nearby-iron-can-deflect-a-compass`; choose signed lane versus ridge. | Knowledge improves recognition but does not force a route or promise success. | The callback claims the Traveler had an experience they did not have. |

These are playtest prompts, not claims that human play has occurred.

## Validation, source control, and production

Fresh local validation on this branch: focused Bell and Knowledge-chain tests passed (2 files / 11 tests); release-tool tests passed (9); weekly automation tests passed (9); RC12 passed (144 assignments / 124 Adventures / 0 open); full Vitest passed (139 files / 2,688 tests); and `npm run build` passed TypeScript and Vite production build. The build retains the existing large-JavaScript-chunk advisory (4.23 MB raw, 1.21 MB gzip). `git diff --check` passed. Existing registry, route graph, selector and responsive-layout tests passed within the full suite; the responsive contract covered 907 Adventures, 7,968 scenes, and 2,802 text variants.

An isolated desktop Chrome QA launch exposed the expected build identity and 907-Adventure picker in its accessibility tree; QA diagnostics stated that simulations do not change real save state. The requested 320–430 px viewport visual checks were not completed, and no real iPhone/Safari test was performed. The prose-only change adds no responsive styles. These are verification limits, not a claim of mobile certification. No economy simulation was rerun because economic mechanics and rewards did not change. Source control, protected PR, merge, and production evidence must be appended after those stages actually complete.

## Phase 5 handoff

Investigate specific applications rather than adding systems or content by quota:

1. Reassess whether existing **Trail Compass** routes provide a meaningful choice advantage, especially `the-pass-before-snow` and `the-night-mile-past-the-siding`, while keeping an ordinary alternative.
2. Preserve bounded uses of **Travel Rope** in `bridge-out`, `the-empty-cradle`, `under-the-ice`, and `the-sound-in-the-well`; avoid repeating water rescues.
3. Consider an outcome-changing application for **sorting-table-feed-jam** or the structural Knowledge facts listed in the handoff only if a current story naturally supports recognition and a fresh-Traveler fallback.
4. Continue relationship-specific Contacts/Favors only when the established person, offer, and consumption are part of the story. No generic reputation or parallel persistence is proposed.

No Phase 5 work was begun.
