# Save and recovery contract

This is the canonical persistence safety contract. Gameplay remains in the version 1 `SaveData` format. Recovery metadata and portable exports use separate envelopes and do not change gameplay rules.

## Local namespaces

| Purpose | Production | QA | Contents |
|---|---|---|---|
| Primary save | `mirpworks.lets-go-shall-we.save.v1` | `mirpworks.lets-go-shall-we.qa.v1` | One coherent version 1 `SaveData` snapshot. |
| Latest backup | `<primary>.backup.v1` | `<primary>.backup.v1` | Most recent verified whole-save predecessor, with format, namespace, version, timestamp, and accidental-corruption checksum. |
| Earlier backup | `<primary>.backup-prior.v1` | `<primary>.backup-prior.v1` | One additional, older verified whole-save checkpoint. |
| Raw recovery | `<primary>.recovery-raw.v1` | `<primary>.recovery-raw.v1` | Up to eight exact unreadable storage strings with failure labels and capture times. This is not a playable-save backup. |
| Home-scene rotation | `lgws.home-background.last.v1` | `lgws.qa.home-background.last.v1` | A device-local presentation preference; not included in portable saves. |

The game does not use IndexedDB or sessionStorage for saved progress. Traveler state, active run, pending ending/reward, carried and Bank item state, money, Knowledge, History, Lore, Contacts, Favors, selection history, and queued local completion records are inside `SaveData`. Character death, abandonment, and retirement retain their existing gameplay meaning; the Bank and device-level fields continue to follow their existing engine rules. Settings and the optional external aggregate completion total are not part of the save export.

## Load outcomes and write authority

`loadSaveResult` distinguishes `MISSING`, `VALID`, `MIGRATED`, `RECOVERABLE`, `MALFORMED`, `INVALID`, `UNSUPPORTED_VERSION`, `MIGRATION_FAILED`, and `STORAGE_UNAVAILABLE`. A missing key can start a new Traveler. An existing value that fails parsing, validation, or supported normalization does not become `EMPTY_SAVE` and cannot authorize ordinary saving. An available backup is shown as an explicit option; it is never restored automatically.

Supported legacy omissions and the existing per-Adventure migration are normalized in memory first. The application persists the normalized result only after a protected write succeeds. The original is preserved as the last-known-good predecessor before migration writeback. Unknown/future top-level versions are not downgraded. Active Adventure identities that cannot be resolved remain in the original raw save and require deliberate recovery or export. Opaque item-state records for catalog IDs this build does not recognize are retained; a malformed condition record for a known carryable item is rejected and preserved instead of being silently repaired to `NORMAL`.

Every ordinary write validates the intended save, compares the expected primary bytes with the current stored bytes, shifts the newest valid backup into the earlier slot where appropriate, writes/verifies the current primary as the latest backup, writes the new primary, and verifies readback. This two-snapshot rotation makes an interrupted update leave the current primary recoverable and preserves a second whole-save checkpoint. Backup failure blocks the primary write. Invalid current primary bytes block ordinary writes. Explicit import, restore, or start-fresh operations use a separate deliberate path; unreadable primary bytes must first be preserved in the bounded raw recovery record. If that preservation fails, the primary remains unchanged. Restoring the earlier slot leaves that selected source in place while the latest slot receives the current primary before replacement. A successful migration or import still uses the same protected writer.

Web Locks serialize cooperating same-origin writes where supported. A revision comparison protects against already-observed changes, and a `storage` event stops a stale tab after another tab changes or removes the primary. Without Web Locks, the localStorage read/compare/write sequence is not atomic; non-cooperating older builds and a race between comparison and write remain limitations. A conflict requires reload or an explicit recovery choice; histories are never field-merged.

## Player controls

The footer's **Save & Recovery** screen provides a local JSON export, a supported local import with preview and explicit confirmation, and deliberate restoration of either verified checkpoint when available. Import is limited to 2 MiB, validates the game, export format, production/QA namespace, supported save version, critical structures, and active scene identity, and never evaluates imported code. Cancelling or rejecting an import leaves storage unchanged. A valid current save is itself backed up before a confirmed replacement. There is no automatic restore, upload, account, cloud save, encryption, or anti-cheat claim.

