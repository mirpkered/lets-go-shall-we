# Phase 7 — Save Recovery and Data Protection

**Execution:** December 3–4, 2026
**Implementation base:** `ee767430c2258b4a177cd1193322350b65a2fbed`
**Repository:** `mirpkered/lets-go-shall-we`
**Scope:** local browser persistence, recovery, and player-owned backup files. No actual player save or personal browser profile was accessed.

## A. Executive summary

The suspected failure was real in the baseline code. `loadSave` treated any falsy raw value as a missing save, and its broad catch returned a cloned `EMPTY_SAVE` for parse, structure, storage, and migration exceptions. Ordinary callers therefore could not distinguish a genuinely new Traveler from an unreadable save. A later normal write had no expected-revision check and could replace the original primary value.

The production entry point now distinguishes a missing key from valid, migrated, malformed, structurally invalid, unsupported, recoverable, migration-failed, and unavailable storage states. Existing unreadable bytes do not authorize normal saves. Valid whole-save checkpoints rotate through two bounded slots. Migration, recovery, import, and deliberate fresh-start replacement preserve their predecessors and verify writes. Players can export a validated local save or separately export raw recovery data; import is namespace-bound, size-limited, previewed, and requires confirmation. Coordinating tabs use Web Locks where available, compare the revision they loaded, and stop on storage changes.

The gameplay SaveData version remains `1`; no game content, item definitions, rewards, progression, selector, economy, or save meaning was changed. Automated synthetic storage tests and an isolated real Chromium application test passed. Browser testing used desktop Chrome with mobile viewport emulation; physical iPhone and Safari remain unverified. LocalStorage does not provide a multi-key transaction, and tabs without Web Locks retain a narrow read/compare/write race. This implementation does not protect against deletion of the entire browser profile or device.

## B. Canonical baseline

- Repository identity and `origin` were verified. The worktree was freshly created from the expected main SHA above on `codex/phase-7-save-recovery-20261203`; no unrelated worktree or branch was reset.
- The expected registry is 907 Adventures (832 ADVENTURE, 59 ENCOUNTER, 16 DEEP_EXPLORATION); the existing semantic ledger is 422 findings, 0 open; RC12 has 144 assignments, 124 Adventures, 0 open. These content records were not edited.
- Baseline dependency environment: Node `24.20.0`, npm `11.19.0`, Git `2.56`; lockfile version 3. The Phase 6 dependency audit expectation is zero known vulnerabilities; local final audit results are recorded under validation.
- Branch protection was queried: strict required check `validate`, admin enforcement enabled. No open pull requests were present at preflight.
- Deployed source at preflight: `6e52966bad2e3f3ba3d73fd2b477d28e114fe1f2`; expected `gh-pages`: `bad036c362dc3786ba993ccfd9c96a96428f7f35`.

Prior audit evidence was treated as a risk signal, not an incident report. The Phase 6 dependency lock and installation policy are unchanged.

## C. Persistence architecture

The application uses browser `localStorage`; there is no save use of IndexedDB or `sessionStorage`.

| Data | Persistence and lifetime |
|---|---|
| Traveler, active run, pending ending/reward, money, carried Gear/condition, Supplies/Relics, Knowledge, History, Lore, Contacts, Favors, Bank, progression and scenario-selection records | One coherent version 1 `SaveData` at the production or QA primary key; the engine applies existing character death/retirement semantics. |
| Recent home background | Separate production/QA preference key; presentation-only and excluded from save export. |
| Validated recovery checkpoints | Two separate, namespace-derived localStorage keys; no gameplay meaning. |
| Unreadable raw values | A separate namespace-derived recovery record, bounded to eight distinct exact strings. |
| External aggregate completion total | Existing remote counter behavior; not included in export or recovery metadata. |

