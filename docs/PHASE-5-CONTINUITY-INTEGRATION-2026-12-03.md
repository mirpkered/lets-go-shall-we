# Phase 5 — Existing Continuity Integration

Date: 2026-12-03; implementation baseline: `ef1aa5eaeb379ca45d7752f1f1301db6d76af247`
Branch: `codex/phase-5-continuity-integration-20261203`

## Executive result

Phase 5 adds two optional, route-meaningful uses of existing carried Gear: a Trail Compass can supply a second bearing away from rail interference in **The Night Mile past the Siding**, and Fencing Pliers can cut a loose wire loop from behind a fence in **The Broken Antler**. Both use existing item requirements and preserve ordinary alternatives. No Adventure, scene, persistent asset, save field, reward definition, or selection rule was added or removed.

The implementation also adds a full Nessa meal-Favor chain regression through acquisition, an unrelated Adventure, save/reload, recognition, voluntary redemption, consumption, and refusal. Nessa's gameplay is existing behavior; the new work verifies its chain more completely. The existing iron-compass Knowledge chain and Lotte's exact-outcome Contact follow-up were reviewed and their current tests retained. No new Knowledge, Contact, Favor, History, or Lore application was justified by the inspected candidates.

Route mechanics and persistence are testable; ordinary encounter frequency and player-perceived value are not established by the focused tests. Natural-selector exposure, population-level usage change, and human satisfaction remain unmeasured. The two new applications are therefore accepted with those limitations.

## Baseline and scope

The source baseline was fetched from canonical `main` at the SHA above; the origin is `https://github.com/mirpkered/lets-go-shall-we.git`. At preflight, the registry contained 907 Adventures (832 `ADVENTURE`, 59 `ENCOUNTER`, 16 `DEEP_EXPLORATION`), with 74 Gear definitions, 33 stable Knowledge facts, a reconciled 422-finding semantic ledger (0 open), and RC12 at 144 assignments / 124 Adventures / 0 open. Production and `gh-pages` matched the expected baseline identity. The source diff and focused chain tests confirm the two revised Adventure IDs and all existing scene IDs remain stable.

This was a targeted continuity implementation, not a new whole-library census or manual review. Evidence reused: Phase 3 simulation baseline, the December 2 Gear/Knowledge/registry/simulation artifacts, Phase 4 review and handoff, existing continuity registry, and source-level acquisition/application routes. Source was inspected for each candidate described below. The project's `sources/` mirror remained untouched and was not used as editable source.

The Phase 3 simulation observed that 86–93% of Travelers reaching completion ten saw an authored Gear offer but 42.2–60.0% retained persistent Gear; explicit Gear-use events were approximately 0–0.02 per Traveler. These are policy simulation results, not observed human play. They motivated targeted utility work, not reward or price increases.

## Candidate assessment

