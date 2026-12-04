# Phase 6 — Dependency Health and Build Reliability

| Field | Value |
|---|---|
| Status | Candidate remediation implemented; integrated validation pending. |
| Baseline source | `551576b2af52b3105a912428920c0b541a498e2f` |
| Baseline lockfile SHA-256 | `97db8eb871e38b4a514544948c94f54cecf86ee8971654f28fb5808cc55ca400` |
| Audit environment | Windows 11 Home, Node `v24.20.0`, npm `11.19.0`, Git `2.56.0.windows.2`, registry `https://registry.npmjs.org/` |
**Audit date:** December 3, 2026

This report tracks the bounded dependency remediation. The application has no direct production dependencies; the reported findings are in development, test, and build tooling. The production-only audit completed successfully with zero reported findings. That result does not cover the build supply chain or the network-exposed local development server.

## Baseline and security findings

The clean canonical source was `551576b2af52b3105a912428920c0b541a498e2f`, based on current `origin/main`; `origin/gh-pages` was `f1a9ec15e9a5927a8cfff1abf74f3007639f67dc`. There were no open pull requests at preflight. Main requires a pull request and the strict GitHub Actions `validate` check; force pushes and branch deletion are disabled.

The exact-main validation run `47213545768` passed on that baseline, including a clean `npm ci`, 140 Vitest files / 2,694 passing tests, release tools, weekly automation, RC12, TypeScript, the production build, and exact-source manifest checks. Local Node 24 `npm ci --ignore-scripts --no-audit` plus `npm run build` also passed; this was an inspection install, not the normal lifecycle-script baseline. The already verified production source remained `14df1de120517beed081e2c4cc6d8dbe7545b74f`, with a clean published manifest for 907 Adventures.

At baseline, the declared development dependencies were `@types/node ^22.10.2`, `typescript ^5.7.2`, `vite ^6.0.5`, and `vitest ^2.1.8`. Locked versions were respectively `22.20.4`, `5.9.3`, `6.4.3`, and `2.1.9`; the v3 lockfile contained 151 package records. Vitest 2 brought two nested Vite `5.4.21` copies through `vite-node` and Vitest's mocker peer. The lock also contained `esbuild 0.25.12` and two copies of `0.21.5`, plus `source-map-js 1.2.1`.

`npm audit --json` completed against the public npm registry and reported **7 affected package entries**: 3 moderate, 2 high, 2 critical. These are package-level findings, not the unique advisory count. Their `via` records contained **15 distinct GHSA identifiers**: 3 critical, 2 high, 9 moderate, and 1 low. Affected names included `vitest`, `vite`, `tinypool`, `@vitest/mocker`, `esbuild`, `source-map-js`, and `vite-node`; the last is an affected dependency path and not an additional independent advisory. `npm audit --omit=dev --json` completed successfully with zero findings.

### Distinct baseline advisories