Production primary: `mirpworks.lets-go-shall-we.save.v1`. QA primary: `mirpworks.lets-go-shall-we.qa.v1`. Checkpoints append `.backup.v1` and `.backup-prior.v1`; raw recovery appends `.recovery-raw.v1`. The QA keys and lock name are derived from the QA primary and do not alias production.

The normal lifecycle remains: startup read and validation → in-memory state → engine mutation → centralized `persist()` → serialized write queue → optional Web Lock → expected-raw compare → backup verification → primary write/readback → reload. Pending ending and reward state remains in the same snapshot. The app now fails closed in recovery UI instead of rendering the empty fallback as ordinary new-player state.

## D. Original failure reproduction

The baseline source at `ee767430` confirms `if (!raw) return EMPTY_SAVE` and `catch { return EMPTY_SAVE }`. A synthetic truncated JSON value reproduced the fallback. The baseline API gave no failure status and `saveGame` unconditionally called `setItem`, so the application could subsequently replace that original value when an ordinary empty/new-Traveler state was saved. This confirms a source-level overwrite path, not that any real player experienced data loss.

`src/storageRecovery.test.ts` now reproduces the old-shaped fixture against the protected contract: load returns `MALFORMED` with the exact raw value; the compatibility loader throws rather than returning an empty state; an ordinary save with the observed revision is rejected; the original bytes remain unchanged; and no storage write occurs. The original historical implementation itself is demonstrated by baseline source inspection rather than running an old binary against any real profile.

## E–G. Load, validation, write, backup, and recovery

`loadSaveResult` provides `MISSING`, `VALID`, `MIGRATED`, `RECOVERABLE`, `MALFORMED`, `INVALID`, `UNSUPPORTED_VERSION`, `MIGRATION_FAILED`, and `STORAGE_UNAVAILABLE`. Missing key (`null`) differs from an empty stored string (malformed), JSON `null`/primitive/array/incomplete shape (invalid), supported empty save (valid), valid null character/run (valid), legitimate death/retirement (valid), and future version (unsupported). When a valid snapshot is available beside an unreadable primary, the result is recoverable but no snapshot is silently selected.

Strict application validation checks critical SaveData shape, supported version and resolvable active Adventure/scene identity. Existing normalizers and version-1 migrations remain supported; known optional omissions are completed in memory. Unknown top-level save versions are not normalized. An unresolved active identity is preserved as raw and requires recovery. Unknown but non-critical properties and opaque item-state records for catalog identities this build does not know are retained. A malformed condition on a known carryable Gear item is now classified invalid and protected rather than silently becoming `NORMAL`; its original bytes remain available for recovery. Historical fixtures cover representative omitted optional fields and existing scenario migration behavior; this does not claim every undocumented old save shape.

Ordinary write sequence: validate/serialize candidate; read primary and compare expected bytes; preserve/rotate recoverable predecessor snapshots; write/readback-verify latest checkpoint; write/readback-verify primary. Required checkpoint failure blocks the primary update. Primary failure leaves its previous value and a verified predecessor. Migration is prepared in memory and persisted through this same protected path. Explicit restore/import/fresh-start uses a deliberate replacement path and first preserves unreadable primary bytes; preservation failure blocks replacement. The selected older restore source is retained while current primary is checkpointed.

Two whole-save checkpoints are retained, not an unlimited history. Rotation occurs on ordinary successful writes when there is a prior valid primary. First creation of a save has no predecessor to snapshot. Raw failed values are kept separately (up to eight distinct exact values); the UI allows raw recovery-record export. Checksums detect accidental corruption, not malicious modification or authenticity. If the bounded raw record is full, malformed values are not replaced until it is exported/resolved.

Backup restore is always a whole snapshot, explicitly confirmed. Missing primary plus an old valid checkpoint remains `MISSING`; it is not auto-resurrected. Starting fresh from an unreadable primary is separate from retirement and requires confirmation plus verified raw preservation. Death and retirement continue to be gameplay outcomes, not corruption heuristics.

## H–I. Player export/import and session conflicts

