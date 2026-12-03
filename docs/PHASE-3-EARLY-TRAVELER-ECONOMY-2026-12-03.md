# Phase 3 — Early Traveler Experience and Economy

Date: December 3, 2026
Baseline source: `fb628c10ad8c5f2cdec7bde40bdca6d57e5ea6cc`
Decision: **Baseline retained; no gameplay candidate met the evidence gate.**

## A. Executive summary

The starting library already contains many real acquisition and payment routes. The measured early gap is the conversion from a visible opportunity to an actionable and selected outcome, especially for material purchases and early use of carried Gear. In the 250-Traveler seasonal cohorts, most survivors saw an optional Gear offer by completion 10, yet about 42–60% retained any persistent Gear. Nearly all saw a positive-money choice, but the median cumulative inflow was only 0–2 coins, the median coin outflow was zero, and material purchases were rare.

One localized purchase experiment lowered the Market Day Travel Rope from three coins to two. In the valid visible-choice policies, it did not change Gear retention or median spending at completion 10, and the limited affordability changes were inconsistent by season and milestone. The experiment was reverted. No wages, prices, rewards, Gear, Knowledge, selector rules, capacity, progression, persistence, or player saves were changed.

The only retained implementation is measurement support in `src/rewardRealizationAudit.test.ts` and this report with reproducible artifacts. This phase does not establish that players dislike saving money or declining Gear; that needs normal-play observation.

## B. Baseline and system constraints

| Measure | Verified baseline |
|---|---:|
| Registered Adventures | 907 |
| Depth | 832 ADVENTURE / 59 ENCOUNTER / 16 DEEP_EXPLORATION |
| Risk | 331 LOW / 333 MODERATE / 203 HIGH / 40 SEVERE |
| Gear | 74 definitions / 72 carryable |
| Stable Knowledge | 33 facts |
| Semantic ledger | 422 findings: 412 repaired, 10 healthy/no longer reproduces, 0 open |
| RC12 | 144 assignments / 124 Adventures / 0 open |
| Gear capacity | 1 slot at 0–9 completions, 2 at 10–19, 3 at 20+ |
| Bank | 5 eligible Gear/Relic items; separate from Traveler progression |

The repository was checked out at the supplied canonical baseline on a fresh Phase 3 branch. `origin/main` matched the starting commit; `origin/gh-pages` was `3a95131347c0b09284d5a568305d8fccb6b721dd`. The main checkout was clean at preflight, the origin URL was canonical, and no open PR or issue was found. The legacy reward/merchant refinement work is already in main ancestry. No Phase 1 or Phase 2 files, scheduler settings, or weekly state branch were modified.

The live production manifest was re-read. Production and QA returned HTTP 200. Manifest/build identity reports source `f7af9fc316352bfecaa9e24cca5a6d9abcc7b9ff`, tree `e50727506de1b979179098e48922e7498f8871d6`, 907 Adventures, successful validation run `46957620134`, JS `assets/index-p07dT8_l.js`, and CSS `assets/index-D5NriGc1.css`. Downloaded JS, CSS, and build-identity SHA-256 values matched the manifest. No Phase 3 gameplay deployment was needed.

## C. Opportunity funnels

### Gear

Among Travelers who survived to ten qualifying completions, a persistent Gear offer had been visible to approximately 86–93% across the three primary policies. Any persistent Gear had been retained by 42.2–60.0%; carried-Gear presence was close to ever-owned presence. Thus source availability is not the only bottleneck. Selection, route exposure, later loss, and how much a player values the offered item remain relevant.

The early-use signal is sparse in these simulated paths: approximately 0.00–0.02 authored Gear-use events per Traveler by completion 10. This counts explicit authored uses; it does not measure passive protection or every narrative benefit. A registry scan finds 17 potential Travel Rope acquisition Adventures and 81 Adventures with a compatible use route. That is not proof the same Traveler will encounter or choose those routes.

### Money and purchases

By completion 10, 93–98% of reached Travelers had seen a positive-money choice, but the median cumulative gross inflow was 0–2 coins. The engine simulation recorded about 0.66–1.16 positive payment events per reached Traveler, depending on policy and month. This means earning choices are broadly present; low early balances reflect small amounts, route selection, and survival-conditioned exposure together.

