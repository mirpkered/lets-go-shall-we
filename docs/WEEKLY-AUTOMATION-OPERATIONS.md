# Weekly scenario automation operations

This document is the operating contract for one scheduled Let’s Go, Shall We? scenario cycle. The current state of scheduler and environment readiness is recorded separately in [Phase 2 setup record](PHASE-2-WEEKLY-AUTOMATION-2026-12-03.md). A scheduled writer may author content only when that record and the live platform both show that its execution environment, repository, authentication, and exclusion lock are ready. A prompt or a passing unit test is not evidence that the scheduler can execute the workflow.

## Schedule and cycle identity

- Intended recurrence: Sunday at 03:00 in `America/Chicago`.
- The intended Sunday date determines the cycle ID, for example `weekly-2026-12-06`; a delayed start or retry keeps that ID.
- Do not convert the recurrence to a fixed UTC hour. Preserve the named timezone so daylight-saving changes do not move the local start time.
- The first ordinary production content cycle after the Phase 2 setup is December 6, 2026. Do not backfill November or use setup work to create a scenario batch.
- Use one branch and one canonical PR per cycle. The normal branch form is `codex/weekly-YYYY-MM-DD`.

## Authority and scope

At the start of every run, fetch current `origin/main` and inspect current production identity. Read the current `docs/ROADMAP.md` Automatic Scenario Creation section, `docs/WEEKLY-SCENARIO-BATCH-PROMPT.md`, the relevant current authoring/system documents, and this contract. The current repository and its canonical documents override any copied prompt, older planning note, baseline count, or prior execution record.

The weekly task may author and validate an additive scenario batch, open its protected PR, merge only after the genuine required check succeeds, and publish only through the existing verified release workflow. It must not alter scheduler configuration, its own permissions, branch protection, save schema, selector, Gear capacity, economy policy, or unrelated automation. It must not use paid API execution, force-push, rewrite history, discard unrelated work, or fill a numeric quota with weak content.