The existing footer exposes **Save & Recovery**. Export downloads a readable `lgsw-save-export.v1` JSON file. It contains the complete `SaveData` payload: Traveler, Bank, current run/active Adventure and pending reward, item condition and possessions, money, Knowledge, History, Lore, Contacts, Favors, progression, and saved selection/counter queues. It excludes home-background preference and the already-external aggregate counter. It does not include browser credentials, unrelated localStorage, device identity, or private data. It is not encrypted and is not transmitted.

Import is local, limited to 2 MiB, validates game/format/save version, production-vs-QA namespace, critical structure and active Adventure identity, displays a preview, and requires confirmation before installation. Unsupported, oversized, malformed, wrong-game or wrong-namespace files are rejected before mutation. File choice alone has no write effect; rejection/cancellation leaves the primary unchanged. A confirmed import checkpoints the current valid save or preserves the raw unreadable original and then uses the protected writer. Older valid imports may deliberately restore an earlier point in time. The same namespace-bound format can be used to transfer a save to another supported browser/device by manually moving the file; no cross-device or Safari-specific test was performed.

The app requests the native same-origin Web Lock when supported. Saves also compare the exact primary bytes loaded by the session. A `storage` event puts a stale tab into a conflict screen and blocks writes; the player must reload the latest state. Synthetic two-session and two-tab Chromium checks exercised this path. Without Web Locks, localStorage read/compare/write is not atomic: a sufficiently close race or a non-cooperating old build could still interleave writes. This is not described as perfect synchronization.

## J–L. Lifecycle, continuity, and legacy compatibility

`SaveData.version` remains 1. Existing engine resolution still records ending progression once and tracks pending rewards before choice; per-item reward removal makes repeated selection idempotent. Browser testing reloaded a synthetic pending Gear reward, placed it, reloaded again, and observed the item carried once with no pending duplicate. Existing Bank capacity/withdrawal/deposit and lifecycle tests remain in the suite; a full Bank synthetic snapshot was exported and imported in stress fixtures. No Bank capacity or lifecycle rule changed.

Phase 5 continuity identities (Compass, Fencing Pliers, Knowledge, Contacts, Favors) remain ordinary SaveData fields. Synthetic export/import round trips include state. Their gameplay definitions and acquisition/application routes did not change in this phase. No recovery code creates Knowledge, Contacts, Favors, Gear, money, or completion credit. A selected old backup intentionally returns to that complete older snapshot; recovery does not merge fields or automatically revive a dead/retired Traveler.

The existing migration implementation remains in place and was covered by representative tests that remove supported optional fields, verify in-memory normalization, ensure original raw bytes remain until protected writeback, and reload the normalized save. This phase did not add a new primary format or claim support for untested historical player files.

## M. Failure injection and stress evidence

Reusable synthetic `Storage` adapters inject get/set/remove errors, quota errors, selected-key failures, readback mismatch, raw storage changes and corrupted backup data. Assertions verify exact primary and checkpoint values after failure. Covered cases include malformed/invalid/future version, migration, read failure, backup failure, primary failure, stale expected revision, invalid backup retention, prior checkpoint fallback, explicit replacement, missing primary with surviving backup, namespace isolation, rejected imports, and complete round-trip. Deterministic simulated Web Locks verify serialized cooperating callers.

Eight synthetic journey horizons were exercised: 0, 1, 5, 10, 20, 50, 100 and 200 completions, with maximum five-item Bank, up to 40 Lore entries, 33 Knowledge-like records, 200 History flags, 20 synthetic Contacts/Favors, item condition/provenance, selection history, and active run for nonzero horizons. Each state was serialized, validated, saved, reloaded, exported and parsed back into an equivalent coherent snapshot. The tests are reproducible synthetic fixtures, not actual player saves or proof about every possible human-created state. Byte-size and timing results are captured in `docs/audits/phase-7-save-recovery-2026-12-04/synthetic-measurements.json` after final validation.

