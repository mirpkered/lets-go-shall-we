# Dependency maintenance

This repository publishes a static browser game and has no direct production npm dependencies. Its development, test, and build dependencies still run with maintainer and CI privileges and are part of the release supply chain.

## Supported environment

- Use Node.js `>=22.12.0` and npm `>=11.0.0`. CI is configured on Node 24 and runs npm 11. The Phase 6 migration was tested locally on Node `v24.20.0` / npm `11.19.0`.
- Use the committed `package-lock.json` with `npm ci`; do not replace or regenerate it wholesale.
- `.npmrc` enables `engine-strict` and npm 11's `strict-allow-scripts`. The project-level `allowScripts` entries are pinned to the reviewed package versions. An unreviewed lifecycle script should fail a clean install.
- Keep package resolution on the public npm registry unless a separately reviewed project need establishes another source. Review every lockfile URL, integrity entry, Git dependency, new package, optional package, and lifecycle script.

## Reviewing and remediating findings

1. Record Node, npm, registry, lockfile version, and source SHA before changing dependencies.
2. Run `npm audit --json` and `npm audit --omit=dev --json` separately. Preserve exit status and JSON. A clean production-only report does not clear build or test risks; an unavailable audit endpoint is not a clean result.
3. Distinguish unique advisory identifiers from npm's affected-package counts. For each GHSA, verify affected and patched ranges in the upstream advisory and inspect `npm explain <package>` for every lockfile path. Evaluate whether an affected feature is enabled, network exposed, and capable of processing untrusted input; do not claim exploitability or production impact without evidence.
4. Prefer the smallest supported patch through the direct dependency or compatible transitive resolution. Use overrides only with documented compatibility proof and a removal plan. Do not use `npm audit fix --force` as a migration strategy.
5. Read upstream release and migration notes for major updates. Preserve strict TypeScript, existing test assertions and test discovery. Reconcile any changed test count before accepting an update.
6. Review installation scripts before permitting them. Use npm's version-pinned `allowScripts` entries for only the reviewed scripts; leave unreviewed scripts blocked. Re-run `npm install-scripts ls` and a clean `npm ci` after changes.

## Required validation and release

Run the repository's current required gates: clean `npm ci`; `npm run test:release-tools`; `npm run test:weekly-automation`; `npm run validate:rc12`; `npm test`; `npm run build`; and `git diff --check`. Review the full lockfile diff and confirm gameplay definitions, IDs, save behavior, registry, and release checks are unchanged. Generate and verify the exact-source release manifest in the existing validation workflow. Build-tool or production-asset changes ship only through the protected PR, successful exact-main validation artifact, and verified publisher in [Release Operations](RELEASE-OPERATIONS.md).

Record every residual advisory with its installed version, dependency path, applicability, patched version, mitigation, and next action. Do not hide it with an audit suppression.

## Review cadence

Review dependency health at least monthly and whenever the project health review reports an advisory, a supported runtime/action retirement, or a critical toolchain change. This is repository guidance only; it creates no scheduled task. Automatic dependency merges are not enabled.

Upstream references: [Vite supported versions](https://vite.dev/releases), [Vitest supported versions](https://vitest.dev/releases.html), [npm install-script policy](https://docs.npmjs.com/cli/v11/commands/npm-install-scripts/), [Node.js release schedule](https://github.com/nodejs/release#release-schedule), and [GitHub Actions Node.js 24 action migration](https://github.blog/changelog/).