| Candidate | Disposition | Evidence and reason |
|---|---|---|
| Trail Compass → The Night Mile past the Siding | **ACCEPT WITH LIMITATIONS** | A legitimate Compass acquisition in The Long Way Home can now enable a second bearing from clear ground. It changes the available approach, not the route's uncertainty or result certainty. The signed lane, signalman, mileboard, ridge, and waiting alternatives remain. |
| Fencing Pliers → The Broken Antler | **ACCEPT WITH LIMITATIONS** | The existing pliers reward from The Last Post at Miller Fence can now cut a loose loop from behind the fence. This avoids approaching the injured elk and avoids the existing small-knife condition loss. Gate/handler alternatives remain. It does not restrain or treat the animal. |
| Existing iron-compass Knowledge → The Night Mile past the Siding | **EXISTING CONNECTION VERIFIED** | The already implemented fact is acquired through The Compass among Iron Pegs and changes recognition/choice in Night Mile. Existing complete-chain regression covers no-learning, persistence, intervening play, reload, application, and ordinary routes. This remains distinct from the new physical Compass option. |
| Nessa Contact and `nessa-simple-meal` Favor | **EXISTING CONNECTION VERIFIED; chain coverage strengthened** | The Last Clean Apron grants the specific Contact and one-use meal Favor only on the cloth-from-sack route. Supper at the Inn requires both, consumes only on redemption, and retains the Favor on refusal. New chain test exercises intervening play and reload. |
| Lotte Contact → Notes After the Ribbon | **EXISTING CONNECTION VERIFIED** | Existing tests and registry confirm the follow-up depends on the exact pie-contest Contact and History outcome; no recipe ownership is invented. |
| Ansel Reed Contact → another print story | **REJECT** | No evidence ties the unrelated courier named Ansel or another printer to Ansel Reed. A same-name callback would invent identity. |
| `sorting-table-feed-jam` → The Misfed Grain Gate | **REJECT** | The fact is specifically about a cool bearing and wrapped material at an isolated roller. The later gravity gate has a split stop and drifting stem, not that evidence; the application would misdiagnose it. Other reviewed mill/roller candidates had different causes and would turn a narrow fact into broad machinery expertise. |
| `water-hidden-behind-cladding` → The Lodge Wall under New Paint | **REJECT** | This repeats the hidden-decay inspection rhythm rather than changing a distinct decision, against the documented procedural-story saturation. |
| `fire-damage-hidden-structural-tie` → The Burning Loft | **REJECT** | The active fire already makes the danger visible and preserves outside rescue. The callback adds no supported decision and risks implying structural certainty. |
| `ramp-load-bearing-at-support-feet` → The Square That Lied | **REJECT** | The latter is about swollen boards and a misleading square, not failed ramp support feet. |
| Bell-tower, tie-rod/bracket facts → other building routes | **DEFER** | Inspected candidates either already present their visible safety issue or repeat the same inspection/closure choice; no distinct later decision was supported. |
| More rope, lantern, or block-and-tackle references | **DEFER** | Existing examples already have practical applications; extra mentions would not establish materially different decisions. Phase 4's handoff cautions against another water rescue or generic tool use. |

Candidate details and structured chain entries are in [the machine-readable ledger](audits/phase-5-continuity-2026-12-03/continuity-chains.json). “Rejected” means rejected for this Phase 5 application, not that the existing Adventure or asset is defective.

## Implemented Gear connections

| Connection | Before | After |
|---|---|---|
| Trail Compass → Night Mile | A Traveler with the Compass had no distinct personal-Compass option in the opening. The station compass, signalman, mileboard, and existing Knowledge route remained. | A carried usable Compass can be taken clear of the rails for an independent bearing, followed by the same meaningful route choices and uncertainty. |
| Fencing Pliers → Broken Antler | The Traveler could open the escape lane, wait for a handler, use a carried small knife with its existing condition cost, or take other existing routes. | A carried usable pair adds a behind-the-fence cutting approach that preserves the small knife and still leaves animal handling to the handler. |

### Trail Compass — `trailCompass`

- **Acquisition:** The Long Way Home, `rewardOffer.acceptTrailCompass`, after the Traveler helps Rowan reach care and chooses the doctor's returned-property Compass rather than the alternate gift or no gift.
- **Application:** The Night Mile past the Siding, `siding.useTravelerCompass`; it requires the existing item to be carried and usable.
- **Difference:** The Traveler moves clear of the rails and compares an independent bearing before deciding between the signed lane, clouded ridge cut, or waiting. This adds a player-selected method for evaluating local interference; it does not identify a safe ridge route or guarantee arrival.
- **Alternative:** Ask signalman Ivo, read the mileboard, follow the station reading and turn back when it reaches the service gate, or wait.
- **Condition/ownership:** The test confirms ordinary and damaged carried Compass can expose the option; broken or banked Compass cannot. No item is consumed or damaged.
- **Persistence/economy:** No new flag, Knowledge, reward, or money effect. Existing scene and destination IDs are preserved.

### Fencing Pliers — `fencingPliers`

