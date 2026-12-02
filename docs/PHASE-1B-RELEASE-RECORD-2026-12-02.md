# Phase 1B release record — December 2, 2026

This is a point-in-time record of the required-check reconciliation and verified-release attempt. It distinguishes completed evidence from the current publication blocker. The weekly scheduler was not accessed or changed.

## Required PR check and protected merge

PR #17 (`codex/fix-detached-ci-release-manifest-20261202`) initially had a successful `workflow_dispatch` run (`46934697688`) but no eligible `pull_request` validation run. GitHub's required check was the GitHub Actions `validate` context, and the protected branch still required a successful PR check. GitHub documents that a successful `workflow_dispatch` job does not satisfy a required PR check; eligible workflow-job events include `pull_request` and `push` ([required-check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)).

The PR was created through the authenticated local GitHub CLI as repository owner `mirpkered`; the CLI used the user's keyring-backed GitHub OAuth login. No `GH_TOKEN` or `GITHUB_TOKEN` environment override was present, the PR was not from a fork, and there was no pending first-time-contributor approval. The base workflow already declared `pull_request` for `main`, was active, and had no path filter or skip marker blocking the run. The delayed eligible runs `46937424722` and `46937825799` then completed successfully for head `b4e017ccd9227d3fcdebccf6bfe56f288f08aca2`; GitHub's PR rollup recognized `validate` as successful. This makes credential-based event suppression and workflow misconfiguration unsupported explanations for PR #17.

During this interval, GitHub Status reported an unresolved critical incident affecting Webhooks and Actions, with Actions at major outage and Pull Requests degraded; the incident update said some Actions runs might be delayed or fail to start ([GitHub Status incident](https://www.githubstatus.com/incidents/121bhnw0ptrb)). This is the best-supported explanation for the delayed check event, though the service incident does not prove which internal event-delivery operation delayed each individual run.

PR #17 merged through the normal protected workflow with no bypass. Merge/main SHA: `e4d6e2caf32a713bfd1d519c01f8b9473a3c9003`. Branch protection remained enabled, required `validate` from GitHub Actions, enforced for administrators, strict/up-to-date, and disallowed force-pushes and branch deletion.

## Main validation and artifact

Main push run [`46939336447`](https://github.com/mirpkered/lets-go-shall-we/actions/runs/46939336447) completed successfully for `e4d6e2caf32a713bfd1d519c01f8b9473a3c9003`. Its full test, TypeScript, production build, manifest, and upload steps succeeded. Artifact `lgsw-release-dist` (artifact ID `15638211196`) was downloaded independently and passed `npm run release:verify` for that exact source SHA, production channel, and 907 registered Adventures.

Verified artifact identity:

- Source tree: `5d81ecd7034add1f6d0485c875352d269c17ccad`
- JavaScript: `assets/index-ypLbI8TS.js`, 4,226,308 bytes, SHA-256 `03ba364db594c85a66c7180cfe6a23d6aea509ffeb1aa31c5530fe80e39e3a64`
- CSS: `assets/index-D5NriGc1.css`, 34,264 bytes, SHA-256 `1fc5610886467b3f4f888ee4dc6068acd163a7f2dd0c12ffc3fa59d535bd6a7d`
- Build identity: SHA-256 `c21f8758da2c298a4f7885770860046f000bcb6e5479d130959da29511760393`

This artifact became stale for publication after the publisher-origin correction was merged to `main`; it must not be substituted for a later exact-main artifact.

## Publisher-origin correction

The first verified publication attempt, run [`46940711755`](https://github.com/mirpkered/lets-go-shall-we/actions/runs/46940711755), stopped before creating or pushing a Pages worktree. Actions checkout had configured the canonical origin as `https://github.com/mirpkered/lets-go-shall-we` (no `.git` suffix), while the publisher required the local-clone form ending in `.git`. The Actions log recorded both the checkout URL and the rejection, `Unexpected origin; refusing publication.`

PR #18 added a strict canonical-URL parser that accepts only those two equivalent HTTPS forms and rejects other protocols, hosts, paths, embedded credentials, queries, and fragments. It added regression tests and documents the URL normalization. The focused release-tool check passed 9/9. Its genuine `pull_request` validation run [`46941588609`](https://github.com/mirpkered/lets-go-shall-we/actions/runs/46941588609) passed the full required job, including full Vitest, TypeScript, production build, RC12, and registry manifest validation (907 Adventures). PR #18 merged normally; main became `fd331ec5b0c32f700c5d81cbb628441e7ffc723d`.

## Status at 2026-12-02 18:39 UTC

The exact current-main SHA `fd331ec5b0c32f700c5d81cbb628441e7ffc723d` had no `LGSW Validation` push run, check run, or artifact when checked. The GitHub Status incident remained unresolved and Actions remained reported at major outage. The prior artifact for `e4d6e2c` is not eligible because its source SHA is no longer current. A workflow-dispatch run is not an acceptable replacement: the publication script requires a completed successful `push` validation for the exact `main` SHA.

The publisher did not push to `gh-pages`; the branch remained at `cf4adda30793447d02a1bc7336f71c8ac521edab`. Consequently, this execution did not reach the explicit Pages-build API fallback, did not create a matching Pages deployment, and did not verify a new production or QA build in Chromium. No new live-build identity or live Adventure count is claimed.

**Remaining gate:** after GitHub Actions recovers, obtain a successful `LGSW Validation` run triggered by a push to `main` for the exact latest main SHA, independently verify that run's artifact, then invoke the verified publisher once with that run ID. If the exact-main push event was dropped and no run appears, a new protected PR change is needed to produce a fresh main SHA and push validation. Do not use administrator bypass, a manually fabricated check, or a successful `workflow_dispatch` artifact as a substitute.