## N. Browser, mobile-sized, accessibility, privacy, and performance evidence

An isolated temporary Chromium profile exercised the built app through normal Traveler creation, choice persistence/reload, inventory access, synthetic pending reward reload, local export, cancelled and confirmed import, reward placement/reload, production/QA separation, stale-tab detection/reload, malformed-save recovery, cancelled restoration, verified restoration and exact raw recovery export. The run reported Chrome `157.0.8103.79` and no uncaught application runtime exceptions. It did not access a personal browser profile or any real save.

The same recovery screen was exercised in Chromium device emulation at 320×720, 375×667, 390×844 and 430×932; horizontal overflow was absent and the restore control remained in the layout. This is viewport evidence, not physical iPhone, Safari, VoiceOver or mobile file-provider certification. Keyboard semantics, accessible labels/status and cancellation are present in the UI; broader assistive-technology behavior remains for human confirmation.

Synthetic 200-completion payload measured 26,491 bytes primary, 29,057 bytes latest backup, and 37,310 bytes indented export (full eight-horizon measurements are in the machine-readable artifact). This yields one current save plus two bounded snapshots and a separate bounded raw-failure record. Measurements ran under Node synthetic storage, not mobile localStorage hardware. Native localStorage work is synchronous; no browser device latency guarantee is claimed. Export is via Blob/object URL; import uses a labeled JSON file input and `File.text()`. Save bytes are not sent to analytics or logs. Browser-wide deletion/device loss remains outside recovery protection.

## O. Validation

Validation is run on Node 24/npm 11 with the Phase 6 locked versions and install-script policy. The final results below are recorded after the integration gate:

- `npm ci`
- `npm run test:release-tools`
- `npm run test:weekly-automation`
- `npm run validate:rc12`
- full `npm test` (original suite plus Phase 7 tests; no timeout/assertion weakening)
- `npm run build`
- `npm run test:save-recovery:browser`
- `npm audit --json`
- `npm audit --omit=dev --json`
- `git diff --check`

Final local evidence: clean `npm ci` installed 45 packages and reported zero vulnerabilities; 142 Vitest files and all 2,720 tests passed (serial run, 616.36 seconds); the two new recovery/stress files account for the new test population. The full suite's exhaustive registry graph test exceeded 30 seconds during an earlier parallel local run but passed within the unchanged timeout in the final serial run. Release-tool tests passed 9/9, weekly automation tests 9/9, RC12 reported 144 assignments / 124 Adventures / 0 open, both final npm audits reported zero findings, TypeScript and build passed, and isolated Chrome persistence checks passed. The working tree build contains 907 Adventures and is marked `dirty: true`; it is not a publishable artifact.

Final local bundle bytes: JavaScript 4,265,849, with Vite reporting gzip 1,221.81 kB; CSS 36,655, with gzip 9.26 kB. Relative to the Phase 6 recorded artifact (4,227,132 JS / 34,264 CSS), this is +38,717 JS and +2,391 CSS bytes. The build continues to carry Vite's existing large JavaScript chunk warning; this is not addressed in Phase 7. Bundle splitting is left for Phase 8. These are branch-build measurements, not the eventual exact-main release artifact.

## P–T. Source control and publication

