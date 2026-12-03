# Phase 2 weekly automation setup record — December 3, 2026

## Outcome

**Readiness: BLOCKED — no supported unattended execution path is verified for this repository.** Repository-side operating guidance is prepared, but no scheduler was changed, no production content was created, and no scheduled rehearsal was claimed. The first ordinary content cycle remains Sunday, December 6, 2026 at 03:00 America/Chicago; it is not ready to author until the scheduler, repository, execution environment, authentication, and atomic exclusion claim are verified together.

## Repository and release evidence

- Canonical repository: `mirpkered/lets-go-shall-we`; origin `https://github.com/mirpkered/lets-go-shall-we.git`.
- Baseline fetched from `origin/main`: `f7af9fc316352bfecaa9e24cca5a6d9abcc7b9ff`.
- Baseline fetched from `origin/gh-pages`: `3a95131347c0b09284d5a568305d8fccb6b721dd`.
- The original local checkout was clean on `codex/phase-1b-release-record-20261202` at `14bdc3bc1e93ec0646db24ea7b6f0da3452004bf`; it was one commit ahead and one commit behind the now-merged main. It was left untouched. Phase 2 work was isolated in a new worktree from fetched `origin/main`.
- Origin and canonical GitHub identity match. Git fetch and `gh` access succeeded. `gh auth status` identified the existing keyring-backed `mirpkered` login. This proves authentication in the current interactive environment only; it does not prove that a scheduled process inherits it.
- No open pull requests or issues were returned at preflight.
- `main` protection is active: PR required, strict/up-to-date `validate` check from GitHub Actions, applies to administrators, and disallows force-push and branch deletion. Approval count is zero. Existing protection was not changed.
- The latest `LGSW Validation` main push was run `46957620134`, successful for `f7af9fc316352bfecaa9e24cca5a6d9abcc7b9ff`.
- The current `gh-pages` release manifest identifies production source `f7af9fc316352bfecaa9e24cca5a6d9abcc7b9ff`, tree `e50727506de1b979179098e48922e7498f8871d6`, 907 Adventures, validation run `46957620134`, JS `assets/index-p07dT8_l.js` (4,226,308 bytes; SHA-256 `f7987845f85c6a0c289045bb8a08befd09c772a835634b6cf6e80a873b814e78`), and CSS `assets/index-D5NriGc1.css` (34,264 bytes; SHA-256 `1fc5610886467b3f4f888ee4dc6068acd163a7f2dd0c12ffc3fa59d535bd6a7d`).
- Production and `?qa=1` returned HTTP 200. These HEAD requests do not prove a scheduled browser rendering check.
- This Phase 2 setup did not rerun the December 2 audit or content census. The manifest and successful current validation are the baseline evidence; RC12 and ledger checks were rerun against this branch as recorded below.

## Scheduler and execution capability findings

| Mechanism | Evidence and capability | Disposition |
| --- | --- | --- |
| Existing Weekly Scenario Batch task | The user-provided task ID is `6ac63bdf207881919922f72d44ccef98`; its supplied operating model is planning-only and it was reported as enabled for Sunday 03:00 Central. The current Codex app automation view did not expose editable task configuration or run history. The ID was not found in the local Codex automation store. Current supported tools therefore could not independently verify its attached environment or safely update it in place. | Preserve it; do not replace or duplicate it. Its schedule/run state remains unverified in this execution. |
| Codex app cron | Supported automation control exposes `executionEnvironment: local` and standalone local project jobs. The project list contains the ChatGPT project mirror at `...g-p-6abb1497c77c8191adfd44a60f9d3e4f`, marked `isGitRepository: false`; it does not contain the canonical Git checkout. Local task guidance requires the machine powered on and the desktop app running. | Not currently bound to the canonical repository. Could be reconsidered only after registering the canonical repo and accepting the machine-availability limitation. It does not prove cloud execution while asleep. |
| Codex Cloud | The only listed environment is the generic `Default environment`, runnable but with an empty repository list. No saved environment for this repository or scheduled invocation association was available. Prior manual cloud capability evidence is not evidence of a recurring scheduler binding. | No runnable scheduled cloud environment verified. A supported environment setup flow requires user approval and was not invoked because the user is unavailable. |
| ChatGPT web scheduled task / connected GitHub tools | Official guidance says web tasks can use connected tools but cannot work directly in a local computer folder/worktree. Available GitHub read/write tools do not provide the required local `npm` validation or a complete verified-publisher invocation path for this task. | Insufficient for the required end-to-end chain. |
| GitHub Actions orchestration | Existing workflows validate PRs and main pushes; the verified publisher remains a separately invoked workflow. The current design does not launch an authorized Codex content-writing agent. | Do not introduce an agent/API runner or alternate publisher as a workaround. |
| API execution | Would create separately billed API usage and new authentication/runner infrastructure. | Not authorized. |

