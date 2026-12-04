import { describe, expect, it } from 'vitest';
import { newCharacter, startRun } from './engine';
import { AFTER_THE_STORM } from './scenarios/afterTheStorm';
import { createSaveExport, parseSaveExport } from './saveBackup';
import {
  BACKUP_FORMAT, EMPTY_SAVE, installExplicitSave, loadSave, loadSaveResult, QA_SAVE_KEY,
  backupStorageKey, priorBackupStorageKey, rawRecoveryStorageKey, readRawRecovery, SAVE_KEY, saveGame, saveGameWithLock,
  SaveWriteError, validateSaveData,
} from './storage';
import type { SaveData } from './types';

class TestStorage implements Storage {
  private readonly values = new Map<string, string>();
  setCalls = 0;
  getCalls = 0;
  removeCalls = 0;
  failSetKey: string | null = null;
  failGetKey: string | null = null;
  failRemoveKey: string | null = null;
  mismatchReadbackKey: string | null = null;
  mismatchReadbackArmed = false;
  constructor(initial: Record<string, string> = {}) { for (const [key, value] of Object.entries(initial)) this.values.set(key, value); }
  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null; }
  getItem(key: string): string | null {
    this.getCalls += 1;
    if (key === this.failGetKey) throw new DOMException('Storage read failed', 'SecurityError');
    if (key === this.mismatchReadbackKey && this.mismatchReadbackArmed) {
      this.mismatchReadbackArmed = false;
      return `${this.values.get(key) ?? ''} mismatch`;
    }
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.setCalls += 1;
    if (key === this.failSetKey) throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
    this.values.set(key, value);
    if (key === this.mismatchReadbackKey) this.mismatchReadbackArmed = true;
  }
  removeItem(key: string): void {
    this.removeCalls += 1;
    if (key === this.failRemoveKey) throw new DOMException('Storage remove failed', 'SecurityError');
    this.values.delete(key);
  }
  raw(key: string): string | null { return this.values.get(key) ?? null; }
  put(key: string, value: string): void { this.values.set(key, value); }
}

function namedSave(name: string, completions = 0): SaveData {
  const character = newCharacter(name);
  character.adventuresCompleted = completions;
  return { ...structuredClone(EMPTY_SAVE), character };
}

function activeSave(name: string, completions = 7): SaveData {
  const state = namedSave(name, completions);
  state.run = startRun(state.character!, AFTER_THE_STORM, () => 0.25);
  return state;
}