- **Acquisition:** The Last Post at Miller Fence, `earned.tool`, after the Traveler completes the agreed boundary-post repair; this is the owner's released pair, offered instead of two coins. The existing ownership effect remains unchanged.
- **Application:** The Broken Antler, `elkWire.cutWireWithPliers`, from `elkWire`; it requires the item to be carried and usable.
- **Difference:** From behind the fence, the Traveler cuts the already-loose loop without approaching the elk's antler. Unlike the existing small-knife route, the Pliers route does not damage the knife.
- **Alternative:** Open the hillside gate and clear the lane, wait for a trained handler, or use the existing small-knife route if available. The new option is not a requirement for helping.
- **Limits:** The Pliers do not restrain or treat the elk. No reward, price, money, or Pliers condition change occurs. The ending remains the existing `elkFreed` result.
- **Condition/ownership:** Damaged carried Pliers remain usable under the current item condition contract; broken or banked Pliers do not meet the requirement.
- **Persistence:** No new flags or scenes. The existing `elkWire` choice set only gains the optional route.

The official registry now records both connections and their limits. No connection is guaranteed to appear in any particular sequence; the game selector is unchanged.

## Knowledge, Contacts, Favors, History, and Lore

No new Knowledge application was added. The six previously identified facts were checked against their exact acquisition wording and plausible later situations. The narrow facts would either repeat the inspection pattern, claim a diagnosis not supported by the later evidence, or add no distinct choice. The existing Compass Knowledge chain remains useful as the reference for learning, persistence, recognition, player-selected use, and a no-fact alternative; it is not counted as a new Phase 5 change.

No new Contact or Favor identity was introduced. Nessa's specific relationship and promise are documented more clearly in the canonical registry and now have end-to-end interleaved/reload tests. Lotte remains gated by her exact earlier outcome. Iven's Contact does not currently have a separate later callback; Ansel Reed has no justified unrelated print-shop use. No additional History or Lore callback was warranted. This preserves relationship identity and avoids universal recognition.

## Chain and route validation

`src/phase5ContinuityChains.test.ts` contains six focused tests:

1. Acquire Fencing Pliers through the existing completed-repair route, resolve and retain the reward, save/reload, complete an unrelated Bell Before the Flag Adventure, reload, inspect the elk wire, reload mid-Adventure, and use the Pliers route.
2. Confirm the Pliers option is absent without the item, remains available when damaged, and is unavailable when broken or banked; ordinary handler and gate alternatives remain.
3. Acquire the Trail Compass through its actual reward route, resolve and retain it, save/reload, complete an unrelated Adventure, reload, begin Night Mile, save/reload, compare the bearing, and continue through an uncertain ridge route. The route does not grant iron-compass Knowledge.
4. Confirm the Compass option is absent for a fresh Traveler, ordinary signalman route remains available, damaged Compass is accepted, and broken Compass is not.
5. Acquire Nessa's actual Contact and Favor, save/reload, complete an unrelated Adventure, reload, start Supper at the Inn, reload, verify truthful recognition, redeem voluntarily, and confirm the one-use Favor is consumed; a separate refusal path leaves it available.
6. Assert the two Adventure identities and all existing scene IDs remain unchanged.

Focused command passed: 4 files / 26 tests, including the two existing Knowledge and Contact/follow-up suites. Tests prove route behavior and persistence semantics, not that players will naturally encounter the pair or perceive its value.

No save schema or migration changed. The only scenario edits add optional choices to existing scenes; existing stable scene IDs and destinations remain. Existing saves continue resolving at those scenes, and old state does not need a new flag. No real player save was opened or altered.

## Exposure and economic guardrails

Both applications are optional and do not alter seasonal eligibility, scenario weights, anti-repeat rules, or replay suppression. Static content availability does not provide a normal-play encounter rate. No new natural-play simulation was run: two extra conditional choices in a 907-Adventure library are unlikely to support a reliable population-level change without much broader simulation and actual player evidence. Accordingly, selector exposure, opportunity timing, and realized use are **UNMEASURED**. QA-forced complete-chain tests establish the application route only.

The Compass route has no material economic effect. The Pliers route provides a no-knife-damage alternative compared with the existing knife action; this is a small condition-preservation effect, not a new currency or reward. Neither item is consumed. No prices, wages, rewards, inventory limits, Bank rules, progression, or success probabilities changed. No repeatable profit route was added.

## Authoring and continuity guidance

The [World Continuity Registry](WORLD-CONTINUITY-REGISTRY.md) now documents acquisition, requirements, actual difference, limits, and fallback for the two new Gear routes and clarifies the current Nessa, Iven, and Ansel relationship boundaries. [Continuity Expansion Program](CONTINUITY_EXPANSION_PROGRAM.md) points authors to this Phase 5 follow-through.