| Advisory | Package / baseline affected range | Severity | Exposure assessment |
|---|---|---:|---|
| [GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) | Vite `<=6.4.1`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Development server / dependency tooling; not shipped as a browser runtime dependency. |
| [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm) | Vite `<=6.4.3`; baseline Vite `5.4.21`, `6.4.3` | High | Development-server editor path handling; Vite is started with `--host 0.0.0.0`, so keep patched even though no production exposure was established. |
| [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) | `tinypool <=2.1.0`; baseline `1.1.1` via Vitest `2.1.9` | Critical | Test-worker dependency, development only. |
| [GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp) | Vitest `<3.2.6`; baseline `2.1.9` | Critical | Test tooling; the project does not install `@vitest/ui` or invoke the UI, limiting the vulnerable feature's present use. |
| [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) | `esbuild <=0.24.2`; baseline `0.21.5` copies (the `0.25.12` copy is outside this range) | Moderate | Build/dev dependency, not a production runtime package. |
| [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) | `source-map-js >=1.0.0 <1.2.2`; baseline `1.2.1` | High | Build-time parser dependency; no evidence that this package is included in shipped runtime assets. |
| [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv) | Vite `<=6.4.3`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Development tool/editor integration. |
| [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | `@vitest/mocker >=2.1.0 <4.1.11`; baseline `2.1.9` | Moderate | Test tooling, development only. |
| [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr) | `tinypool <2.1.2`; baseline `1.1.1` via Vitest | Critical | Test-worker dependency, development only. |
| [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw) | Vite `<=6.4.3`; baseline Vite `5.4.21`, `6.4.3` | Low | Conditional development-server exposure; no custom middleware mode is configured. |
| [GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) | Vite `<=6.4.2`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Windows development-server file-deny behavior; conditional on sensitive file/path conditions. |
| [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8) | `@vitest/mocker >=2.1.0-beta.7 <4.1.12`; baseline `2.1.9` | Moderate | Test tooling, development only. |
| [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw) | Vite `<=6.4.3`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Development editor integration; affected condition includes WSL/editor/path behavior. |
| [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22) | Vite `<=6.4.3`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Conditional development-server file access. |
| [GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) | Vite `<=6.4.2`; baseline Vite `5.4.21`, `6.4.3` | Moderate | Windows development-server editor/UNC path behavior. |

This matrix preserves each GHSA once. npm's audit output separately aggregated multiple advisories through a package key and counted affected package entries. No vulnerable direct production dependency or production runtime exposure was established. Vite's local development server is network-bound by the existing `--host 0.0.0.0` script; that makes conditional dev-server issues relevant to local development and warrants patching.

**Final resolution crosswalk:** all eight Vite advisory paths now resolve to Vite `6.4.6`; the two `tinypool` findings disappeared when Vitest 2's `tinypool` dependency was removed; the Vitest UI advisory and both `@vitest/mocker` advisories now resolve through Vitest / mocker `4.1.12`; vulnerable `esbuild 0.21.5` copies were removed while retained `esbuild 0.25.12` is outside the advisory's affected range; and `source-map-js` resolved to `1.3.0`. The final npm audit returned zero package entries and zero unique advisories.

### Candidate update plan — recorded before package edits

| Candidate | Baseline → proposed | Reason and compatibility assessment | Expected validation / rollback |
|---|---|---|---|
| Vite | `6.4.3` → `^6.4.6` (latest inspected patch in the existing Vite 6 line) | Vite advisories in the audit affect through `6.4.3`; Vite 6.4.6 remains compatible with Node 22/24 and the existing Pages base path. Keep Vite 6; do not jump to 7/8. | Full suite, `tsc`, build-identity/manifest verification, production browser checks; revert this dependency/workflow commit through a normal protected PR if build output or behavior regresses. |
| Vitest | `2.1.9` → `^4.1.12` | Coordinated major migration chosen over Vitest 5 because 4.1.12 fixes the mocker issues and removes `tinypool`/`vite-node` without the additional Vitest 5 migration surface; official v4 supports Vite 6 and Node 20+. Review actual used APIs and preserve all test files/assertions. | Compare discovery and count, focused compatibility checks, then complete suite; revert only through a protected PR. |
| `source-map-js` | `1.2.1` → at least patched `1.2.2` by compatible PostCSS/Vite resolution | Transitive PostCSS dependency; prefer parent updates/resolution and no override unless the candidate lock still needs a supported compatible remediation. | `npm explain`, audit and lock review; no arbitrary direct dependency or unsupported override. |
| npm install scripts | Review `esbuild` and platform-optional `fsevents` lifecycle purpose; plan a version-pinned allowlist for only scripts demonstrably needed | npm 11 supports project `allowScripts` and strict enforcement. `esbuild` installs/locates its platform binary; `fsevents` is an optional macOS watcher native module. Test the actual Linux CI and Windows clean install. | `npm ci`, `npm install-scripts ls`, build; leave other install scripts blocked and fail closed on unreviewed scripts. |
| GitHub Actions | checkout v4 → v7.0.1; setup-node v4 → v7.2.0; upload-artifact v4 → v7.0.2; setup-chrome v1 → v2.2.0 | The final upstream releases inspected use Node 24. Checkout v7's unsafe-fork protection only affects `pull_request_target` / `workflow_run`, which this repository does not use. setup-node v7 preserves configured inputs/outputs; no registry authentication behavior is used. upload-artifact v7 retains archived multi-file upload by default and the existing `name`, path, missing-file, and retention inputs. All are pinned to verified release commit SHAs. | Genuine protected PR validation and exact-main publisher path verify action compatibility; no trigger, permission, artifact, or protection relaxation. |
| TypeScript / `@types/node` | Retain locked `5.9.3` / `22.20.4` unless migration evidence requires change | No baseline advisory or Vitest/Vite compatibility requirement identified. Do not upgrade solely for freshness. | Existing strict TypeScript build remains mandatory. |

The plan intentionally avoids updating every outdated package. If candidate audits show residual advisories, inspect exact paths and use the smallest supported follow-up update before accepting an override or deferral.

## Implementation and verification

### Accepted updates

The candidate keeps Vite on its supported 6.x security-patched line at `6.4.6` and upgrades Vitest from 2.1.9 to the supported 4.1.12 line. The coordinated Vitest migration removes the vulnerable `tinypool` and `vite-node` paths and resolves the two `@vitest/mocker` findings. A compatible PostCSS dependency resolution brings `source-map-js` to `1.3.0`; no override was needed. The direct dependency ranges are now `vite: ^6.4.6` and `vitest: ^4.1.12`. TypeScript remains `5.9.3` and Node types remain `22.20.4`: neither had an identified advisory or compatibility need for a broader upgrade.

The locked graph contains 95 non-root package records, down from 150. It removes 61 old records, adds 6, and changes 15 resolved versions. The removed packages include Vitest 2's nested Vite 5 copies, `tinypool`, and `vite-node`; the lock adds no Git dependency or non-npm registry URL. The final full audit has completed with zero reported findings, including the production-only audit. The `npm outdated` result is informational: the direct tools are at the newest selected patch within their declared support lines; the newest registry releases include major versions not selected here. `@types/node` has a newer patch inside its range, but no Phase 6 issue justifies adding unrelated type churn.

Node/npm engines now explicitly require Node `>=22.12.0` and npm `>=11.0.0`. CI uses Node 24. `.npmrc` enables strict engine and lifecycle-script policy. The reviewed, exact-version script allowlist permits `esbuild@0.25.12` (required binary selection/validation) and optional macOS `fsevents@2.3.3` (its native watcher binding); no other package script is approved. `npm install-scripts ls` reports no pending install scripts on this Windows host. The esbuild fallback can fetch its exact-version binary only if the lockfile's platform optional package is unavailable; strict version pinning means a future esbuild version requires a fresh review. fsevents is optional and is not installed on this Windows host.

GitHub Actions are pinned to verified release commit SHAs: checkout v7.0.1 (`3d3c42e5...`), setup-node v7.2.0 (`8fccf151...`), upload-artifact v7.0.2 (`cf430e03...`), and setup-chrome v2.2.0 (`48ad9237...`). Their `action.yml` metadata was retrieved from the exact official release refs and declares `node24`. setup-node's `registry-url`/`NODE_AUTH_TOKEN` path is not configured; npm uses the public registry. upload-artifact remains in its default archive mode and keeps the existing directory artifact name, error behavior, and retention days. The workflow's event triggers, permissions, artifact identity and retention, concurrency, branch protection, and publisher verification steps are unchanged. The required PR run and exact-main publication run remain the integration proof for those action upgrades.

Focused Vitest 4 coverage passed for Phase 4/5 route and continuity tests (4 files, 34 tests). The release-tool suite passed (9 tests), weekly automation suite passed (9 tests), RC12 validation passed (144 assignments / 124 Adventures / 0 open), and the candidate build passed with the same 136 transformed modules. Baseline JavaScript was 4,227,132 bytes; candidate is 4,227,124 bytes. CSS remains 34,264 bytes. On this two-core Windows host, while a separate CPU-intensive authoring process was active, the default full-suite attempt exceeded the unchanged 5-second per-test timeout in expensive exhaustive graph/selector tests. A serial full-suite attempt also exceeded it. The isolated `The Man in the Ditch` file passed all 23 assertions with a 30-second diagnostic timeout; this was not counted as the normal full-suite gate. No assertions or tests were removed or weakened. The genuine pull-request CI run using the canonical command remains the required full-suite acceptance gate.

The final committed-source validation and publication evidence will be appended after the protected PR gate. Since Vite/Vitest and the build toolchain change the production build process, a fresh exact-main production artifact and verified deployment are required if the PR merges.

## Residual risks and recovery

The audited tree has no known advisories reported by npm, but this does not prove the absence of unknown vulnerabilities. The baseline Vite local-server advisories were conditionally applicable to the existing `vite --host 0.0.0.0` development server; no production runtime exposure was established. CI action compatibility and publisher compatibility remain unverified until the real protected PR and exact-main workflows run. The Windows computer-use helper stopped the interactive browser attempt because it could not establish the current URL with sufficient confidence. Therefore actual UI gameplay, mobile viewport interaction, and save/reload browser smoke are incomplete; this must not be represented as verified. Live publisher Chromium checks remain a separate release gate and do not replace this manual gameplay coverage.

Rollback must use a normal protected PR to restore the prior dependency manifest, lockfile, npm policy, and action versions. Do not force-push or republish the old artifact without rechecking its source identity and security implications. Baseline source was `551576b2af52b3105a912428920c0b541a498e2f`; baseline lockfile SHA-256 is recorded above. Previous verified production source was `14df1de120517beed081e2c4cc6d8dbe7545b74f`, on Pages commit `f1a9ec15e9a5927a8cfff1abf74f3007639f67dc`.

### Phase 7 handoff

Phase 6 changes no persistence code or save format. The previously identified save-recovery concern remains a Phase 7 investigation: malformed or unsupported data may take an empty-save fallback without preserving a recoverable copy or clearly reporting that state. Relevant implementation and tests should be located from current `src/storage.ts`, migration code, and the existing storage/migration test files during Phase 7 preflight; do not infer actual player data loss from the historical risk note. Phase 6 adds no persistence dependency or migration.