When leaving Save & Recovery without replacing the save, **Return to game** restores the view and focus that opened the panel and discards any unconfirmed import preview, without writing progress ([#42](https://github.com/mirpkered/lets-go-shall-we/pull/42)). A confirmed import or restore follows the ordinary post-replacement route instead. Choosing a different backup file immediately clears the previous confirmable preview; only the latest read from the mounted file picker may update the preview or report an error ([#43](https://github.com/mirpkered/lets-go-shall-we/pull/43)). Confirmation remains explicit, and no selection or preview alone installs a save.

The export envelope is `lgsw-save-export.v1`; its `save` payload is the existing `SaveData`. It includes the Traveler, Bank, current item conditions and possessions, active Adventure and pending reward, money, Knowledge, History, Lore, Contacts, Favors, progression and saved selection/counter queues. It excludes the separate home-scene preference and any remote aggregate counter value. Exported JSON is ordinary readable local data. Raw recovery export is separately labeled and is not accepted as a playable backup.

When the primary is unreadable, the recovery page offers only actions supported by the actual state: retry, export exact original data, export a validated readable snapshot, restore a validated local snapshot, import a validated backup, or deliberately start fresh after preserving the raw value. A storage-unavailable session does not offer import or pretend that in-memory changes are durable. Full browser-profile deletion, device loss, and storage eviction remain outside local backup protection; players should keep an exported copy somewhere they control.

## Development and maintenance invariants

- Keep production and QA primary, backup, raw-recovery, and home-scene namespaces separate. Imports are namespace-bound; never create a production-to-QA transfer path by accident.
- Keep the primary save format compatible. Add backup/export envelope versions independently; do not weaken legacy migration or silently drop a Traveler to satisfy validation.
- Preserve unknown content identities and meaningful condition data when validating historical saves; malformed known Gear state must lead to recovery, not an assumed repair.
- Keep at most two rolling validated whole-save snapshots. An unreadable slot is preserved before replacement; ordinary rotation is bounded. Raw failures are bounded at eight distinct strings; when full, export/resolve them before further destructive replacement.
- Do not silently resurrect death/retirement or choose a backup because it is richer. Restoration is an explicit whole-snapshot replacement with confirmation.
- Pending rewards and gameplay effects must remain idempotent under reload. Never infer that an incomplete reward was accepted.
- Keep all save contents local. Error messages and logs must not include complete save payloads.
- Test failure points with synthetic storage, and exercise acquisition/save/reload/restore flows with isolated synthetic browser profiles only. Never damage or inspect a player's real profile.

## Tests and recovery checks

Relevant coverage is in `src/storage.test.ts`, `src/storageRecovery.test.ts`, `src/storageRecoveryStress.test.ts`, Bank/reward/lifecycle tests, and the isolated Chromium flow below. CI installs Chromium in its temporary runner and exercises ordinary save/reload, export/import/cancel, production/QA separation, stale-tab detection, malformed-save protection, backup restoration, and four mobile-sized viewports. Run `npm ci`, release-tool and weekly-automation tests, RC12, the complete Vitest suite, TypeScript/build, both npm audits, and the release manifest verifier before a persistence release.

### Running the isolated Chromium check locally

For a fresh local `dist` without `release-manifest.json`, run `npm run build` and note the `scenarios` integer printed by the prebuild generator. Use that value from the same checkout as `N`, and replace `/path/to/chromium` with your Chromium executable:

```sh
npm run test:save-recovery:browser -- --chrome "/path/to/chromium" --dist dist --expected-count N
```

If `dist` already contains a valid release manifest for that build, omit `--expected-count N`; the check uses the manifest's registry count. Use a fresh build if the manifest belongs to a different revision.

To inspect a synthetic failure locally, use the deterministic `TestStorage` fixtures in `src/storageRecovery.test.ts`. Do not write test values into the normal browser profile. For a player with an unreadable save, preserve and export its raw recovery value before any intentional replacement; a restore/import should use a validated local export and the UI's explicit confirmation. See the Phase 7 report for the tested compatibility limits and release evidence.