Material purchase opportunities were much rarer: about 4–7% of reached Travelers encountered a material-purchase option by completion 10, with only 0.01–0.04 affordable purchase options per Traveler and 0–0.02 completed material purchases per Traveler. Merchant encounters reached only 4–7% by that point; affordable merchant stock and actual purchases were rarer still. Median cumulative coin outflow was zero at completion 10 and remained zero through completion 50 in the primary cohorts.

The simulation distinguishes an authored material purchase from total negative coin movement. Its cumulative outflow includes losses and other deductions; it must not be described as purely voluntary spending. Exact metric definitions and limitations are in `docs/audits/phase-3-economy-2026-12-03/baseline-simulation.json`.

### Knowledge and other continuity

No Gear definition or Knowledge fact was added. The existing inventory remains 33 stable facts. Earlier audited work identified six facts without scanned `requirements` references, but that static scan does not prove they lack all utility; this phase did not find a specific early application whose route and consequence were strong enough to modify. Contacts and Favors remain sparse in the prior audit evidence; no new acquisition or consumption mechanism was introduced.

## D. Simulation methodology

The baseline uses the production scenario selector, engine, normal ending/reward resolution, and Bank helper. It starts 250 fresh Travelers per policy for July and October, with a maximum of 100 qualifying completions and 500 selected Adventure attempts. The seed formula is `month*1000003 + travelerIndex*7919 + stablePolicyIndex*104729 + seedOffset`; the baseline offset is zero. The reusable 36-row output covers milestones 1, 5, 10, 20, 50, and 100.

The primary policy heuristics use only visible choice wording and hints:

- **Balanced:** modestly favors helpful and safer phrasing; discounts visible risk and explicit visible costs.
- **Cautious:** favors visible safer/leave choices; cost sensitivity comes only from explicit price/cost words.
- **Curious:** favors visible inspection, search, learning, investigation, comparison, and exploration wording.

Death, reaching the milestone, and censoring are separate counts. No Traveler was censored before a reported milestone. These are proxies rather than representative human behavior; policy weights are simplified, and all milestone rates are conditioned on survivors. July and October are two seasonal points, not a full-year sample. Results at 100 are especially survivor-conditioned: only 58–145 of 250 reached the 100-completion milestone in a policy/month cohort.

Two older diagnostic policies in the existing audit score hidden effect fields and were excluded from Phase 3 conclusions. A hidden-cost version of the cautious heuristic was caught during review and replaced; the cautious baseline was rerun using visible text before reporting. Full raw test logs were kept outside the repository. The compact reproducible data is in `docs/audits/phase-3-economy-2026-12-03/baseline-simulation.json`.

## E. Candidate evaluation

| Candidate | Scope | Disposition | Evidence |
|---|---|---|---|
| Add another ordinary Gear grant/source | Existing Adventures only | REJECT / defer | At completion 10, most survivors had already seen a Gear offer. A blanket source increase would reward quantity without establishing that missing supply is the dominant bottleneck. |
| Add or broaden small wages | Existing paid-work routes | REJECT / defer | Positive-money opportunities were already visible to most survivors. No individual underpaid route was established as a current defect; broad wage changes risk inflation and would alter the meaning of unpaid/helpful choices. |
| Reduce Market Day Travel Rope price from 3 to 2 coins | `market-day`, existing `travelRope` | REJECT | Paired 250-Traveler July/October runs with balanced and curious policies showed no completion-10 Gear-retention or median-spending change. Purchase-affordability shifts were small and inconsistent; by completion 50, balanced results were unchanged, while curious shifts moved slightly in opposite directions across months. The source experiment was reverted. Full comparison: `market-rope-price-experiment.json`. |
| Force or increase merchant selection | Selector | PROHIBITED / not pursued | User boundary explicitly protects selector weights and forced merchant encounters. Existing selective fixed-stock shops remain unchanged. |
| Add a Knowledge application | Existing fact | DEFER | No specific early-acquirable fact and later route combination had enough evidence for a safe, meaningful consequence change in this narrow pass. |

The price experiment did not reach the provisional ten-percentage-point Gear-retention goal and did not show a stable smaller spending gain. No independent confirmation run was warranted after it failed the development-seed acceptance gate.

## F. Implementation ledger