Official product guidance reviewed: [Codex app scheduled tasks](https://developers.openai.com/codex/app/automations) states local project schedules need the machine powered on and ChatGPT desktop running, while web tasks cannot directly access a local folder; [Codex Cloud](https://help.openai.com/en/articles/20001545-using-codex-cloud) describes isolated cloud task environments and the need to include the repository and provide its GitHub access, but no scheduled cloud association was present here; [ChatGPT scheduled tasks](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt) describes available task surfaces and their context limits. These are product capabilities, not proof of the account-specific schedule configuration.

## Release and project state

The phase-1 release architecture is intact and ready for ordinary protected PR validation and exact-main publication. Current evidence confirms the eligible `validate` check and verified artifact path worked for the current release. No current PR or issue conflict was found. Repository counts are read dynamically; 907 is the current released baseline, not a fixed acceptance criterion.

The Phase 1B record describes an earlier point-in-time publication blocker. The later successful main validation and live release manifest above supersede that blocker for the current deployed revision; the historic record was not rewritten.

## Implemented in this change

- Added [Weekly Automation Operations](WEEKLY-AUTOMATION-OPERATIONS.md), the authoritative reusable run contract, state model, duplicate/recovery policy, release gates, reporting requirements, and exact proposed recurring prompt.
- Kept scheduler state unchanged. No competing writer or one-off rehearsal task was created.
- No Adventure, game code, save schema, selector, economy, Gear capacity, workflow, credential, or player save was changed.
- The initial documentation-only PR #20 did not add lock code because it could not be bound to the actual scheduler. The follow-up implementation status is recorded below; neither implementation code nor passing fixture tests proves live scheduler integration.

## Validation of this documentation-only change

- Installed from the lockfile in the isolated worktree with Node `v22.23.5` and npm `10.9.9`, matching the release workflow's Node 22 line. `npm ci` added 56 packages; its audit summary reported 7 existing advisories (3 moderate, 2 high, 2 critical). No package or lockfile was changed and no automatic dependency fix was applied.
- `npm run test:release-tools`: passed, 9/9.
- `npm run validate:rc12`: passed; 144 assignments across 124 Adventures, zero open assignments or Adventures.
- `node scripts/validate-deep-dive-ledger.mjs`: passed; historical 861 records unchanged, separate 46-story coverage retained, combined ledger arithmetic 422/412/10/0.
- Full `npm test -- --reporter=dot`: passed, 139 test files and 2,687 tests.
- `npm run build`: TypeScript and Vite production build passed. The build reports the existing advisory that the minified application bundle exceeds 500 kB; this documentation-only change does not alter it.
- Documentation-only local Markdown links and trailing whitespace were checked; `git diff --cached --check` passed.

No test in this run establishes scheduled invocation, environment association, atomic exclusion, recovery after actual scheduler interruption, protected merge from the scheduled identity, or unattended publication.

## Required action to unblock scheduler verification

In the supported ChatGPT/Codex Scheduled interface, inspect the existing **Weekly Scenario Batch** task and choose an execution target that can reach the canonical Git repository. The currently listed local project is only the non-Git ChatGPT mirror; the Codex Cloud environment has no attached repository. If selecting local project execution, first register the canonical checkout as a Git project and explicitly keep the machine awake with the desktop app running. If cloud execution is offered, attach `mirpkered/lets-go-shall-we`, install from its lockfile in the Node 22 environment, verify an unattended GitHub credential and workflow access, and run the controlled production-neutral rehearsal before changing the weekly task. Retain the planning-only recurrence until the replacement has completed that rehearsal. Do not create a second active content writer.

Before production writing is enabled, prove that the actual scheduled execution can acquire, advance, recover, and release the repository claim; verify it has canonical repository write access; and demonstrate a durable run record across an interrupted invocation. A branch, task prompt, or passing fixture test alone is not proof of live scheduler integration.

## Not performed

- No scheduler edit, pause, disable, replacement, or recurrence change.
- No scheduled invocation or unattended rehearsal.
- No scenario authoring or weekly backfill.
- At the initial Phase 2 contract commit, no automation code, lock, or GitHub Actions changes had been made. A later follow-up branch adds a repository-side lock and CI test hook; it does not change the scheduler.
- No Phase 3 work.
- No gameplay deployment; changes in this setup are documentation-only.

## Readiness verdict

The canonical weekly operating contract is now available, and Phase 1 release safeguards remain verified. However, a supported scheduler bound to an executable canonical-repository environment, its unattended authentication, durable atomic claim, and a real scheduled rehearsal are not verified. The December 6 production content run must remain planning-only until those gates are completed through supported controls.

## Follow-up implementation — December 3, 2026

On a separate worktree from the then-current `origin/main` (`62178b2fbf377261a2669900e33c0d2c3d19e783`), branch `codex/phase-2-weekly-lock-20261203` adds `scripts/weekly-automation-state.mjs`. It stores one durable cycle record on `codex/weekly-automation-state`, outside `main`, and uses normal Git fast-forward ref updates as an atomic claim/transition mechanism. It captures the fresh main SHA, cycle, run ID, environment, timestamps, stage, recovery evidence, PR/release metadata and result. It rejects noncanonical origins, duplicate active claims, unfinished prior cycles, invalid transitions, false completion before live verification, and stale recovery without explicit evidence. It never force-pushes.

Focused coverage is in `scripts/weekly-automation-state.nodecheck.mjs` and is wired as `npm run test:weekly-automation` in the required `LGSW Validation` workflow. Tests use disposable local bare Git repositories, including two competing pushes, and exercise cycle identity/timezone conversion, recovery, state ownership, no-op behavior, origin validation, lifecycle order, and completion gating. The final focused run passed 9/9 tests on Node 22/npm 10. In the same follow-up, `npm run test:release-tools` passed 9/9; RC12 passed with 144 assignments across 124 Adventures and no open assignments; `node scripts/validate-deep-dive-ledger.mjs` passed with 422 findings, 412 repaired, 10 healthy and zero open; the full Vitest suite passed 139 files / 2,687 tests; and TypeScript plus the production build passed with the existing large-bundle warning. The final lock-only origin/push-url guard was then covered by the final 9/9 focused run; the required GitHub PR validation remains the exact-final-revision release gate. This proves the fixture's Git ref compare-and-set behavior only. It does not verify GitHub-hosted concurrent writes, scheduled authentication, scheduled environment association, recovery after a real scheduler interruption, protected merge from the scheduled identity, or unattended publication.

At the time of this follow-up, the implementation was on an unmerged feature branch. No scheduler configuration was changed or rehearsed. No scenario or gameplay code was added. The December 6 content cycle remains **HOLD** until the existing task can be inspected and safely bound to an execution-capable canonical repository environment, then an actual scheduled production-neutral rehearsal passes.
