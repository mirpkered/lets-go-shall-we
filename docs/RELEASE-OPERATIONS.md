# Release operations

This document describes the guarded source-to-Pages process. Scenario content and gameplay policy remain governed by the current Roadmap and design rules.

The December 2, 2026 Phase 1B event and publication evidence, including the current blocked stage, is recorded in [the Phase 1B release record](PHASE-1B-RELEASE-RECORD-2026-12-02.md).

## Required validation

`.github/workflows/validate.yml` runs for pull requests targeting `main` and every push to `main`; it has no path filters. The stable required status-check context is **`validate`**, from the `LGSW Validation` workflow. It installs the lockfile with Node 24 and npm 11, tests the release-manifest tools, validates the RC12 ledger, runs the full Vitest suite, runs TypeScript and the production Vite build, then creates and verifies a manifest for the exact checked-out commit. A successful push to `main` retains the production build artifact for 14 days. Pull-request and failing runs do not create a publishable production artifact.

The CI run summary records the source SHA, run ID, channel, outcome, test summary, and registry count. The count is read from the compiled registry; it is not a fixed release target. Registry tests validate unique stable IDs and scenario-specific invariants without requiring the library to remain at one size.

## Main branch protection

`main` requires pull requests and the strict `validate` status check from GitHub Actions. The rule applies to administrators, disallows force-pushes and branch deletion, and requires the branch to be current with `main`. Its required approval count is zero, so the PR and automated-check gate is mandatory without adding a separate human-approval bottleneck.

Before merging, confirm that the PR itself shows a completed successful `validate` check for its exact current head SHA. A successful manual `workflow_dispatch` run on the same SHA is useful validation evidence, but it is not a substitute when the PR does not report the required check. If the PR check is missing, resolve the event/workflow association and keep the branch-protection rule in place.

## Publish a validated source revision

1. Merge a pull request to `main` only after the required `validate` check passes for its exact head SHA.
2. Wait for the `LGSW Validation` push run on the resulting `main` SHA to succeed. Record its run ID from Actions.
3. Start **LGSW Publish Verified Release** on `main`, supplying that successful run ID.
4. The publisher downloads only that run’s artifact. It independently verifies the run name, event, branch, result, source SHA, current clean local `main`, fresh `origin/main`, production channel, source tree, registry count, and the complete emitted-asset inventory in the build identity and release manifest. Every entry script, dynamically loaded JavaScript chunk, Worker, scenario-content group, stylesheet, imported asset, HTML file, and build-identity file is checked for size/hash and expected membership.
5. It creates an isolated temporary worktree at current `origin/gh-pages`, stages the verified artifact, removes only obsolete hashed entry JS/CSS and obsolete generated scenario groups older than the current and immediately previous content generation, then rechecks both remote branches immediately before a normal push. The prior scenario generation is retained so a still-open previous shell can finish a Journey when possible. Unrecognized files and other JS/assets are not removed. It never force-pushes.
6. The existing GitHub Pages build-and-deployment process must succeed for the publication commit. Chromium then checks production and `?qa=1`, verifies manifest and asset bytes, confirms the application rendered, confirms QA mode and source identity, and checks the QA picker count.

The origin guard accepts exactly `https://github.com/mirpkered/lets-go-shall-we` and the same URL with a `.git` suffix. GitHub Actions checkout uses the suffix-free canonical URL; local clones commonly use `.git`. Both forms identify the same repository. Other protocols, hosts, paths, credentials, queries, and fragments are rejected.

The publisher is idempotent: an identical manifest is accepted only when its Pages run and live verification are already successful. A failed verification is not reported as a successful release. Diagnose Actions and live state before retrying.

## Failure behavior

- A failed release-tool test, RC12 check, Vitest test, TypeScript compile, build, or manifest check fails the required job; the production artifact is not uploaded.
- A failed main validation has no publishable artifact.
- An invalid, incomplete, stale, dirty, or mismatched artifact stops before publishing.
- A changed `origin/main` or `origin/gh-pages` during preparation stops before push; reconcile the new state and validate again.
- A Pages deployment or live browser/hash mismatch keeps publication unsuccessful. Preserve the failing run and inspect the deployed identity before any retry.
- Concurrent production publications are serialized and are not cancelled.

## Recovery and rollback

Pages releases are ordinary commits on `gh-pages`; prior generated assets remain in branch history. To restore a known-good release, record and verify its source SHA and Pages commit, create a new branch from the current `gh-pages`, restore the prior `index.html`, `release-manifest.json`, `lgsw-build-identity.json`, and referenced hashed JS/CSS files into that branch, remove only current hashed app bundles no longer referenced, then push a new ordinary commit through the established release/review path. Do not reset or rewrite `gh-pages` history. Re-run Pages and live checks after restoration.

A code rollback does not prove save compatibility: the restored client may encounter saves written by the newer release. Check the save-version/migration behavior and explicitly report that risk before calling a rollback verified. This procedure documents a reversible route; it does not claim that a production rollback has been rehearsed against live users.

## Limits

The release manifest proves the source/tree identity and exact generated core assets. The production check is automated Chromium smoke coverage, not human playtesting, real iPhone/Safari validation, or a security certification. The optional completion-counter service remains a separate deployment and is not changed by this process. GitHub scheduled-task configuration is outside this workflow.