No Adventure source was retained as changed. No stable Adventure or scene ID was added, removed, or modified. Gear and Knowledge catalogs are unchanged.

`src/rewardRealizationAudit.test.ts` now supports a visible-text balanced policy, stable policy seed indexes, policy and seed-offset filters for paired runs, Adventure-attempt counts at milestones, and explicit earning/material-purchase opportunity counters. The cautious policy no longer reads hidden cost effects. Existing hidden-effect diagnostics remain outside the Phase 3 primary results. These changes improve measurement only; they do not run in the production application.

## G. Before/after and long-run guardrails

There is no accepted gameplay implementation, so the production before/after is unchanged. The market experiment is a rejected candidate, not a final candidate release.

At completion 10, survivor-conditioned Gear retention was:

| Policy | July reached / deaths | July ever-owned Gear | October reached / deaths | October ever-owned Gear |
|---|---:|---:|---:|---:|
| Balanced | 225 / 25 | 57.8% | 230 / 20 | 60.0% |
| Cautious | 244 / 6 | 42.2% | 241 / 9 | 44.8% |
| Curious | 222 / 28 | 55.9% | 225 / 25 | 57.3% |

Each cohort started with 250 Travelers; censoring before ten was zero. These rates do not establish that a Gear-free run is bad or that a player should keep an offered item.

At completion 50, reached survivors ranged from 123 to 200 per policy/month, while median coin outflow was still zero. At completion 100, median coin balances ranged roughly 11–20, but reach counts were only 58–145 per cohort. Material purchases rose with more exposure, but the longer-run values cannot be generalized beyond these survivor-conditioned policies. No broad earnings, price, or risk changes were made, and no farming or save exploit was introduced.

## H. Gear experience

The static matrix shows the Travel Rope already has multiple acquisition paths and broad authored use. Current offer exposure by completion 10 is high, while use events are nearly absent in the simulated early paths. The evidence favors better observation of whether Travelers encounter and value useful applications over adding another general source. Capacity remains one item until the tenth qualifying completion, by design; this phase did not change it.

## I. Money and merchants

Existing paid-work choices, the All Aboard! porter-to-kiosk route, Market Day, and ten fixed-stock merchants already provide acquisition and spending paths. At completion 10, median gross inflow was low and median outflow zero; by completion 50, median balances were about 5–10 coins while the median outflow remained zero. Under these policy proxies, the clearest system-level concern is sparse affordable purchase exposure rather than a proven need for more wages or cheaper stock.

The data do not show whether human Travelers are saving intentionally, missing a route, or deciding that current stock is not worth a slot. Do not interpret the low purchase rate as permission to force shopping or add artificial sinks.

## J. Semantic, narrative, save, and mobile safety

No gameplay route changed, so no route-semantic or reward regression was introduced. Existing scenario ownership, pending reward, save/migration, Bank, progression, and selector implementations remain intact. The full current validation suite was run before publication; results are recorded in section K below.

Production and QA endpoints and their manifest assets were rechecked as a baseline. No Phase 3-specific mobile browser session or real-device Safari test was performed because no gameplay UI change was accepted. Thus device-level presentation remains unmeasured in this phase; HTTP 200 and matching asset hashes do not prove rendering or usability.

## K. Validation

Final local validation on the Phase 3 branch:

- `npm run test:release-tools`: 9 tests passed.
- `npm run test:weekly-automation`: 9 tests passed.
- `npm run validate:rc12`: passed; 144 assignments, 124 Adventures, 0 open.
- `npm test`: 139 test files passed; 2,687 tests passed, 0 failed (388.72 s).
- `npm run build`: TypeScript passed; Vite production build passed (136 modules).
- Registry release validation and inventory/save/Bank/progression/selector checks ran in the full Vitest suite; the registry entry-point test validated all 907 registered scenarios.
- `git diff --check`: passed.
- Build emitted the existing advisory that the minified JavaScript chunk is over 500 kB (4,226.30 kB raw, 1,211.63 kB gzip). No code splitting or bundle-limit change was made.
- Simulation: baseline 250 Travelers per policy per month, July and October, through 100 completions, with a 500-attempt cap; candidate comparison used paired seed offset 0 and only the valid visible-choice balanced/curious policies. Corrected cautious baseline was independently rerun; the candidate's earlier cautious run is excluded.