Implementation was merged through [protected PR #29](https://github.com/mirpkered/lets-go-shall-we/pull/29). The PR head was `dd3c7fb234bbc037946fcb8f9b72aa58410fa811`; its genuine required `validate` check was [run 47283923627](https://github.com/mirpkered/lets-go-shall-we/actions/runs/47283923627), successful in 5m13s. The ordinary merge commit and Phase 7 gameplay source are `49eda798d00e9ff7ef84812a97ae37300b9e7cf6`.

The push-triggered exact-main [LGSW Validation run 47284650335](https://github.com/mirpkered/lets-go-shall-we/actions/runs/47284650335) succeeded in 4m55s. The downloaded `lgsw-release-dist` artifact passed local `release:verify` against that exact SHA. Its clean source tree is `ca3672e3babf62f7479c70080fa687f99fef4aac`, registry count 907, production base path `/lets-go-shall-we/`, Node 24.22.3, npm 11.19.1, and Vite 6.4.6. Manifest assets: HTML 1,294 bytes; JavaScript 4,265,857 bytes, SHA-256 `fc41deb57d04dac102a58dae0f5627fa47af3e3222f09d1734438f5c53ba7307`; CSS 36,655 bytes, SHA-256 `fedb9ef603433ae862f4702e4c87c3464c689e413f1cc0569022d341c10cd350`; build identity 225 bytes, SHA-256 `be323f9e3eddeff16ef24d8516af2fa43c29b896193b380d57705b15c3c965a4`.

The existing [verified publisher run 47285387419](https://github.com/mirpkered/lets-go-shall-we/actions/runs/47285387419) succeeded. GitHub Pages deployment `8279090590` completed successfully through deployment run `47285431579`; published `gh-pages` commit is `08e7d67876c8e48c78494ace22a4e3ebe9be8819`. The live production manifest matches source SHA/tree, validation run, asset sizes and hashes above; QA returned HTTP 200 and reports the same 907-entry production build identity. Publisher Chromium was `Chrome/158.0.8127.107`; its production and QA rendering checks reported zero console errors.

Post-deployment isolated live persistence used a temporary Chromium profile and passed: new Traveler choice save/reload; synthetic pending Gear reward reload and no duplicate placement; export, cancelled import and confirmed import; production/QA key separation; injected quota failure shown as unsaved without a false primary write; stale-tab write rejection after an external update; malformed save protection, inert cancelled restore and exact raw recovery export; and no uncaught application runtime exceptions. The live browser test run is part of publisher run `47285387419`. No personal profile or real save was accessed. The deployment is accepted; no arbitrary local `dist` was published.

## U–V. Player guidance and residual risks

For ordinary play, check that the existing Traveler, Bank, Gear condition, Knowledge, active Adventure and pending reward return after a reload. Players may use **Save & Recovery → Export Save** to download an independent copy. In the same screen, choosing a JSON file only previews it; cancel to leave the current state alone. Confirming import replaces the current coherent snapshot with the selected one. Use QA or a separate isolated profile for destructive restore tests. Do not test corruption against a valuable Traveler.

Suggested lightweight note: `Adventure / what I previously had / what became possible / did it feel clear and fair?` For targeted QA, the repository command `npm run test:save-recovery:browser -- --chrome <Chrome path> --dist dist` runs with a disposable profile and synthetic values. It covers a fresh Traveler and reload, an active Adventure, a pending Gear reward, export, cancelled and confirmed import, reward placement/reload, QA isolation, injected QA quota failure, stale-tab conflict, malformed-save raw export, cancelled restore and backup restore. Do not reuse a personal profile or real save. On iPhone, after exporting a separate backup, confirm that the downloaded JSON appears in Files, choose it through Import, inspect the preview, cancel, then (only with an expendable QA save) confirm import and reload. This project run did not verify native Safari, Files-provider behavior, VoiceOver or a physical iPhone.

Remaining risks: complete browser/profile/device loss; storage eviction; quota exhaustion that blocks writes; unsupported undocumented historical save structures; a localStorage interleaving race when Web Locks are unavailable; and unverified real Safari/device/accessibility behavior. A checked-in machine-readable failure inventory is `docs/audits/phase-7-save-recovery-2026-12-04/failure-model.json`.

## W. Executive scorecard

| Area | Status | Evidence / limit |
|---|---|---|
| Repository and baseline health | GREEN | Fresh worktree; canonical origin/main; clean baseline; no open PRs; strict `validate` branch protection. |
| Production health | GREEN | Live manifest matches Phase 7 source `49eda798`; Pages deployment succeeded; production/QA rendered and synthetic live recovery assertions passed. |
| Architecture / namespace inventory | GREEN | All localStorage keys and app writers traced; no save use of IndexedDB/sessionStorage. |
| Missing vs malformed / invalid | GREEN | Missing `null` differs from empty string, JSON primitives, arrays, incomplete state and valid empty save. |
| Unsupported version / unknown identities | GREEN | Future primary version blocks; unknown item-state identities remain opaque; active unresolved scenes preserve raw. |
| Raw preservation | GREEN | Exact strings retained in a namespace-bound, verified, bounded record; capacity/access failure blocks replacement. |
| Migration safety | GREEN | In-memory normalization, predecessor checkpoint and injected failed migration writeback. |
| Valid legacy compatibility | GREEN | Representative version-1 optional omissions and per-Adventure migration fixtures; unknown historical formats remain unmeasured. |
| Local backup / rotation / restoration | GREEN | Two validated whole-save snapshots, bounded rotation and explicit restore; no automatic rollback. |
| Failed write / quota / readback | GREEN | Injected get/set/quota and checkpoint/primary readback errors; original/recoverable state assertions. |
| Interrupted multi-key write | AMBER | Ordering and failure injection retain coherent primary/checkpoint; no localStorage transaction exists. |
| Import/export | GREEN | Namespace-bound 2 MiB JSON preview, confirmation and isolated Chrome round trip/cancellation. |
| Explicit reset and cancellation | GREEN | Separate destructive confirmation and raw preservation; rejected/cancelled operations leave primary unchanged. |
| Concurrent sessions | AMBER | Web Locks for cooperating tabs plus expected revision and storage-event stop; race without locks remains. |
| Production/QA separation | GREEN | Separate keys and lock identities; unit and two-tab browser checks. |
| Bank / Gear / condition | GREEN | Full synthetic Bank and condition payloads round-trip; corrupt known condition does not become `NORMAL`. |
| Knowledge / History / Lore / Contacts / Favors | GREEN | Save/export/import preserve whole SaveData; no new state is fabricated. |
| Pending reward / duplicate effects | GREEN | Existing regressions and browser reward reload/placement without duplication. |
| Death / retirement lifecycle | GREEN | Valid null/death/retirement states accepted; recovery never chooses by wealth or revives automatically. |
| Long-lived save / storage overhead | GREEN | Eight deterministic horizons through 200 completions; synthetic in-memory size/latency only. |
| Browser gameplay/recovery | GREEN | Local isolated Chrome 157 and deployed isolated Chrome 158; actual gameplay, save/reload, pending reward, recovery, import/export, quota failure, stale tab and QA separation passed. |
| Mobile viewport / device | AMBER | 320×720, 375×667, 390×844, 430×932 Chrome emulation; physical iPhone/Safari unverified. |
| Accessibility | AMBER | Semantic labels/status, keyboard controls and confirm/cancel separation reviewed; assistive-tech/device test unmeasured. |
| Privacy | GREEN | Save/import/export stays local; no save payload in analytics/logs or remote transfer. |
| Dependency health | GREEN | Clean npm install; full and production-only audits zero findings. |
| Build reliability | GREEN | TypeScript/build pass; existing Vite large-chunk warning remains. |
| Release integrity | GREEN | PR #29 required check, exact-main artifact verification, verified publisher, successful Pages deployment and matching live manifest. |

## X. Phase 8 handoff

Current report build output is recorded after final build: JavaScript raw/gzip, CSS raw/gzip and Vite chunk advisory. Save validation/backup work is synchronous on the main thread and each ordinary save performs a bounded number of storage reads/writes; exact synthetic timing and size measurements are separate. The isolated Chrome DevTools harness provides reusable browser startup, synthetic storage, file-picker and viewport tests. Recovery UI has concise alert/status messages, labeled controls and confirm/cancel separation; Safari, VoiceOver and physical-device checks remain future evidence. No bundle splitting or broad mobile optimization was performed.