describe('Phase 7 save recovery contract', () => {
  it('distinguishes a missing key from malformed, invalid, unsupported, and valid empty saves', () => {
    const cases: Array<[string, string | null, string]> = [
      ['missing', null, 'MISSING'],
      ['empty stored string', '', 'MALFORMED'],
      ['invalid JSON', '{bad', 'MALFORMED'],
      ['truncated JSON', '{"version":1', 'MALFORMED'],
      ['JSON null', 'null', 'INVALID'],
      ['primitive', '17', 'INVALID'],
      ['array', '[]', 'INVALID'],
      ['empty object', '{}', 'INVALID'],
      ['missing version', JSON.stringify({ bank: [], character: null, run: null }), 'INVALID'],
      ['future version', JSON.stringify({ ...EMPTY_SAVE, version: 2 }), 'UNSUPPORTED_VERSION'],
      ['missing Bank', JSON.stringify({ version: 1, character: null, run: null }), 'INVALID'],
      ['malformed character', JSON.stringify({ ...EMPTY_SAVE, character: { id: 1 } }), 'INVALID'],
      ['malformed run', JSON.stringify({ ...EMPTY_SAVE, character: null, run: { scenarioId: 'x' } }), 'INVALID'],
    ];
    for (const [label, raw, status] of cases) {
      const storage = new TestStorage(raw === null ? {} : { [SAVE_KEY]: raw });
      expect(loadSaveResult(storage).status, label).toBe(status);
      if (raw !== null && status !== 'VALID') expect(storage.raw(SAVE_KEY), label).toBe(raw);
    }
    const empty = new TestStorage({ [SAVE_KEY]: JSON.stringify(EMPTY_SAVE) });
    expect(loadSaveResult(empty)).toMatchObject({ status: 'VALID', data: EMPTY_SAVE });
  });

  it('preserves opaque future item records and protects corrupt known Gear condition bytes', () => {
    const future = structuredClone(EMPTY_SAVE) as SaveData;
    future.itemStates = { futureCatalogTool: { condition: 'DAMAGED', upgrades: [{ id: 'futureUpgrade' }], provenance: ['future build'] } } as SaveData['itemStates'];
    const futureStorage = new TestStorage({ [SAVE_KEY]: JSON.stringify(future) });
    expect(loadSaveResult(futureStorage)).toMatchObject({ status: 'VALID', data: future });

    const corrupted = structuredClone(EMPTY_SAVE) as SaveData;
    corrupted.itemStates = { travelRope: { condition: 'MYSTERY' as never, upgrades: [], provenance: ['synthetic damaged record'] } };
    const raw = JSON.stringify(corrupted);
    const storage = new TestStorage({ [SAVE_KEY]: raw });
    expect(loadSaveResult(storage)).toMatchObject({ status: 'INVALID', raw });
    expect(() => saveGame(structuredClone(EMPTY_SAVE), storage, SAVE_KEY, raw)).toThrow(/existing save is unreadable/i);
    expect(storage.raw(SAVE_KEY)).toBe(raw);
    expect(storage.setCalls).toBe(0);
  });

  it('reproduces and closes the prior malformed-save-to-empty-overwrite path', () => {
    const original = '{"character":{"name":"valuable original"';
    const storage = new TestStorage({ [SAVE_KEY]: original });
    expect(loadSaveResult(storage)).toMatchObject({ status: 'MALFORMED', raw: original });
    expect(() => loadSave(storage)).toThrow('complete JSON');
    expect(() => saveGame(structuredClone(EMPTY_SAVE), storage, SAVE_KEY, original)).toThrow(SaveWriteError);
    expect(storage.raw(SAVE_KEY)).toBe(original);
    expect(storage.setCalls).toBe(0);
  });

  it('keeps valid null-character, no-run, death, retirement, and active saves valid', () => {
    const retired = structuredClone(EMPTY_SAVE);
    const death = activeSave('Died traveler');
    death.run!.status = 'death';
    death.run!.sceneId = '__death';
    death.character = null;
    const fixtures = [structuredClone(EMPTY_SAVE), retired, death, activeSave('In progress')];
    for (const fixture of fixtures) {
      const raw = JSON.stringify(fixture);
      expect(['VALID', 'MIGRATED']).toContain(loadSaveResult(new TestStorage({ [SAVE_KEY]: raw })).status);
      expect(validateSaveData(fixture).data).toMatchObject(fixture);
    }
  });

  it('does not silently rewrite supported migrations during inspection, then backs up before safe writeback', () => {
    const old = activeSave('Legacy traveler');
    delete (old.character as Partial<NonNullable<SaveData['character']>>).historyFlags;
    delete (old.character as Partial<NonNullable<SaveData['character']>>).knowledge;
    delete old.run!.visitedSceneIds;
    delete old.run!.runId;
    const raw = JSON.stringify(old);
    const storage = new TestStorage({ [SAVE_KEY]: raw });
    expect(loadSaveResult(storage).status).toBe('MIGRATED');
    expect(storage.raw(SAVE_KEY)).toBe(raw);
    const migrated = loadSave(storage);
    expect(migrated.run?.runId).toBeTruthy();
    expect(storage.raw(SAVE_KEY)).not.toBe(raw);
    const backup = JSON.parse(storage.raw(backupStorageKey(SAVE_KEY))!);
    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.saveText).toBe(raw);
    expect(loadSave(storage)).toEqual(migrated);
  });

  it('keeps the previous primary if quota prevents a verified predecessor backup', () => {
    const previous = JSON.stringify(namedSave('Keep me', 4));
    const storage = new TestStorage({ [SAVE_KEY]: previous });
    storage.failSetKey = backupStorageKey(SAVE_KEY);
    expect(() => saveGame(namedSave('New state', 5), storage, SAVE_KEY, previous)).toThrow(/recovery copy/i);
    expect(storage.raw(SAVE_KEY)).toBe(previous);
    expect(storage.raw(backupStorageKey(SAVE_KEY))).toBeNull();
  });

  it('keeps the current primary if checkpoint readback does not match', () => {
    const previous = JSON.stringify(namedSave('Checkpoint protected', 3));
    const storage = new TestStorage({ [SAVE_KEY]: previous });
    storage.mismatchReadbackKey = backupStorageKey(SAVE_KEY);
    expect(() => saveGame(namedSave('Must not replace', 4), storage, SAVE_KEY, previous)).toThrow(/verified recovery copy/i);
    expect(storage.raw(SAVE_KEY)).toBe(previous);
    expect(storage.raw(backupStorageKey(SAVE_KEY))).not.toBeNull();
  });

  it('keeps the verified predecessor checkpoint if primary readback fails', () => {
    const previous = JSON.stringify(namedSave('Before readback mismatch', 7));
    const storage = new TestStorage({ [SAVE_KEY]: previous });
    storage.mismatchReadbackKey = SAVE_KEY;
    expect(() => saveGame(namedSave('After readback mismatch', 8), storage, SAVE_KEY, previous)).toThrow(/could not be verified/i);
    expect(JSON.parse(storage.raw(SAVE_KEY)!).character.name).toBe('After readback mismatch');
    expect(JSON.parse(storage.raw(backupStorageKey(SAVE_KEY)!)!).saveText).toBe(previous);
  });

  it('does not replace a supported legacy primary if migration writeback cannot checkpoint it', () => {
    const old = activeSave('Legacy write protected');
    delete (old.character as Partial<NonNullable<SaveData['character']>>).knowledge;
    const original = JSON.stringify(old);
    const storage = new TestStorage({ [SAVE_KEY]: original });
    storage.failSetKey = backupStorageKey(SAVE_KEY);
    expect(() => loadSave(storage)).toThrow(/verified recovery copy/i);
    expect(storage.raw(SAVE_KEY)).toBe(original);
  });

  it('retains a recoverable predecessor if the primary write fails after backup creation', () => {
    const previous = JSON.stringify(namedSave('Before write', 12));
    const storage = new TestStorage({ [SAVE_KEY]: previous });
    storage.failSetKey = SAVE_KEY;
    expect(() => saveGame(namedSave('After write', 13), storage, SAVE_KEY, previous)).toThrow(/could not be verified/i);
    expect(storage.raw(SAVE_KEY)).toBe(previous);
    const backup = JSON.parse(storage.raw(backupStorageKey(SAVE_KEY))!);
    expect(backup.saveText).toBe(previous);
    expect(loadSaveResult(storage).status).toBe('VALID');
  });

  it('keeps two bounded, validated whole-save checkpoints as ordinary saves advance', () => {
    const storage = new TestStorage();
    saveGame(namedSave('Checkpoint A', 1), storage);
    saveGame(namedSave('Checkpoint B', 2), storage);
    saveGame(namedSave('Checkpoint C', 3), storage);
    saveGame(namedSave('Checkpoint D', 4), storage);
    const latest = loadSaveResult(storage);
    expect(latest.status).toBe('VALID');
    expect(latest.backup.status).toBe('VALID');
    expect(latest.priorBackup.status).toBe('VALID');
    if (latest.backup.status === 'VALID' && latest.priorBackup.status === 'VALID') {
      expect(latest.backup.slot).toBe('latest');
      expect(latest.backup.data.character?.name).toBe('Checkpoint C');
      expect(latest.priorBackup.slot).toBe('prior');
      expect(latest.priorBackup.data.character?.name).toBe('Checkpoint B');
    }
  });

  it('preserves the selected earlier checkpoint when its restore write fails', () => {
    const current = JSON.stringify(namedSave('Current traveler', 12));
    const selectedPrior = JSON.stringify(namedSave('Selected earlier traveler', 6));
    const backupEnvelope = (saveText: string, writtenAt: number) => JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, game: 'lets-go-shall-we', namespace: 'production', saveVersion: 1, writtenAt, saveText, checksum: 'placeholder' });
    const makeEnvelope = (saveText: string, writtenAt: number) => {
      let hash = 0x811c9dc5;
      for (let index = 0; index < saveText.length; index += 1) { hash ^= saveText.charCodeAt(index); hash = Math.imul(hash, 0x01000193); }
      const checksum = (hash >>> 0).toString(16).padStart(8, '0');
      return backupEnvelope(saveText, writtenAt).replace('placeholder', checksum);
    };
    const storage = new TestStorage({
      [SAVE_KEY]: current,
      [backupStorageKey(SAVE_KEY)]: makeEnvelope(JSON.stringify(namedSave('Latest older traveler', 9)), 2),
      [priorBackupStorageKey(SAVE_KEY)]: makeEnvelope(selectedPrior, 1),
    });
    storage.failSetKey = SAVE_KEY;
    expect(() => installExplicitSave(namedSave('Selected earlier traveler', 6), storage, SAVE_KEY, current, 'prior')).toThrow(/could not be verified/i);
    expect(storage.raw(SAVE_KEY)).toBe(current);
    const result = loadSaveResult(storage);
    expect(result.backup.status).toBe('VALID');
    expect(result.priorBackup.status).toBe('VALID');
    if (result.priorBackup.status === 'VALID') expect(result.priorBackup.data.character?.name).toBe('Selected earlier traveler');
  });

  it('blocks a stale expected revision before touching either primary or backup', () => {
    const newest = JSON.stringify(namedSave('Newest', 30));
    const storage = new TestStorage({ [SAVE_KEY]: newest });
    expect(() => saveGame(namedSave('Stale', 2), storage, SAVE_KEY, 'older revision')).toThrow(/changed in another tab/i);
    expect(storage.raw(SAVE_KEY)).toBe(newest);
    expect(storage.raw(backupStorageKey(SAVE_KEY))).toBeNull();
  });

  it('serializes cooperating sessions and requires a stale session to reload before saving', async () => {
    const initial = JSON.stringify(namedSave('Shared traveler', 3));
    const storage = new TestStorage({ [SAVE_KEY]: initial });
    const lockManager = { request: async <T>(_name: string, _options: { mode: 'exclusive' }, callback: () => T | Promise<T>): Promise<T> => await callback() };
    const first = await saveGameWithLock(namedSave('Shared traveler A', 4), storage, SAVE_KEY, initial, lockManager);
    await expect(saveGameWithLock(namedSave('Stale tab', 3), storage, SAVE_KEY, initial, lockManager)).rejects.toThrow(/changed in another tab/i);
    expect(JSON.parse(storage.raw(SAVE_KEY)!).character.name).toBe('Shared traveler A');
    const reloaded = loadSaveResult(storage);
    expect(reloaded.status).toBe('VALID');
    if (!('raw' in reloaded)) throw new Error('Expected a readable current revision.');
    const second = await saveGameWithLock(namedSave('Shared traveler B', 5), storage, SAVE_KEY, reloaded.raw, lockManager);
    expect(JSON.parse(second.raw).character.name).toBe('Shared traveler B');
    expect(first.raw).not.toBe(second.raw);
  });

  it('backs up the current coherent snapshot before a confirmed rollback restore', () => {
    const previous = JSON.stringify(namedSave('Earlier traveler', 6));
    const current = JSON.stringify(namedSave('Current traveler', 12));
    const storage = new TestStorage({ [SAVE_KEY]: current, [backupStorageKey(SAVE_KEY)]: JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, game: 'lets-go-shall-we', namespace: 'production', saveVersion: 1, writtenAt: 1, saveText: previous, checksum: 'wrong' }) });
    expect(loadSaveResult(storage).backup.status).toBe('INVALID');
    const restored = JSON.parse(previous) as SaveData;
    installExplicitSave(restored, storage, SAVE_KEY, current);
    expect(JSON.parse(storage.raw(SAVE_KEY)!).character.name).toBe('Earlier traveler');
    expect(JSON.parse(JSON.parse(storage.raw(backupStorageKey(SAVE_KEY)!)!).saveText).character.name).toBe('Current traveler');
    expect(readRawRecovery(storage)?.raw).toContain('wrong');
  });

  it('classifies storage read failures without converting them into a missing save', () => {
    const storage = new TestStorage({ [SAVE_KEY]: JSON.stringify(namedSave('Unreadable to this browser')) });
    storage.failGetKey = SAVE_KEY;
    expect(loadSaveResult(storage).status).toBe('STORAGE_UNAVAILABLE');
    expect(storage.setCalls).toBe(0);
  });

  it('preserves a damaged backup before replacing it with a verified valid predecessor', () => {
    const previous = JSON.stringify(namedSave('Current traveler', 10));
    const damagedBackup = '{damaged backup bytes';
    const storage = new TestStorage({ [SAVE_KEY]: previous, [backupStorageKey(SAVE_KEY)]: damagedBackup });
    saveGame(namedSave('Next state', 11), storage, SAVE_KEY, previous);
    expect(storage.raw(SAVE_KEY)).not.toBe(previous);
    expect(JSON.parse(storage.raw(backupStorageKey(SAVE_KEY))!).saveText).toBe(previous);
    expect(readRawRecovery(storage)?.raw).toBe(damagedBackup);
  });

  it('offers an earlier validated snapshot when the primary and latest backup are unreadable', () => {
    const earlier = JSON.stringify(namedSave('Earlier valid snapshot', 8));
    let hash = 0x811c9dc5;
    for (let index = 0; index < earlier.length; index += 1) { hash ^= earlier.charCodeAt(index); hash = Math.imul(hash, 0x01000193); }
    const checksum = (hash >>> 0).toString(16).padStart(8, '0');
    const priorEnvelope = JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, game: 'lets-go-shall-we', namespace: 'production', saveVersion: 1, writtenAt: 1, saveText: earlier, checksum });
    const brokenPrimary = '{unreadable primary';
    const storage = new TestStorage({ [SAVE_KEY]: brokenPrimary, [backupStorageKey(SAVE_KEY)]: '{broken latest backup', [priorBackupStorageKey(SAVE_KEY)]: priorEnvelope });
    const loaded = loadSaveResult(storage);
    expect(loaded.status).toBe('RECOVERABLE');
    expect(loaded.raw).toBe(brokenPrimary);
    expect(loaded.backup.status).toBe('INVALID');
    expect(loaded.priorBackup.status).toBe('VALID');
    expect(loaded.priorBackup.status === 'VALID' ? loaded.priorBackup.data.character?.name : null).toBe('Earlier valid snapshot');
    expect(storage.raw(SAVE_KEY)).toBe(brokenPrimary);
  });

  it('does not replace malformed primary bytes when raw preservation itself fails', () => {
    const original = '{keep these bytes';
    const storage = new TestStorage({ [SAVE_KEY]: original });
    storage.failSetKey = rawRecoveryStorageKey(SAVE_KEY);
    expect(() => installExplicitSave(namedSave('replacement'), storage, SAVE_KEY, original)).toThrow(/could not be preserved/i);
    expect(storage.raw(SAVE_KEY)).toBe(original);
    expect(storage.raw(rawRecoveryStorageKey(SAVE_KEY))).toBeNull();
  });

  it('preserves malformed primary bytes before an explicitly confirmed replacement', () => {
    const original = '{broken exact bytes';
    const storage = new TestStorage({ [SAVE_KEY]: original });
    const result = installExplicitSave(namedSave('Intentional replacement'), storage, SAVE_KEY, original);
    expect(JSON.parse(storage.raw(SAVE_KEY)!)).toMatchObject({ character: { name: 'Intentional replacement' } });
    expect(readRawRecovery(storage)?.raw).toBe(original);
    expect(result.backup).toBe('NOT_NEEDED');
  });

  it('keeps earlier raw recovery data when another unreadable primary is explicitly replaced', () => {
    const first = '{first broken save';
    const storage = new TestStorage({ [SAVE_KEY]: first });
    installExplicitSave(namedSave('First deliberate replacement'), storage, SAVE_KEY, first);
    const second = 'future-format:opaque-save';
    storage.put(SAVE_KEY, second);
    installExplicitSave(namedSave('Second deliberate replacement'), storage, SAVE_KEY, second);
    expect(storage.raw(SAVE_KEY)).toContain('Second deliberate replacement');
    expect(readRawRecovery(storage)).toMatchObject({ raw: first, additional: [{ raw: second, failure: 'explicit-replacement' }] });
  });

  it('does not promote a backup automatically when the primary key is missing', () => {
    const previous = JSON.stringify(namedSave('Previous Traveler', 21));
    const storage = new TestStorage();
    saveGame(namedSave('Previous Traveler', 21), storage);
    saveGame(namedSave('Later state', 22), storage);
    const backup = storage.raw(backupStorageKey(SAVE_KEY));
    expect(backup).not.toBeNull();
    storage.removeItem(SAVE_KEY);
    const loaded = loadSaveResult(storage);
    expect(loaded.status).toBe('MISSING');
    expect(loaded.backup.status).toBe('VALID');
    expect(loaded.backup.status === 'VALID' ? JSON.stringify(loaded.backup.data) : '').toContain('Previous Traveler');
    expect(storage.raw(SAVE_KEY)).toBeNull();
    expect(previous).toContain('Previous Traveler');
  });

  it('keeps QA backups and raw recovery records in a separate namespace', () => {
    const productionRaw = JSON.stringify(namedSave('Production', 9));
    const qaRaw = '{qa malformed';
    const storage = new TestStorage({ [SAVE_KEY]: productionRaw, [QA_SAVE_KEY]: qaRaw });
    installExplicitSave(namedSave('QA replacement'), storage, QA_SAVE_KEY, qaRaw);
    expect(storage.raw(SAVE_KEY)).toBe(productionRaw);
    expect(storage.raw(rawRecoveryStorageKey(QA_SAVE_KEY))).not.toBeNull();
    expect(storage.raw(rawRecoveryStorageKey(SAVE_KEY))).toBeNull();
    expect(loadSaveResult(storage).status).toBe('VALID');
  });

  it('exports and imports a complete active snapshot through a namespace-bound envelope', () => {
    const save = activeSave('Round trip', 44);
    save.bank = ['graveCoin'];
    const exported = createSaveExport(save, SAVE_KEY, '2026-12-03T22:00:00.000Z');
    const imported = parseSaveExport(exported, SAVE_KEY);
    expect(imported.data).toMatchObject(save);
    expect(imported.exportedAt).toBe('2026-12-03T22:00:00.000Z');
    expect(() => parseSaveExport(exported, QA_SAVE_KEY)).toThrow(/cannot be imported here/i);
    expect(() => parseSaveExport('{oops', SAVE_KEY)).toThrow(/complete JSON/i);
    expect(() => parseSaveExport('[]', SAVE_KEY)).toThrow(/supported game backup/i);
  });

  it('rejects unsupported and oversized imports without any storage mutation', () => {
    const storage = new TestStorage({ [SAVE_KEY]: JSON.stringify(namedSave('Untouched', 2)) });
    const before = storage.raw(SAVE_KEY);
    const future = JSON.parse(createSaveExport(namedSave('Future'), SAVE_KEY));
    future.save.version = 2;
    expect(() => parseSaveExport(JSON.stringify(future), SAVE_KEY)).toThrow();
    expect(() => parseSaveExport(' '.repeat(2 * 1024 * 1024 + 1), SAVE_KEY)).toThrow(/2 MB/i);
    expect(storage.raw(SAVE_KEY)).toBe(before);
  });
});
