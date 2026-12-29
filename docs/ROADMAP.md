# Roadmap

This is an actionable project roadmap, not a transcript of every proposed idea. Status is based on the checked-in source and tests; see [Current Systems](CURRENT_SYSTEMS.md) for implementation detail. No dates or delivery promises are implied.

## December 29, 2026 status

**Live: 914 Adventures.** The manually reviewed pilot batch ([#45](https://github.com/mirpkered/lets-go-shall-we/pull/45)) added four year-round Adventures: The Proof Before the Rain, What the Blue Stain Missed, The Slat Under the Landing, and The Song After the Cut. The [production publish](https://github.com/mirpkered/lets-go-shall-we/actions/runs/52541996084) was verified against the live release manifest. All four launched in isolated browser QA, and the save checks passed. Physical iPhone play was not tested for this batch.

**Sunday task: planning only.** The scheduled task reviews readiness and can produce a local implementation handoff. It does not author, test, merge, or publish scenarios. The four pilots were a separate manual release, not output from the Sunday task. The schedule and its scope are unchanged.

## December 21, 2026 status

**Live.** The Last Public Berth ([#37](https://github.com/mirpkered/lets-go-shall-we/pull/37)), The Orchard’s Empty Row ([#39](https://github.com/mirpkered/lets-go-shall-we/pull/39)), and The Slowest Cart Wins ([#40](https://github.com/mirpkered/lets-go-shall-we/pull/40)) brought the verified library to 910 Adventures. A stalled download now offers retry ([#41](https://github.com/mirpkered/lets-go-shall-we/pull/41)); leaving Save & Recovery returns to the prior game view when no save was replaced ([#42](https://github.com/mirpkered/lets-go-shall-we/pull/42)); backup preview follows the most recent selection ([#43](https://github.com/mirpkered/lets-go-shall-we/pull/43)).

**Next verification.** Check the recovery flows during regular mobile play with a disposable traveler. Weekly health reporting requires production evidence ([#35](https://github.com/mirpkered/lets-go-shall-we/pull/35), [#36](https://github.com/mirpkered/lets-go-shall-we/pull/36)); local recovery-test instructions are in [#38](https://github.com/mirpkered/lets-go-shall-we/pull/38).

## Production and playtest workflow

Development may happen on isolated Codex or review branches. In-progress or uncertain work can remain unmerged. Once work is validated and approved, the normal path is to merge it to `main`, push, deploy to the standard public site, and verify the live normal-play build. The user primarily discovers and playtests through ordinary public gameplay. Use `?qa=1` for targeted debugging and controlled reproduction—scenario selection, state inspection, reset tools, and regression checks—not as a parking area for finished approved work. A task that should not merge or deploy publicly must say so explicitly.

When local-only commits contain functional application changes, do not discard them merely to normalize a branch. Reconcile their intent against the current authoritative branch first. Preserve obsolete divergent refs with a backup branch before any cleanup that moves or replaces their branch pointer.

## Automatic Scenario Creation

**Canonical operational ruleset for automatic / scheduled scenario batches.** At execution time, every recurring scenario-generation task must read this section and the current versions of its linked canonical references—including `DESIGN_RULES.md`, `AUTHORING_CHECKLIST.md`, `CURRENT_SYSTEMS.md`, and continuity/system docs relevant to the proposed content—before choosing a genre, planning, or authoring. The checked-in docs at run time are authoritative; a scheduled prompt or prior batch’s copied rules never freezes an older snapshot. The [Weekly Scenario Batch Prompt](WEEKLY-SCENARIO-BATCH-PROMPT.md) is an operational wrapper that requires this live read and gap analysis; it does not replace or weaken the canonical rules.

The scheduled batch exists to expand the library gradually, fill demonstrated gaps, maintain variety, reinforce persistent continuity, preserve quality, and make the world feel broader over time. It is not a scenario factory. Use this sequence:

**AUDIT LIBRARY → IDENTIFY GAPS → PLAN BATCH → AUTHOR → AUDIT AGAIN → VALIDATE → RELEASE ONLY IF SAFE.**

### Batch size and reward / non-reward mix

The current weekly target is **20–25 new scenarios**, not a quota. Quality takes priority; do not add filler to reach the target.

The old “70/30” shorthand is **not a rigid 70% / 30% requirement**. The flexible batch-level operating range is approximately **70–80% reward / continuity-opportunity scenarios and 20–30% non-reward scenarios**. For example, 14/6 is acceptable in a 20-scenario batch; 18/7 or 19/6 is acceptable in a 25-scenario batch. Do not contort a story to hit an exact percentage. The purpose is regular continuity opportunity without making every Adventure a reward-delivery mechanism. This current flexible range supersedes older “70% minimum” wording in dated batch notes and audit snapshots.

A qualifying continuity opportunity must be meaningful and fictionally justified. It may involve existing or new Gear acquisition/use, coins, reusable Knowledge, Lore, Contacts, Favors, History, a meaningful persistent consequence, appropriate Relics or Supplies, merchant access, repair, upgrade, sale, or another currently supported persistent system. Decorative acknowledgment alone does not qualify. An opportunity is not a guaranteed reward: route, player choice, capacity, affordability, and state may affect whether it is realized.

### Audit the library before choosing a genre

Use current registry/source and available QA or simulation diagnostics; do not choose a genre first and retrofit a justification. Review under- and over-representation across:

- scenario type, genre/subtype, setting, occupation/work, seasonal eligibility, and length/decision depth;
- risk, combat/noncombat, mystery/practical problem-solving, quiet/high-tension, grounded/supernatural, and ending structures;
- rescue, escort, investigation, negotiation/social, wilderness/travel, industrial/mechanical, agricultural/animal, and civic/town work;
- reward and economic opportunities, existing Gear acquisition and meaningful use, Knowledge acquisition and downstream use, Lore, Contacts/Favors, merchant access, and persistent consequences.

Use the findings to address a real gap. Similar subject matter is not by itself duplication: compare the player’s role, central problem, decisions, complication, tool use, stakes, consequences, and payoff. Reject scenario-factory repetition where only names or scenery change; keep a strong concept when it creates a distinct player experience.

### Continuity choices

Choose continuity lanes according to the **current library’s demonstrated needs**. Do not automatically create new Gear, enforce equal Gear/Knowledge/Lore thirds, or make continuity primary in every batch. A new scenario may instead create a strong use or acquisition route for existing Gear, useful Knowledge application, meaningful Lore context, merchant opportunity, or another persistent outcome.

- **Gear:** first audit the catalog and acquisition/use census. Prefer strong-fit acquisition routes or later callbacks for existing items where appropriate. Add a new item only when the catalog does not serve the role well and the item has distinct capability, credible provenance, and broader plausible utility. Ownership, capacity, duplicate suppression, and reward placement must use canonical systems.
- **Knowledge:** persist a specific, reusable lesson only when it can matter elsewhere. Before creating it, identify a plausible existing or planned callback; Knowledge should inform a decision, interpretation, warning, or understanding, not merely record that an event occurred.
- **Lore:** preserve its distinct role in history, place, people, culture, institution, or mystery. It need not act as a mechanical key, but it should enrich world context rather than become collectible trivia.
- **Merchants and economy:** merchant scenarios are valid balancing tools when access, acquisition, buyback, repair, exchange, or spending is a demonstrated gap. Give named merchants understandable roles and learnable stock; avoid interchangeable shops or random-loot behavior. Preserve canonical prices, purchase, duplicate, and inventory rules.
- **Other continuity:** use Contacts, Favors, History, consequence, Relics, Supplies, upgrades, or repairs only where the fiction and implemented persistence support them. Do not invent parallel state systems or use shallow flags to inflate continuity counts.

### Story, consequence, and originality

For engaged routes, task completion is not automatically story completion. Meaningful engagement should normally lead to another decision, complication, discovery, tradeoff, consequence, uncertainty, or opportunity before substantive completion. A consciously chosen refusal, walk-away, or other clean opt-out may remain brief. Short can be good; do not pad, but avoid an engaged two-screen “problem → solution → complete” when the premise promises an Adventure. Apply **Engagement Creates Another Question**, **Task Completion Is Not Story Completion**, **Scene Value**, and **Resolution Needs Payoff**.

Apply **Consequence Must Carry Weight** and **Consequence Is Not Punishment**. Choices may alter possessions, money, injury, relationships, information, threats, opportunities, History, Contacts, or Favors when supported. Consequences must be legible, causally connected, proportionate, and foreshadowed or inherent in an informed risk. Do not manufacture punishment, hidden timers, arbitrary death, or silent Gear loss.

### Canonical references and rules

All project authoring rules remain active. In particular, follow [Canonical Design Rules](DESIGN_RULES.md), [Authoring Checklist](AUTHORING_CHECKLIST.md), [Scenario Diversity](SCENARIO-DIVERSITY.md), [Scenario Depth Audit](SCENARIO-DEPTH-AUDIT.md), [Scenario Risk Audit](SCENARIO-RISK-AUDIT.md), [Continuity Expansion Program](CONTINUITY_EXPANSION_PROGRAM.md), [Merchant Ecology](merchant-ecology.md), [Library Ending / Reward Audit](LIBRARY-ENDING-REWARD-AUDIT.md), [Reward Acquisition Gap Matrix](reward-acquisition-gap-matrix.md), [Adventure Library](ADVENTURE_LIBRARY.md), [Current Systems](CURRENT_SYSTEMS.md), [Items](ITEMS.md), and [World Continuity](WORLD-CONTINUITY.md). Read the references relevant to the planned content and current systems; do not rely on old conversations or dated audit snapshots as current rules.

Preserve, at minimum: Fair Consequence; Risk Is Not Certainty; Consequential Risk; Continuity Must Have Teeth; No Invisible Important Rewards; No Preferred-Answer Framing; Scene Value; Knowledge-Aware Narration; Known Problem Rule; NPC Name Variety; Spatial Clarity / Physical Setup; NPC Information, Player Decision; Employer-Supplied Tools; Mystery Motivation; Equipment Accessibility; Conditional / Non-Inevitable Incident; Distant Intervention; No-Win Situation; Grounded Supernatural; Tool Capability; Intentional Disposal; Rescue Diversity; Important Context ≠ Opaque Shorthand; Physical Evidence; State-Aware Ending; Resolution Needs Payoff; Quiet Payoff; Known Fate Acknowledgment; Content Substance; Workday Substance; Witness / Information Payoff; Procedural Ending; Performance Feedback; Quiet Does Not Mean Empty; Short ≠ Nonqualifying; Long ≠ Automatically Qualifying; No Scenario Factory; Library Uniqueness; Lethal Consequence; Long-Run Pressure; No Repetitive Structure; Wager / Game Substance; Obvious Action Audit; Task Completion Is Not Story Completion; Dispute Substance; Agreement Is Not Automatically Payoff; No Checklist Ending; Engagement Must Produce a Story; Engagement Creates Another Question; Causal Continuity; Choice Intent Must Be Preserved; Consequence Must Carry Weight; and Consequence Is Not Punishment. Newer canonical rules in the linked documents also apply.

### Pre-author checklist

- [ ] Read this section and relevant canonical references; inspect the current working tree and intended branch/HEAD.
- [ ] Audit the active library, recent batches, underrepresented and saturated areas, and relevant QA/simulation evidence before selecting a genre.
- [ ] Review acquisition and later-use routes for existing Gear; Knowledge utility; Lore quality; merchant/economic access; and relevant consequence systems.
- [ ] Plan a distinct batch and a flexible 70–80% / 20–30% continuity-opportunity mix without forcing rewards or a fixed lane balance.
- [ ] Ensure the premise, player role, decisions, complication, risk, consequence, and payoff are distinct from existing Adventures.
- [ ] Avoid trivial engaged resolutions; preserve concise, intentional opt-outs.
- [ ] Add new Gear or Knowledge only with a justified need and plausible future use; keep Lore meaningful and distinct.
- [ ] Complete every applicable check in the [Mandatory pre-publication integrity gate](AUTHORING_CHECKLIST.md#mandatory-pre-publication-integrity-gate); unresolved authoring-rule compliance blocks publication.

### Post-author checklist

- [ ] Re-audit for near-duplicates, repeated structures, weak engaged routes, unsupported certainty, unfair consequences, and reward inflation.
- [ ] Confirm meaningful continuity opportunities, correct state-aware reward and ownership behavior, and that the intended mix remains reasonable; do not add a reward only to satisfy a ratio.
- [ ] Validate registry IDs, destinations, reachability, seasonality, death routing, saves/migration, selector neutrality, rewards, continuity callbacks, responsive/mobile behavior, types, build, and tests required by the project.
- [ ] Re-run fresh-character actionability and route-by-route compensation/state checks after implementation; do not publish while any mandatory integrity check is unresolved.
- [ ] Do not release if validation fails; report scope, results, and any limitations accurately.

### Living rules

This ruleset is living documentation. When authoring standards change, update this section or point to the newer canonical rule, then reconcile obsolete wording in related operational docs. Weekly tasks must reread the current repository guidance; do not treat a prior batch prompt, audit snapshot, or conversation as more current than checked-in canonical documentation. This section governs automatic scenario planning and authoring, not authorization to deploy, alter selector weighting, change capacity, or make unrelated gameplay changes.

## Now — trust and validate the expanded library

- Keep the canonical Adventure registry as the only authoring source while maintaining its generated selector/save index, hash-verified content groups, complete release asset manifest, and searchable QA access; monitor cold first-play and active-resume measurements as the library grows. Follow [Performance and Accessibility](PERFORMANCE-AND-ACCESSIBILITY.md), and keep mobile/Safari and assistive-technology evidence separate from desktop emulation.
- Continue hands-on playtesting across all 907 Adventures currently in the registered library; fix confirmed continuity, state, fairness, save, payoff, and reward defects surgically.
- Use QA content-quality, diversity, and selector diagnostics as review aids; manually verify high-confidence findings instead of treating heuristic warnings as failures.
- Track hands-on coverage separately from authored/test coverage so “registered” is not mistaken for “playtested.”
- Validate long-lived and fresh travelers through the 10/20 completion Gear-capacity milestones, death, abandonment, retirement, Bank, reward resolution, and legacy save migration.
- Playtest event-driven Gear wear, repair, upgrades, replacement, and Bank/death continuity across more items before expanding durability mechanics.
- Confirm deployment/configuration of the optional global Adventure Counter before describing it as live; the client requires a verified Worker URL in the production build.
- Keep current-state documentation aligned with code after each systems or large-content pass.

## Next — focused foundations

- Complete the next requested architecture audit against the documented system boundaries; fix only demonstrated issues and preserve local-save compatibility.
- Improve the Journey Record / traveler-history presentation if playtesting shows the current status and accumulated continuity are hard to understand.
- Review persistent callback quality: History/Knowledge flags should be specific, reusable, and surfaced only when the current traveler learned them.
- Continue item/reward economy review using fictional provenance and distinct function; avoid reward quotas and redundant carryables.
- Keep testing mobile screens at 320×720 and 390×844; address confirmed no-scroll failures without shrinking text or touch targets.

## Later — accepted but not immediate

- **Precarious Start scenario lane — PLANNED / FUTURE, not implemented.** The earlier Deep Exploration pass, library depth/substance review, and resulting stabilization/release gate are complete. This lane remains separately deferred and is not automatically part of a weekly scenario batch; revisit it only through an explicit task with its own design and state-eligibility review. Its completion prerequisites do not close the general content queue governed by [Automatic Scenario Creation](#automatic-scenario-creation). A Precarious Start opens after ordinary safety has already been disrupted: the Traveler is already in an active problem, rather than merely being invited into someone else’s. This is a structural opening type, not a genre or a requirement to wake injured, amnesiac, or confused. Vary physical danger, social trouble, mystery/contradiction, resource trouble, environmental pressure, continuity-driven openings, time pressure, mechanical failure, travel problems, and supernatural ambiguity. “Wake up somewhere hurt and confused” is only one possible subset.
  - Candidate openings include realizing something is wrong mid-action; a missing resource at the worst moment; being trapped but fully conscious or already pursued; an on-screen injury or sudden illness; escalating environmental danger; a familiar place having changed; suspicious evidence on the Traveler; an accusation already underway; someone immediately depending on the Traveler; a prior choice already gone wrong; mechanical failure or social danger; impossible/altered surroundings; a dangerous object in hand; a prior promise becoming relevant; a clock already running; contradictory known facts; or realizing the Traveler made a mistake.
  - **Precarious Start Continuity Rule:** Never invent prior ownership, knowledge, obligations, injuries, relationships, promises, assets, or actions. Openings must be supported by this Traveler’s actual canonical persistent state and item identities. For example, missing rope requires that Traveler to own the relevant rope/cord; a missing horse requires the owned asset; a failing old injury requires that injury; a called-in favor requires the Contact/Favor; a reacting relic must be carried; used gear must currently be carried; and an already-open letter requires a legitimate letter/document state. If required state is absent, the scenario/variant is ineligible. Do not fake prior history or silently create temporary continuity.
  - Future eligibility may depend on Gear, Supplies, Relics, Owned Assets, injuries, Contacts, Favors, debts/obligations if implemented, carried letters/documents, known locations, prior History/Knowledge, and other persistent state. Use canonical IDs and respect relevant condition, upgrade, and damage state exactly. Do not add a parallel state or eligibility system where existing metadata/selector support can serve later.
  - The opening condition may itself be evidence (such as reduced condition, injury, missing item, contamination, suspicion, environmental danger, altered route, time pressure, unexplained object, or damaged Gear), but it must remain fair: give enough physical/contextual evidence to reason about what may have happened, allow initial assumptions to be wrong, and never punish the player for unknowable information.
  - Precarious Start can combine with Encounter, Adventure, or Deep Exploration and with crime, survival, comedy, mystery, supernatural, travel, social, rescue, historical, or seasonal content. Treat it as a structural opening type—not a genre silo; use current metadata cleanly if/when implementation is approved.
  - Approved future candidates (preserved, not scheduled for implementation): **The Missing Rope; The Wrong Wagon; The Bitter Supper; Smoke Before Dawn; The Broken Descent; The Empty Water Skin; The Locked Room From Inside; The River Took Something; The Rider Behind You; The Barricade That Wasn’t There; The Name in the Ledger; Blood on the Sleeve; The Key in Your Pocket; The Horse Is Gone; The Camp Has Been Moved; The Wrong Trail; The Last Ferry Is Already Loose; The Train Is Not Slowing; The Lantern Goes Out Below; The Package Starts Moving; The Road Ends Behind You; The Well Water Tastes Wrong; Everyone Goes Quiet; You’re the One They Sent For; The Crowd Thinks You Saw It; The Door Locks Behind You; The Bridge Moves Underfoot; The Boot Is Missing; The Appointment You Don’t Remember Making; The Injured Stranger Knows Your Name; The Road Sign Is Impossible; The Clock Has Already Started; The Debt Comes Due; The Favor Is Called In; The Old Injury Gives Way; The Relic Reacts First; Someone Has Used Your Gear; The Horse Refuses the Road; The Letter Is Already Open; The Wrong Person Thanks You; The Town Is Expecting You.**
- Replace the five subdued home-scene SVG variants with distinct, recognizable illustrations and prevent immediate repetition across new sessions.
- Consider a lightweight PWA or native wrapper while keeping gameplay and saves client-side; no backend migration is implied.
- Consider richer structured Contacts/Favors, injury/recovery, or persistent-threat models only if repeated authored needs justify the additional state and migration burden. These are not implemented systems today.
- Revisit counter deployment and abuse limitations if a verified anonymous aggregate becomes a product priority.

## Maybe — exploratory

- Additional selection dimensions beyond the implemented category/risk/season/historical/replay weights.
- Shared world-state callbacks or collectible/curiosity systems beyond current character History/Knowledge and device-local state.
- Additional content lanes such as maritime/river, traveling show, industrial/rail-yard, medical/recovery, folklore, monster hunt, heist/infiltration, mystery/disappearance, or hospitality/inn stories. These are candidate themes, not committed queues.
- Analytics beyond the minimal anonymous completion aggregate.

## Done — major foundations in the current codebase

- Static GitHub Pages hosting under `/lets-go-shall-we/`, with no gameplay backend, accounts, cloud saves, or multiplayer.
- Data-driven forward-only scenario engine; local autosave/resume; fictional story time; death, abandonment, and retirement behavior.
- Protected local SaveData loading/writes, two bounded verified recovery snapshots, raw unreadable-save preservation, and confirmed local export/import; see [Save Recovery](SAVE-RECOVERY.md) and the [Phase 7 implementation report](PHASE-7-SAVE-RECOVERY-2026-12-04.md).
- Five-slot persistent Bank for Gear/Relics; 1→2→3 Gear capacity milestones; typed Supplies, Relics, Assets, item condition, upgrades, repair, and safe ending-reward placement.
- Normal weighted scenario selection with seasonal eligibility, category recovery, risk pressure, historical-presence modifier, character replay penalty, and recent exact-scenario exclusion.
- Separate QA save with direct launch, state tools, selector simulation/diagnostics, seasonal override, diversity report, and content-quality audit.
- Scenario metadata and broad content foundations: commerce/property, community/domestic, work, animals, recreation, disputes, crime/noir-lite, comedy/absurdity, occult, survival/expedition, Halloween/October, Christmas/December, disaster/rescue, Western/outlaw, and treasure/exploration/lost places.
- Anonymous global counter implementation and deployment workflow; production activation remains unverified/configuration-dependent as documented in [Current Systems](CURRENT_SYSTEMS.md).

## Content pipeline status

The content families listed under **Done** are represented in the current registry; their presence does not mean every route has been hand-playtested. No additional named, one-off batch is queued by this roadmap. This does not suspend the recurring workflow in **Automatic Scenario Creation**: a weekly batch may be deliberately resumed with its current 20–25 quality-guided target, using the live docs and validation gates. The companion [Weekly Scenario Batch Prompt](WEEKLY-SCENARIO-BATCH-PROMPT.md) does not change scheduler state or run by itself. Older batch proposals and structural snapshots remain historical planning references unless explicitly moved into Now or Next. Seasonal locking and affinity are implemented, but future October/December stories are not presumed or scheduled.