A planning-only run reports the current main commit and the deployed `source.commit` from the [live release manifest](https://mirpkered.github.io/lets-go-shall-we/release-manifest.json) separately. If they differ, check the intervening changes before judging readiness; label unverified evidence as such. Use the [roadmap](ROADMAP.md#automatic-scenario-creation) and [diversity guide](SCENARIO-DIVERSITY.md) for planning. A planning-only run does not claim a cycle, advance its durable state, or publish.

## Readiness and health gate

Before authoring, establish all of the following from current evidence:

1. Canonical repository and expected `origin` are available; current main can be fetched and its ancestry is safe.
2. The working tree or isolated worktree is safe, and any earlier weekly cycle has been reconciled.
3. The scheduled writer is bound to the canonical repository in an execution environment with shell, filesystem, Node/npm, network, and the approved GitHub credential.
4. The execution is mutually exclusive with every other weekly writer. A recurring schedule by itself is not a lock.
5. Required GitHub Actions validation, protected PR merge, exact-main artifact retrieval, verified publisher invocation, and live checks are available without an unapproved prompt.
6. There is no unresolved release blocker, unsafe source divergence, open conflicting weekly PR, or current manual-QA defect needing disposition.
7. Registry, semantic ledger, RC12, and relevant current integrity checks pass. Counts are read live; historical counts are not frozen acceptance criteria.

Classify the gate as **GREEN**, **AMBER**, or **HOLD**. GREEN permits ordinary work. AMBER permits only work demonstrably unaffected by the concern, with the limitation recorded. HOLD prohibits authoring or publication when source safety, semantic truth, required checks, authentication, or lock ownership is uncertain. Missing proof of a critical capability is not GREEN.

## Batch quality and semantic review

Use current library diagnostics and recent-batch evidence before selecting concepts. Compare intended player role, goal, decisions, NPC motivations, complication, emotional rhythm, consequences, continuity, and payoff against the complete active library and recent releases. Similarity warnings require review, not automatic rejection. The usual 20–25 scenario target and flexible continuity guidance in the current Roadmap are quality guidance, not quotas.

Apply current authoring rules and the current weekly prompt. Review meaningful contrasting routes into shared scenes and endings. Verify what the player knew, chose, did, gained, paid, learned, carried, and left unresolved. Tests must distinguish contrasting incoming routes when prose or effects depend on them. Fresh Travelers need a viable route wherever the story is not intentionally gated by exact existing continuity. Do not treat decorative flags as a continuity opportunity or a task payout as automatic story payoff.

Record actual persistent acquisition, existing Gear/Knowledge application, meaningful History/Lore, Contacts/Favors, merchant access, and local narrative outcomes separately. Do not add new persistent systems as part of an ordinary batch.

## Cycle states and durable evidence

Use these stage labels in the durable cycle record and report:

`NOT_STARTED` → `PREFLIGHT` → `HEALTH_GATE_PASSED` → `PLANNING` → `AUTHORING` → `STAGED` → `LOCAL_VALIDATION_PASSED` → `PR_OPEN` → `PR_VALIDATION_PENDING` → `PR_VALIDATION_PASSED` → `MERGED` → `MAIN_VALIDATION_PENDING` → `ARTIFACT_VERIFIED` → `PUBLICATION_PENDING` → `PAGES_DEPLOYED` → `LIVE_VERIFIED` → `COMPLETE`.

Terminal alternatives are `BLOCKED` and `NO_CHANGE_REQUIRED`. Never advance a state marker ahead of its evidence. For merged and deployed states, GitHub and the published manifest are authoritative. A later invocation must inspect the existing branch, PR, workflow runs, artifact, publisher, Pages deployment, and live manifest before taking another action.

The durable record must include the cycle ID, intended date, start time, execution identifier/environment, starting main and production identity, last confirmed state, branch, proposed/accepted stable IDs, PR/revision, eligible PR check, merged SHA, exact main-push validation run, artifact identity, publisher run, Pages SHA/deployment, live verification, result, and blockers. Keep transient run records outside `main` until a batch is accepted; the final batch release record may summarize the completed cycle in its PR and checked-in batch documentation. Never create repeated `main` commits just to advance a run marker.

## Duplicate and concurrent execution control

Before authoring, search current main history, weekly batch documentation, remote weekly branches, open PRs, and durable records for the cycle ID. Resolve the cycle as not started, in progress, staged, validated, merged, deployed, verified, or complete. A complete cycle is a safe no-op. A partial cycle is resumed from its existing valid branch or PR; do not replace its content because a later week arrived.

The writer must obtain a durable atomic exclusion claim before planning or authoring. It must record cycle, execution owner, acquisition time, and expiry/recovery policy. A second invocation must fail closed. A stale claim may be recovered only after reconciling the corresponding branch, PR, runs, artifact, and deployment. Never clear a claim whose owner or current work cannot be established. If the supported scheduler or repository API cannot provide a tested atomic claim, stop before authoring. Workflow-level concurrency only serializes that workflow and does not lock an independent agent.

The repository-side claim implementation is `scripts/weekly-automation-state.mjs`; its focused tests run with `npm run test:weekly-automation`. The command reads the canonical HTTPS origin, fetches current `main` and the cycle-state ref, and writes one append-only state record to `codex/weekly-automation-state` using ordinary fast-forward pushes. The Git server's atomic ref update is the compare-and-set: if two invocations prepare from the same state, only one push can succeed. A failed push is a lock race or Git failure; refetch and inspect, and do not force-push or retry the stale candidate. State transitions do not create commits on `main`.

From a fresh checkout of the canonical repository, use:

```text
node scripts/weekly-automation-state.mjs cycle-id --date YYYY-MM-DD
node scripts/weekly-automation-state.mjs inspect
node scripts/weekly-automation-state.mjs claim --scheduled-date YYYY-MM-DD --execution-id EXECUTION_ID --environment ENVIRONMENT
node scripts/weekly-automation-state.mjs verify-claim --claim-id CLAIM_ID
node scripts/weekly-automation-state.mjs advance --claim-id CLAIM_ID --stage STAGE --record-file run-record.json
node scripts/weekly-automation-state.mjs release --claim-id CLAIM_ID --outcome BLOCKED|NO_CHANGE_REQUIRED|COMPLETE --record-file run-record.json
```

Use the same intended Sunday date on delayed or resumed runs. `claim` captures the freshly fetched main SHA and returns a generated claim ID; retain it only in the run's protected execution context and durable state record. Keep run-record JSON outside the repository and never place credentials in it. For an active claim, recovery requires `claim --scheduled-date YYYY-MM-DD --execution-id NEW_ID --environment ENVIRONMENT --recovery-claim-id PRIOR_ID --previous-run-inactive true --recovery-evidence "specific verified termination and reconciliation evidence"`. `advance` allows one lifecycle step at a time. `COMPLETE` is accepted only after `LIVE_VERIFIED`; `NO_CHANGE_REQUIRED` is accepted only before planning. `BLOCKED` releases the owner lock but leaves the cycle unfinished, so another cycle remains blocked until this cycle resumes or is reconciled. A `COMPLETE` or `NO_CHANGE_REQUIRED` cycle returns a safe no-op on duplicate invocation.

The active claim has no automatic time-based expiry. This is deliberate: an agent that is slow or suspended must not lose ownership to a concurrent writer. Recover an active claim only after independently confirming the recorded execution has terminated and reconciling its branch, PR, checks, artifact, publisher, Pages deployment, and live manifest. Supply the prior claim ID, `--previous-run-inactive true`, and specific `--recovery-evidence` to `claim`; the code rotates the claim ID and records that evidence. Never treat elapsed time alone as proof that a lock is stale. The implementation and local bare-Git concurrency fixture are not proof that the scheduled identity has Git write access or can safely retain its claim; verify those capabilities during the controlled scheduled rehearsal before authoring.

For a write-enabled run, pass `--record-file` on `advance --stage HEALTH_GATE_PASSED` with a JSON object such as `{"startingProductionIdentity":{"sourceSha":"FULL_SHA_FROM_VERIFIED_LIVE_MANIFEST"}}`. Take `sourceSha` from the live manifest's verified `source.commit`, not from `origin/main`. The command requires a nonblank string and preserves it on later advances unless replaced; it does not independently verify the source revision. Missing or unusable evidence returns `MISSING_HEALTH_EVIDENCE`.

## Validation and protected publication

Run focused route/state regressions during authoring and the full current required suite once at the release gate, including the current equivalent of full Vitest, TypeScript, production build, registry/ID/graph/actionability checks, reward and inventory checks, persistence and selector regressions, QA launch, semantic ledger, RC12, and `git diff --check`. Do not weaken tests. Record exact commands, exit results, and totals.

Open one PR for the cycle with its baseline SHA, count delta, stable IDs, continuity breakdown, semantic route coverage, local validation, and limitations. Confirm a genuine successful required `validate` check on the exact current PR head and base. Merge normally; never use `workflow_dispatch` as a substitute for the eligible PR check.

After merge, require a successful `LGSW Validation` run triggered by a push to `main` for the exact resulting source SHA. Retrieve and verify that run’s production artifact with the existing release tools. Invoke `LGSW Publish Verified Release` with that exact run ID. Do not use an earlier artifact, arbitrary local build, or alternate Pages push. Verify the matching Pages deployment and live production and QA manifest, source identity, assets, Adventure count, and representative new scenario fingerprints. Report automated Chromium evidence as automated browser verification, not human playtesting or physical iPhone testing.

## Recovery and bounded retries

| Last evidence | Safe recovery | Block new content? |
| --- | --- | --- |
| Planning or authoring interrupted | Resume only the same cycle branch/record after source and lock reconciliation. | Yes, until ownership is clear. |
| Local validation failed | Preserve the branch; repair the reported issue and rerun affected checks, then full gate. | Yes, for PR/publication. |
| PR exists, check missing or failed | Inspect exact head/base and workflow event; preserve PR and wait/retry only through supported validation behavior. Never bypass. | Yes. |
| PR validated, not merged | Confirm the validated revision and current base; merge normally if still eligible. | Yes, until the cycle resolves. |
| Merged, main check pending | Wait for the exact push run; do not author a replacement batch. | Yes. |
| Main validation failed or artifact unavailable/expired | Preserve merged source, diagnose; obtain a new protected source revision only if a real correction is required. Do not substitute an old artifact. | Yes. |
| Publisher failed before Pages push | Confirm no publication occurred; retry the same eligible artifact only after the cause is corrected and idempotency is checked. | Yes. |
| Pages advanced but publisher result is uncertain | Compare Pages commit, deployment run, and manifest before retry. | Yes. |
| Deployment succeeded, live verification failed | Preserve evidence and retry bounded reads; do not generate new content. Escalate persistent mismatch. | Yes. |
| Cycle is fully live-verified | Record completion and release the claim; later invocation is a safe no-op. | No further batch for that cycle. |

Use bounded backoff for external delays. A retry may resume an observed stage; it must not regenerate concepts, reopen a completed PR, republish stale artifacts, or convert an outage into a false success. Keep the schedule enabled after failures. Human intervention is required only for a genuine authorization gap, unresolved design/safety decision, unrecoverable source conflict, or persistent external outage.

## Reporting

Every run ends with one outcome: `COMPLETE — DEPLOYED AND LIVE VERIFIED`, `COMPLETE — VERIFIED NO-OP`, one of the applicable `PARTIAL` outcomes, or one of `HOLD — PROJECT HEALTH BLOCKER`, `HOLD — EXTERNAL SERVICE BLOCKER`, `HOLD — AUTHORIZATION OR ENVIRONMENT BLOCKER`.

Report cycle/date, actual times, environment, health gate, source and production identities, counts, accepted/rejected concepts, continuity categories, route-contrast coverage, tests, PR/check/merge, exact-main validation/artifact, publisher/Pages, live production/QA verification, and next action. Never report planned or inferred work as completed. If any capability is not actually available, identify it and stop the affected stage.

## Exact recurring prompt

The scheduled task should use the following concise prompt and defer current rules to this repository contract and live canonical documents:

```text
Run the Let’s Go, Shall We? weekly scenario cycle for the intended Sunday in America/Chicago. Derive and keep the cycle ID from that scheduled date (weekly-YYYY-MM-DD), even on delayed or resumed runs.

Fetch current canonical main and read docs/WEEKLY-AUTOMATION-OPERATIONS.md, its linked current authoring/release rules, and the current Phase 2 readiness record. First reconcile this cycle’s branch, PR, checks, artifacts, publication, and durable record; resume valid unfinished work, or return a verified no-op if complete. Then acquire the documented atomic exclusion claim and pass the project-health gate before authoring.

If the active scheduler is not bound to the canonical repository with shell, filesystem, lockfile install, GitHub authentication, protected PR/check/merge, exact-main artifact retrieval, verified-publisher access, and live verification, stop with the exact environment/authorization blocker. Do not treat a manual invocation, a planning report, or code that has not run on schedule as scheduler verification.

Perform library-first planning under current canonical rules. Author only a quality-justified additive batch. Review contrasting routes and shared endings; add focused semantic regressions; run current full local validation; open one protected cycle PR; require its genuine eligible validate check; merge normally; verify the exact resulting main-push artifact; invoke the existing verified publisher with that exact run ID; verify Pages and live production/QA. Persist evidence at every durable stage and report exact links and results. Release the claim only when safe.

Never modify your own schedule or permissions, create another recurring writer, bypass branch protection, force-push, rewrite history, use separately billed API execution, add scenarios to meet a quota, change gameplay systems outside the authorized batch, overwrite unrelated work, or claim a validation/publication/live check that did not complete. Keep the recurrence enabled on failure and return the precise recovery stage.
```