The release checks above are local. The protected GitHub PR check and merge are recorded in section L after they occur.

## L. Source control and production

Working branch: `codex/phase-3-early-traveler-economy-20261203`, based on `fb628c10ad8c5f2cdec7bde40bdca6d57e5ea6cc`. Only measurement tests and Phase 3 documentation/artifacts are in scope. This report records the baseline and local findings; protected PR, required-check, and merge evidence is available from the corresponding GitHub branch and the final execution report. It does not assert a new canonical-main SHA.

No gameplay source change was accepted, so no production publisher or Pages deployment was invoked. The current public manifest remains the previously verified 907-Adventure build described in section B.

## M. Human playtest package

### Track A — normal Traveler journey

Start a fresh Traveler with ordinary choices; do not optimize for rewards. Record the Bank contents at start and the first 5, 10, and 20 qualifying completions. Note Adventure titles, material offers, Gear offered/earned/retained/used, money earned/spent, merchants, Knowledge learned/applied, missed opportunities, memorable decisions, and frustration. Avoid resetting or overwriting an existing save; use a new QA Traveler or an isolated device profile if an empty Bank is desired.

### Track B — targeted QA

| Adventure or system | Starting state and route | Healthy result to observe |
|---|---|---|
| All Aboard! (`last-stop`) | Fresh, 0 coins; compare boarding, porter help, and kiosk choices | The optional work/tip and posted kiosk prices are understandable; a purchase is not assumed. |
| Aww, Rats!! (`aww-rats`) | Fresh; compare ask-advance and no-advance routes, then farm-supply choices | The four-coin advance is distinct from borrowed job tools; borrowed tools do not become persistent Gear. |
| Market Day (`market-day`) | Fresh with 0, 2, 3, and 4 coins; compare prices, buy/refuse rope and marker, test owned/banked Rope | Price and ownership transfer are clear; duplicate or unaffordable choices stay unavailable. |
| The Doctor’s Road Cart (`the-doctors-road-cart`) | Fresh with 0 and 2 coins; inspect stock and leave/buy | Posted prices and limited-use item description are clear; no-purchase exit is complete. |
| The Siding Tool Board (`the-siding-tool-board`) | Fresh with enough for one tool; compare buy, sell carried tool, and leave | Sale applies only to carried eligible tools; transaction ends once. |
| The Last Ferry (`the-last-ferry`) | Fresh versus carried sound Travel Rope; exercise rope-assisted route and ordinary alternative | Rope changes the option/risk, not certainty; no-Gear route remains actionable. |
| Bank and pending reward | Full carried capacity; earn a valid Gear reward, choose carry/Bank/decline, reload QA save | Ownership is placed once, capacities remain correct, and Bank stays separate from character progress. |
| Progression threshold | Isolated Traveler at 9 and 19 completions; resolve one qualifying ending | Slots increase after the qualifying ending; brief exits and reward quantity do not grant extra progression. |
| Death/new Traveler | Banked and carried items, then QA death and new Traveler | Character-bound property resets while Bank contents persist; no real save is used. |

Human playtesting is needed to decide whether the current choices feel like worthwhile opportunities, whether a Traveler naturally notices them, and whether saving money or declining Gear feels intentional rather than frustrating.

## N. Executive scorecard