Future authors should verify the whole chain, not just add a conditional line: source experience, exact persistent identity, intervening-play persistence, later recognition, player-selected use, effect, and a truthful ordinary alternative. A carryable item reference must require carried and usable ownership when the engine contract calls for it; broken or banked equipment must not silently work. A Contact must be tied to the actual person and qualifying experience. A Favor is a specific offer, consumed only when legitimately requested. A Knowledge fact should inform a choice without solving it automatically. Avoid repeated sequences where the asset merely produces a “correct answer” followed by gratitude.

## Browser and human verification

The implementation changes only conditional choice entries and no layout code. This report does not claim that title-screen launch is gameplay coverage, that QA is human playtesting, or that mobile viewport/browser coverage is complete. The protected production validation/publisher process includes Chromium production and QA smoke checks, but it does not exercise these save-dependent acquisition chains. Actual player recognition, choice clarity, perceived usefulness, and use timing still require human play.

### Normal play

Use an ordinary Traveler and make normal choices. Notice if an existing item or past experience makes a decision meaningfully different, whether the option is clear, and whether the no-item route still feels complete. Optional note: *Adventure / what I already had or knew / what became possible / did it matter / anything confusing or unearned?* Do not optimize for rewards.

### Targeted QA chains

| Chain | Exact route | Healthy result / report if |
|---|---|---|
| Fencing Pliers | The Last Post at Miller Fence: complete the boundary-confirmed repair and choose the released tool instead of coins. Complete Bell Before the Flag as an intervening Adventure, reload, then The Broken Antler: inspect the loop and choose Pliers. Repeat without Pliers; optionally test damaged/broken and banked cases. | From behind the fence the loose loop comes free without approaching the elk. Handler/gate and knife alternatives remain. Report if ownership, condition, or knife damage is misrepresented. |
| Trail Compass | The Long Way Home: help Rowan and accept the returned Compass. Complete Bell Before the Flag, reload, then The Night Mile past the Siding: compare from clear ground; contrast signed lane, ridge, and wait. Repeat without the Compass and with existing iron-compass Knowledge. | Compass reveals a second bearing, not safe passage or a guaranteed arrival. Report if the option appears without carried usable Gear or claims Knowledge not learned. |
| Nessa meal Favor | The Last Clean Apron: ask for dry cloth, cut the clean sack, check the dishwasher, resolve reward, reload, complete Bell Before the Flag, reload. In Supper at the Inn, request the old courtesy; on a second run decline it. | Exact recognition; meal offered without work/debt; redemption consumes once; refusal preserves the Favor. Report if the offer appears without the exact Contact/Favor or repeats after consumption. |
| Existing iron-compass Knowledge | The Compass among Iron Pegs: acquire the fact only on the learning route; reload, play intervening Adventure, then Night Mile. Contrast early departure/no-fact route. | Recognition and the second-bearing choice appear only with the fact; it informs without forcing a choice. Existing suite covers this chain. |
| Existing Lotte Contact | The Pie with No Recipe: choose the qualifying award outcome; then Notes After the Ribbon. Compare another contest outcome. | Lotte follow-up is gated by the exact Contact and History; accounts remain attributed and do not establish historical recipe ownership. Existing outcome-dependent suite covers this. |

These are proposed player tests, not completed human tests.

## Phase 6 handoff

`npm ci` completed from the lockfile. The install reports seven current dependency advisories: 3 moderate, 2 high, 2 critical; it also notes three dependencies with install scripts not covered by npm's `allowScripts` policy. No dependency was changed in Phase 5. Phase 6 should review the exact package audit paths, direct/transitive status, available compatible updates, and install-script provenance before deciding whether remediation is safe. This is an advisory inventory, not a claim that an exploitable vulnerability is present in production.

## Validation and publication record

Preflight source and production identity, protected merge details, full validation, artifact verification, publisher run, Pages deployment, live production/QA fingerprints, final main SHA, and final worktree state will be recorded after those stages actually complete. No arbitrary local build is eligible for publication. Release must use `docs/RELEASE-OPERATIONS.md` and the exact successful push-triggered validation artifact.