| Category | Rating | Evidence |
|---|---|---|
| Repository health | GREEN | Fresh branch from matching current main; release-tool, automation, RC12, and full validation gates are recorded below. |
| Production health | GREEN | Public/QA HTTP 200; 907 count; current manifest and downloaded JS/CSS/identity hashes match. |
| Fresh-Traveler actionability | AMBER | Simulated cohorts reach early milestones, but human agency/enjoyment is not measured. |
| Early Gear opportunities | AMBER | About 86–93% of completion-10 survivors saw an offer; offers still depend on selected routes. |
| Gear retention | AMBER | About 42–60% of completion-10 survivors retained any Gear in the three proxies. |
| Meaningful Gear use | AMBER | 0–0.02 explicit use events/Traveler by completion 10; passive utility is not measured. |
| Coin earnings | AMBER | Most survivors saw a positive-money choice; median gross inflow was 0–2 coins by completion 10. |
| Affordable purchases | AMBER | 0.01–0.04 material purchase options/Traveler were affordable at completion 10. |
| Voluntary spending | AMBER | Median material purchases and median coin outflow were zero through completion 50; policy choice is not human intent. |
| Merchant relevance | AMBER | Merchant exposure was roughly 4–7% by completion 10; stock affordability was lower. |
| Knowledge application | AMBER | No new applications were justified; prior evidence identifies sparse use, but this run did not independently enumerate all callbacks. |
| Reward naturalness | GREEN | No rewards or story routes were changed; current choice and ownership rules remain. |
| Economic scarcity | AMBER | Scarcity remains, but affordable purchase access is sparse and should be judged by human experience. |
| Balanced playstyle | AMBER | Visible-choice proxy measured; not representative of people. |
| Cautious playstyle | AMBER | Corrected visible-only proxy measured; not representative of people. |
| Curious playstyle | AMBER | Visible-choice proxy measured; not representative of people. |
| Long-run balance | AMBER | Balances rise by 100 among a small survivor subset; no evidence justifies broad rebalance. |
| Bank and retention | GREEN | Existing tests and full suite cover unchanged behavior; no capacity or Bank limit changes. |
| Semantic correctness | GREEN | No gameplay diff; semantic ledger remains 0 open and RC12 remains 0 open. |
| Narrative integrity | GREEN | No scenario text or choices changed. |
| Save safety | GREEN | No save/schema changes; all save tests run in the full suite. |
| Mobile presentation | UNMEASURED | No real-device/browser route test was performed in this documentation/measurement-only release. |
| Release integrity | GREEN | Existing protections remain active; publication was not required for docs/test-only changes. |
| Future scalability | UNMEASURED | Outside this narrow Phase 3 measurement. |

## O. Phase 4 recommendations (not implemented)

1. Collect a small set of ordinary fresh-Traveler journals to learn whether the simulated opportunity gaps match player perception.
2. If follow-up evidence warrants content work, prefer one clearly justified early use of existing high-utility Gear over more generic Gear grants.
3. Measure merchant encounter, visible stock, affordability, choice, and purchase separately before changing prices or selector weights.
4. Audit whether money reductions are purchases, fees, gifts, or losses before using “spending” as a balance metric.
5. Revisit the six scanned Knowledge candidates only when a concrete acquisition-to-application route can be traced; do not add facts or callbacks just to increase counts.
6. Keep progression thresholds, Gear/Bank capacities, selector behavior, and save architecture unchanged absent a separate design case.

## P. Direct answers

1. **Meaningful material opportunities:** visible Gear and earning options are common by ten in simulation; purchase opportunities are not.
2. **Actionability:** many Gear offers are actionable, but affordable purchase choices are rare.
3. **Gear by ten:** no accepted change; simulated ever-owned Gear ranges 42–60% among milestone survivors.
4. **Earlier Gear use:** not demonstrated; explicit use remains near zero in the early cohort.
5. **Coin earnings:** most see an earning option, but median inflow remains small.
6. **Worthwhile purchases:** existing stock is useful in principle; early encounter and affordability are sparse. Human value judgment is needed.
7. **Voluntary spending:** not improved by the rejected candidate; median material purchasing stayed unchanged.
8. **Scarcity:** preserved; whether it feels meaningful is a human question.
9. **Cautious viability:** simulation survives well, but policy proxy cannot prove a satisfying playstyle.
10. **Narrative/choice quality:** preserved; no Adventure was changed.
11. **Long-run outcomes:** no immediate inflation concern is established; 100-completion results are strongly survivor-conditioned.
12. **Largest bottleneck:** movement from opportunity to useful application/purchase, plus sparse early affordability.
13. **Human confirmation:** whether players notice and value options, whether saving is intentional, and whether early Gear feels useful.
14. **Foundational redesign:** not justified by this evidence.
15. **Future batches:** include specific downstream uses for existing Gear and clear, optional, story-grounded paid choices; avoid generic grants or forced shopping.

## Q. Status

**PHASE 3 COMPLETE — BASELINE RETAINED, CANDIDATE CHANGES NOT JUSTIFIED**

Production status: existing prior gameplay release remains live; no Phase 3 gameplay deployment.
Phase 1 safeguards: preserved.
Phase 2 repository infrastructure: preserved.
Phase 2 scheduler: unchanged.
Phase 4: not started.
