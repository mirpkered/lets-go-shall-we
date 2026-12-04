import type { SaveData } from './types';
import { getScenarioMetadata, hasScenarioScene } from './scenarioRuntime';
import { pickRunRandomSelections } from './engine';
import { CATEGORY_HISTORY_WINDOW, primaryScenarioCategory, RECENT_SCENARIO_WINDOW } from './scenarioSelection';
import { RISK_TIERS } from './riskClassification';
import { inventoryClass, ITEMS, STARTING_ITEMS } from './items';
import type { ItemCondition, PersistentItemState, TravelerContact, TravelerFavor } from './types';
import { LEGACY_CONTINUITY_MIGRATIONS, LEGACY_HISTORY_FROM_KNOWLEDGE_MIGRATIONS } from './travelerContinuity';
import { KNOWLEDGE_KEY_MIGRATIONS } from './knowledgeFacts';

const KEY = 'mirpworks.lets-go-shall-we.save.v1';
export const QA_SAVE_KEY = 'mirpworks.lets-go-shall-we.qa.v1';
export const EMPTY_SAVE: SaveData = { version: 1, bank: [], itemStates: {}, character: null, run: null };

/** Partial shape retained for pure storage fixtures; application storage always supplies both methods. */
export type SaveStorage = Partial<Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>>;

function supportsAuxiliaryKeys(storage: SaveStorage): boolean {
  const browserStorage = storage as Storage;
  return typeof browserStorage.key === 'function' && typeof browserStorage.length === 'number';
}

export type SaveIssueKind = 'MALFORMED' | 'INVALID' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED' | 'STORAGE_UNAVAILABLE' | 'CONFLICT' | 'BACKUP_FAILED' | 'WRITE_FAILED';

export class SaveLoadError extends Error {
  constructor(readonly kind: SaveIssueKind, message: string) { super(message); this.name = 'SaveLoadError'; }
}

export class SaveWriteError extends Error {
  constructor(readonly kind: SaveIssueKind, message: string) { super(message); this.name = 'SaveWriteError'; }
}

export const BACKUP_FORMAT = 'lgsw-local-backup.v1';
export const SAVE_RECOVERY_FORMAT = 'lgsw-raw-recovery.v1';
export const SAVE_BACKUP_FORMAT_VERSION = 1;

export interface BackupSnapshot {
  format: typeof BACKUP_FORMAT;
  formatVersion: 1;
  game: 'lets-go-shall-we';
  namespace: 'production' | 'qa';
  saveVersion: 1;
  writtenAt: number;
  saveText: string;
  checksum: string;
}

export interface RawRecoveryEntry {
  capturedAt: number;
  failure: string;
  raw: string;
}

export interface RawRecoveryRecord extends RawRecoveryEntry {
  format: typeof SAVE_RECOVERY_FORMAT;
  formatVersion: 1;
  game: 'lets-go-shall-we';
  namespace: 'production' | 'qa';
  additional?: RawRecoveryEntry[];
}

export type BackupReadResult =
  | { status: 'MISSING' }
  | { status: 'VALID'; slot: 'latest' | 'prior'; raw: string; snapshot: BackupSnapshot; data: SaveData }
  | { status: 'INVALID'; raw: string | null };

export type SaveLoadResult =
  | { status: 'MISSING'; data: SaveData; raw: null; backup: BackupReadResult; priorBackup: BackupReadResult }
  | { status: 'VALID'; data: SaveData; raw: string; backup: BackupReadResult; priorBackup: BackupReadResult }
  | { status: 'MIGRATED'; data: SaveData; raw: string; backup: BackupReadResult; priorBackup: BackupReadResult }
  | { status: 'RECOVERABLE'; kind: 'MALFORMED' | 'INVALID' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED'; message: string; raw: string; backup: BackupReadResult; priorBackup: BackupReadResult }
  | { status: 'MALFORMED' | 'INVALID' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED'; message: string; raw: string; backup: BackupReadResult; priorBackup: BackupReadResult }
  | { status: 'STORAGE_UNAVAILABLE'; message: string; raw: null; backup: BackupReadResult; priorBackup: BackupReadResult };

export interface SaveWriteResult {
  raw: string;
  backup: 'CREATED' | 'NOT_NEEDED';
}

export interface SaveLockManager {
  request<T>(name: string, options: { mode: 'exclusive' }, callback: () => Promise<T> | T): Promise<T>;
}

export function backupStorageKey(key = KEY): string { return `${key}.backup.v1`; }
export function priorBackupStorageKey(key = KEY): string { return `${key}.backup-prior.v1`; }
export function rawRecoveryStorageKey(key = KEY): string { return `${key}.recovery-raw.v1`; }
export function saveNamespace(key = KEY): 'production' | 'qa' {
  if (key === QA_SAVE_KEY) return 'qa';
  if (key === KEY) return 'production';
  throw new SaveLoadError('INVALID', 'Unknown save namespace.');
}

interface NormalizedSave { data: SaveData; migrated: boolean }

function isRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function assertRequiredSaveStructure(value: unknown): asserts value is SaveData {
  if (!isRecord(value)) throw new SaveLoadError('INVALID', 'The save root is not an object.');
  if (value.version !== 1) {
    if (typeof value.version === 'number' && value.version > 1) throw new SaveLoadError('UNSUPPORTED_VERSION', 'This save was created by a newer save format.');
    throw new SaveLoadError('INVALID', 'The save format version is missing or invalid.');
  }
  if (!Array.isArray(value.bank) || !value.bank.every((entry: unknown) => typeof entry === 'string')) throw new SaveLoadError('INVALID', 'The Bank data is invalid.');
  if (value.itemStates !== undefined && !isRecord(value.itemStates)) throw new SaveLoadError('INVALID', 'The saved equipment condition data is invalid.');
  if (isRecord(value.itemStates)) for (const [itemId, rawState] of Object.entries(value.itemStates)) {
    const item = ITEMS[itemId];
    // Unknown equipment records may belong to a newer or retired catalog entry.
    // Keep them opaque rather than treating this build's catalog as authority to erase them.
    if (!item) continue;
    if (!item.carryable) continue;
    if (!isRecord(rawState)) throw new SaveLoadError('INVALID', `The saved condition for ${item.name} is invalid.`);
    if (rawState.condition !== undefined && !['NORMAL', 'DAMAGED', 'BROKEN'].includes(String(rawState.condition))) throw new SaveLoadError('INVALID', `The saved condition for ${item.name} is not recognized.`);
    if (rawState.upgrades !== undefined && (!Array.isArray(rawState.upgrades) || !rawState.upgrades.every((upgrade: unknown) => isRecord(upgrade) && typeof upgrade.id === 'string'))) throw new SaveLoadError('INVALID', `The saved upgrades for ${item.name} are invalid.`);
    if (rawState.provenance !== undefined && (!Array.isArray(rawState.provenance) || !rawState.provenance.every((entry: unknown) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', `The saved provenance for ${item.name} is invalid.`);
  }
  if (value.character !== null && !isRecord(value.character)) throw new SaveLoadError('INVALID', 'The Traveler record is invalid.');
  if (value.run !== null && !isRecord(value.run)) throw new SaveLoadError('INVALID', 'The active Adventure record is invalid.');

  const character = value.character as Record<string, unknown> | null;
  if (character) {
    if (typeof character.id !== 'string' || !character.id || typeof character.name !== 'string' || character.name.length > 200) throw new SaveLoadError('INVALID', 'The Traveler identity is invalid.');
    for (const field of ['health', 'maxHealth', 'money'] as const) {
      if (typeof character[field] !== 'number' || !Number.isFinite(character[field])) throw new SaveLoadError('INVALID', `The Traveler ${field} value is invalid.`);
    }
    if ((character.maxHealth as number) <= 0 || (character.health as number) < 0 || (character.health as number) > (character.maxHealth as number) || (character.money as number) < 0 || (character.adventuresCompleted !== undefined && (typeof character.adventuresCompleted !== 'number' || !Number.isFinite(character.adventuresCompleted) || character.adventuresCompleted < 0))) throw new SaveLoadError('INVALID', 'The Traveler values are outside the supported range.');
    for (const field of ['lore', 'knowledge', 'historyFlags'] as const) {
      if (character[field] !== undefined && (!Array.isArray(character[field]) || !(character[field] as unknown[]).every((entry) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', `The Traveler ${field} data is invalid.`);
    }
    for (const field of ['carriedItems', 'knowledgeKeys', 'quickExitEndingIds', 'scenarioCategoryHistory'] as const) {
      if (character[field] !== undefined && (!Array.isArray(character[field]) || !(character[field] as unknown[]).every((entry) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', `The Traveler ${field} data is invalid.`);
    }
    for (const field of ['contacts', 'favors', 'ownedAssets'] as const) {
      if (character[field] !== undefined && !Array.isArray(character[field])) throw new SaveLoadError('INVALID', `The Traveler ${field} data is invalid.`);
    }
    if (character.supplies !== undefined && !isRecord(character.supplies)) throw new SaveLoadError('INVALID', 'The Traveler supply data is invalid.');
    if (character.scenarioPlayCounts !== undefined && !isRecord(character.scenarioPlayCounts)) throw new SaveLoadError('INVALID', 'The Traveler Adventure history is invalid.');
    if (character.knowledgeSources !== undefined && !isRecord(character.knowledgeSources)) throw new SaveLoadError('INVALID', 'The Traveler Knowledge sources are invalid.');
  }

  const run = value.run as Record<string, unknown> | null;
  if (run) {
    if (typeof run.scenarioId !== 'string' || !run.scenarioId || typeof run.sceneId !== 'string' || !run.sceneId) throw new SaveLoadError('INVALID', 'The active Adventure identity is invalid.');
    if (!['active', 'success', 'death'].includes(String(run.status))) throw new SaveLoadError('INVALID', 'The active Adventure status is invalid.');
    for (const field of ['health', 'startedAt'] as const) if (typeof run[field] !== 'number' || !Number.isFinite(run[field])) throw new SaveLoadError('INVALID', `The active Adventure ${field} value is invalid.`);
    for (const field of ['inventory', 'acquiredThisRun'] as const) if (!Array.isArray(run[field]) || !(run[field] as unknown[]).every((entry) => typeof entry === 'string')) throw new SaveLoadError('INVALID', `The active Adventure ${field} data is invalid.`);
    if (run.flags !== undefined && (!Array.isArray(run.flags) || !run.flags.every((entry: unknown) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', 'The active Adventure flags are invalid.');
    if (run.rewardPendingItems !== undefined && (!Array.isArray(run.rewardPendingItems) || !run.rewardPendingItems.every((entry: unknown) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', 'The pending reward data is invalid.');
    if (run.rewardCarrySelection !== undefined && (!Array.isArray(run.rewardCarrySelection) || !run.rewardCarrySelection.every((entry: unknown) => typeof entry === 'string'))) throw new SaveLoadError('INVALID', 'The pending reward selection is invalid.');
    for (const field of ['rewardSelectionOpen', 'authoredEndingRecorded', 'completionCountRecorded', 'globalCompletionQueued'] as const) {
      if (run[field] !== undefined && typeof run[field] !== 'boolean') throw new SaveLoadError('INVALID', `The active Adventure ${field} marker is invalid.`);
    }
    if (run.message !== undefined && run.message !== null && typeof run.message !== 'string') throw new SaveLoadError('INVALID', 'The active Adventure message is invalid.');
    if (run.inventorySources !== undefined && !isRecord(run.inventorySources)) throw new SaveLoadError('INVALID', 'The Adventure equipment source data is invalid.');
    if (run.supplies !== undefined && !isRecord(run.supplies)) throw new SaveLoadError('INVALID', 'The Adventure supply data is invalid.');
  }
}

function checksum(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function backupEnvelope(raw: string, key: string): BackupSnapshot {
  return { format: BACKUP_FORMAT, formatVersion: 1, game: 'lets-go-shall-we', namespace: saveNamespace(key), saveVersion: 1, writtenAt: Date.now(), saveText: raw, checksum: checksum(raw) };
}

function readBackup(storage: SaveStorage, key: string, storageKey = backupStorageKey(key), slot: 'latest' | 'prior' = 'latest', requireResolvableRun = true): BackupReadResult {
  if (!storage.getItem || !supportsAuxiliaryKeys(storage)) return { status: 'MISSING' };
  const raw = storage.getItem(storageKey);
  if (raw === null) return { status: 'MISSING' };
  try {
    const snapshot = JSON.parse(raw) as BackupSnapshot;
    if (!isRecord(snapshot) || snapshot.format !== BACKUP_FORMAT || snapshot.formatVersion !== 1 || snapshot.game !== 'lets-go-shall-we' || snapshot.namespace !== saveNamespace(key) || snapshot.saveVersion !== 1 || !Number.isFinite(snapshot.writtenAt) || typeof snapshot.saveText !== 'string' || snapshot.checksum !== checksum(snapshot.saveText)) return { status: 'INVALID', raw };
    const decoded = normalizeSaveText(snapshot.saveText, requireResolvableRun);
    return { status: 'VALID', slot, raw, snapshot, data: decoded.data };
  } catch { return { status: 'INVALID', raw }; }
}

function normalizeSaveText(raw: string, requireResolvableRun = false): NormalizedSave {
  let value: unknown;
  try { value = JSON.parse(raw); }
  catch { throw new SaveLoadError('MALFORMED', 'The saved data is not complete JSON.'); }
  assertRequiredSaveStructure(value);
  try { return normalizeParsedSave(value, requireResolvableRun); }
  catch (error) {
    if (error instanceof SaveLoadError) throw error;
    throw new SaveLoadError('MIGRATION_FAILED', 'The saved data could not be safely normalized.');
  }
}

function normalizeParsedSave(value: SaveData, requireResolvableRun = false): NormalizedSave {
    const parsed = value;
    let migrated = false;
    if (!parsed.itemStates || typeof parsed.itemStates !== 'object' || Array.isArray(parsed.itemStates)) { parsed.itemStates = {}; migrated = true; }
    const validConditions: ItemCondition[] = ['NORMAL', 'DAMAGED', 'BROKEN'];
    for (const [itemId, rawState] of Object.entries(parsed.itemStates)) {
      const item = ITEMS[itemId];
      if (!item) continue;
      if (!item.carryable || !rawState || typeof rawState !== 'object') { delete parsed.itemStates[itemId]; migrated = true; continue; }
      const allowed = new Set(item.upgrades?.map(({ id }) => id) ?? []);
      const upgrades = (Array.isArray(rawState.upgrades) ? rawState.upgrades : []).filter((upgrade, index, all) => upgrade && allowed.has(upgrade.id) && all.findIndex((candidate) => candidate?.id === upgrade.id) === index).slice(0, item.maxUpgrades ?? 2);
      const normalized: PersistentItemState = {
        condition: validConditions.includes(rawState.condition) ? rawState.condition : 'NORMAL',
        upgrades,
        provenance: [...new Set(Array.isArray(rawState.provenance) ? rawState.provenance.filter((entry): entry is string => typeof entry === 'string') : [])],
      };
      if (JSON.stringify(normalized) !== JSON.stringify(rawState)) migrated = true;
      parsed.itemStates[itemId] = normalized;
    }
    if (parsed.character) {
      if (!Array.isArray(parsed.character.knowledge)) { parsed.character.knowledge = []; migrated = true; }
      parsed.character.historyFlags ??= [];
      for (const migration of LEGACY_HISTORY_FROM_KNOWLEDGE_MIGRATIONS) if (parsed.character.knowledge.includes(migration.knowledgeText) && !parsed.character.historyFlags.includes(migration.historyFlag)) {
        parsed.character.historyFlags.push(migration.historyFlag);
        migrated = true;
      }
      if (!Array.isArray(parsed.character.knowledgeKeys)) { parsed.character.knowledgeKeys = []; migrated = true; }
      const knowledgeKeys = new Set(parsed.character.knowledgeKeys.filter((id): id is string => typeof id === 'string'));
      for (const fact of KNOWLEDGE_KEY_MIGRATIONS) if (parsed.character.knowledge.includes(fact.text)) knowledgeKeys.add(fact.id);
      const migratedKnowledgeKeys = [...knowledgeKeys];
      if (JSON.stringify(migratedKnowledgeKeys) !== JSON.stringify(parsed.character.knowledgeKeys)) migrated = true;
      parsed.character.knowledgeKeys = migratedKnowledgeKeys;
      const knownKnowledgeIds = new Set(KNOWLEDGE_KEY_MIGRATIONS.map(({ id }) => id));
      const rawKnowledgeSources = parsed.character.knowledgeSources;
      const knowledgeSources: Record<string, string[]> = {};
      if (rawKnowledgeSources && typeof rawKnowledgeSources === 'object' && !Array.isArray(rawKnowledgeSources)) {
        for (const [id, sources] of Object.entries(rawKnowledgeSources)) {
          if (!knownKnowledgeIds.has(id) || !Array.isArray(sources)) continue;
          const normalized = [...new Set(sources.filter((source): source is string => typeof source === 'string' && !!source.trim()))];
          if (normalized.length) knowledgeSources[id] = normalized;
        }
      }
      if (rawKnowledgeSources !== undefined && JSON.stringify(knowledgeSources) !== JSON.stringify(rawKnowledgeSources)) migrated = true;
      if (rawKnowledgeSources !== undefined || Object.keys(knowledgeSources).length) parsed.character.knowledgeSources = knowledgeSources;
      if (!Array.isArray(parsed.character.contacts)) { parsed.character.contacts = []; migrated = true; }
      else {
        const contacts = parsed.character.contacts.filter((entry): entry is TravelerContact => !!entry && typeof entry.id === 'string' && !!entry.id && typeof entry.name === 'string' && typeof entry.role === 'string' && typeof entry.sourceScenarioId === 'string')
          .map(({ id, name, role, sourceScenarioId, notes }) => ({ id, name, role, sourceScenarioId, ...(typeof notes === 'string' ? { notes } : {}) }))
          .filter((entry, index, all) => all.findIndex((candidate) => candidate.id === entry.id) === index);
        if (JSON.stringify(contacts) !== JSON.stringify(parsed.character.contacts)) migrated = true;
        parsed.character.contacts = contacts;
      }
      if (!Array.isArray(parsed.character.favors)) { parsed.character.favors = []; migrated = true; }
      else {
        const favors = parsed.character.favors.filter((entry): entry is TravelerFavor => !!entry && typeof entry.id === 'string' && !!entry.id && typeof entry.description === 'string' && typeof entry.sourceScenarioId === 'string' && ['available', 'consumed'].includes(entry.status))
          .map(({ id, contactId, description, sourceScenarioId, status }) => ({ id, ...(typeof contactId === 'string' ? { contactId } : {}), description, sourceScenarioId, status }))
          .filter((entry, index, all) => all.findIndex((candidate) => candidate.id === entry.id) === index);
        if (JSON.stringify(favors) !== JSON.stringify(parsed.character.favors)) migrated = true;
        parsed.character.favors = favors;
      }
      for (const migration of LEGACY_CONTINUITY_MIGRATIONS) if (parsed.character.historyFlags.includes(migration.historyFlag)) {
        if (!parsed.character.contacts.some(({ id }) => id === migration.contact.id)) {
          parsed.character.contacts.push(structuredClone(migration.contact));
          migrated = true;
        }
        if ('favor' in migration && migration.favor && !parsed.character.favors.some(({ id }) => id === migration.favor.id)) {
          parsed.character.favors.push(structuredClone(migration.favor));
          migrated = true;
        }
      }
      if (!Array.isArray(parsed.character.ownedAssets)) { parsed.character.ownedAssets = []; migrated = true; }
      if (!parsed.character.supplies || typeof parsed.character.supplies !== 'object' || Array.isArray(parsed.character.supplies)) { parsed.character.supplies = {}; migrated = true; }
      else for (const [id, quantity] of Object.entries(parsed.character.supplies)) {
        if (inventoryClass(id) === 'SUPPLY' && (!Number.isInteger(quantity) || quantity < 0 || quantity > (ITEMS[id]?.stackLimit ?? 0))) { delete parsed.character.supplies[id]; migrated = true; }
        else if (inventoryClass(id) === 'SUPPLY' && quantity === 0) { delete parsed.character.supplies[id]; migrated = true; }
      }
      if (!Number.isFinite(parsed.character.adventuresCompleted)) { parsed.character.adventuresCompleted = 0; migrated = true; }
      if (!Array.isArray(parsed.character.quickExitEndingIds)) { parsed.character.quickExitEndingIds = []; migrated = true; }
      else {
        const endings = [...new Set(parsed.character.quickExitEndingIds.filter((id): id is string => typeof id === 'string' && id.length > 0))];
        if (JSON.stringify(endings) !== JSON.stringify(parsed.character.quickExitEndingIds)) migrated = true;
        parsed.character.quickExitEndingIds = endings;
      }
      const quickExitRemainder = Math.max(0, Math.min(2, Math.floor(Number.isFinite(parsed.character.quickExitCreditRemainder) ? parsed.character.quickExitCreditRemainder! : 0))) as 0 | 1 | 2;
      if (parsed.character.quickExitCreditRemainder !== quickExitRemainder) migrated = true;
      parsed.character.quickExitCreditRemainder = quickExitRemainder;
      if (!Array.isArray(parsed.character.scenarioCategoryHistory)) {
        const activeScenario = parsed.run?.status === 'active' && !parsed.run.qaMode ? getScenarioMetadata(parsed.run.scenarioId) : undefined;
        parsed.character.scenarioCategoryHistory = activeScenario ? [primaryScenarioCategory(activeScenario)] : [];
        migrated = true;
      }
      else {
        const categories = parsed.character.scenarioCategoryHistory.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0).slice(0, CATEGORY_HISTORY_WINDOW);
        if (JSON.stringify(categories) !== JSON.stringify(parsed.character.scenarioCategoryHistory)) migrated = true;
        parsed.character.scenarioCategoryHistory = categories;
      }
      if (!parsed.character.scenarioPlayCounts || typeof parsed.character.scenarioPlayCounts !== 'object' || Array.isArray(parsed.character.scenarioPlayCounts)) { parsed.character.scenarioPlayCounts = {}; migrated = true; }
      else for (const [id, count] of Object.entries(parsed.character.scenarioPlayCounts)) {
        if (!Number.isInteger(count) || count < 0) { delete parsed.character.scenarioPlayCounts[id]; migrated = true; }
      }
      const carriedItems = [...new Set([...(Array.isArray(parsed.character.carriedItems) ? parsed.character.carriedItems.filter((id): id is string => typeof id === 'string') : []), ...(parsed.character.carriedItem ? [parsed.character.carriedItem] : [])])];
      if (JSON.stringify(carriedItems) !== JSON.stringify(parsed.character.carriedItems ?? [])) migrated = true;
      parsed.character.carriedItems = carriedItems;
      parsed.character.carriedItem = carriedItems[0] ?? null;
    }
    if (parsed.run) {
      if (!parsed.run.runId) {
        parsed.run.runId = crypto.randomUUID();
        migrated = true;
      }
      // Pre-clock active saves resume at a safe zero; real-world elapsed time never counts.
      parsed.run.elapsedMinutes = Number.isFinite(parsed.run.elapsedMinutes) ? Math.max(0, Math.floor(parsed.run.elapsedMinutes!)) : 0;
      if (!parsed.run.supplies || typeof parsed.run.supplies !== 'object' || Array.isArray(parsed.run.supplies)) { parsed.run.supplies = structuredClone(parsed.character?.supplies ?? {}); migrated = true; }
      if (!parsed.run.startingSupplies || typeof parsed.run.startingSupplies !== 'object' || Array.isArray(parsed.run.startingSupplies)) { parsed.run.startingSupplies = structuredClone(parsed.run.supplies); migrated = true; }
      parsed.run.visitedSceneIds ??= [parsed.run.sceneId];
      parsed.run.flags ??= [];
      if (!Array.isArray(parsed.run.startingCarriedItems)) { parsed.run.startingCarriedItems = parsed.character ? [...new Set([...(parsed.character.carriedItems ?? []), ...(parsed.character.carriedItem ? [parsed.character.carriedItem] : [])])] : []; migrated = true; }
      if (!parsed.run.startingItemStates || typeof parsed.run.startingItemStates !== 'object') {
        const tracked = [...new Set([...STARTING_ITEMS, ...(parsed.run.startingCarriedItems ?? [])])];
        parsed.run.startingItemStates = Object.fromEntries(tracked.map((id) => [id, structuredClone(parsed.itemStates?.[id] ?? { condition: 'NORMAL', upgrades: [], provenance: [] })]));
        migrated = true;
      }
      if (!Number.isFinite(parsed.run.startingMoney)) { parsed.run.startingMoney = parsed.character?.money ?? 0; migrated = true; }
      if (!parsed.run.inventorySources || typeof parsed.run.inventorySources !== 'object') {
        const carried = new Set(parsed.run.startingCarriedItems);
        parsed.run.inventorySources = Object.fromEntries((parsed.run.inventory ?? []).map((id) => [id, carried.has(id) ? 'carried' : ['smallKnife', 'lantern'].includes(id) ? 'starting' : 'temporary']));
        migrated = true;
      }
      if (parsed.run.status !== 'active' && parsed.run.completionCountRecorded === undefined) {
        // Older versions already evaluated endings at the time; never award progression retroactively.
        parsed.run.completionCountRecorded = true;
        migrated = true;
      }
      if (parsed.run.status !== 'active' && parsed.run.authoredEndingRecorded === undefined) {
        // Legacy terminal saves already handled their ending/global queue; do not replay it during migration.
        parsed.run.authoredEndingRecorded = true;
        migrated = true;
      }
      const scenario = getScenarioMetadata(parsed.run.scenarioId);
      if (!parsed.run.riskTier && scenario) { parsed.run.riskTier = scenario.selectionRiskTier; migrated = true; }
      if (!Number.isFinite(parsed.run.qualifyingStoryTransitions)) {
        parsed.run.qualifyingStoryTransitions = scenario && Array.isArray(parsed.run.visitedSceneIds) && parsed.run.visitedSceneIds.length > 1
          ? parsed.run.visitedSceneIds.slice(1).filter((sceneId) => scenario.sceneIds.includes(sceneId) && !scenario.nonQualifyingSceneIds.includes(sceneId)).length
          : 0;
        migrated = true;
      }
      if (scenario?.saveVersion && (parsed.run.scenarioSaveVersion ?? 0) < scenario.saveVersion) {
        // Earlier versions named Silas in the opening, so an active legacy run
        // has already learned his identity even if it has not visited a new
        // identity-reveal scene. Keep that knowledge explicit for gated prose.
        const identityWasEstablished = new Set([
          'arrival', 'hostAccount', 'guestRegister', 'hostConfrontation', 'cellarEntry',
          'cellarIdentity', 'silasFree', 'quietEnding', 'partialEnding',
        ]);
        if (parsed.run.visitedSceneIds.some((sceneId) => identityWasEstablished.has(sceneId))) {
          parsed.run.flags = [...new Set([...parsed.run.flags, 'identifiedSilas'])];
        }
        if (parsed.run.visitedSceneIds.some((sceneId) => ['serviceHall', 'cellarClues', 'cellarEntry', 'cellarIdentity'].includes(sceneId))) {
          parsed.run.flags = [...new Set([...parsed.run.flags, 'knowsCellar'])];
        }
        if (parsed.run.scenarioId === 'medium-knows-too-much' && parsed.run.visitedSceneIds.includes('mediumClaim')) {
          parsed.run.flags = [...new Set([...parsed.run.flags, 'mediumPaidForReading'])];
          if (parsed.run.visitedSceneIds.includes('mediumConfront')) {
            // Legacy text promised a refund on confrontation, but the old route never granted the coin.
            parsed.character!.money += 1;
          }
        }
        if (parsed.run.scenarioId === 'hush-now') {
          const oldScene = parsed.run.sceneId;
          const oldRescueScenes = new Set(['personFound', 'braceStrain', 'neighborRescue', 'neighborLiftsNell', 'animalsHeldForLift', 'braceStrainWithHelp']);
          const oldAfterRescueScenes = new Set(['reunited', 'heiferBreaksAway', 'neighborHeiferSearch', 'rewardOffer']);
          parsed.run.sceneId = oldRescueScenes.has(oldScene)
            ? 'legacyRescue'
            : oldAfterRescueScenes.has(oldScene) ? 'legacyAfterRescue' : 'legacyResume';
          parsed.run.visitedSceneIds = [...new Set([...parsed.run.visitedSceneIds, parsed.run.sceneId])];
          // These names were already established in every earlier Hush Now version.
          parsed.run.randomSelections = { ...(parsed.run.randomSelections ?? {}), farmOwner: 'Mara', farmChild: 'Ben', farmhand: 'Nell' };
          parsed.run.message = 'Your earlier Hush Now choices and discoveries are preserved. Continue from this brief transition.';
        }
        parsed.run.scenarioSaveVersion = scenario.saveVersion;
        migrated = true;
      }
      if (scenario?.runRandomSelections?.length && !parsed.run.randomSelections) {
        parsed.run.randomSelections = pickRunRandomSelections(scenario);
        migrated = true;
      }
      if (parsed.run.status === 'active' && parsed.run.scenarioId === 'broken-bell' && scenario && !hasScenarioScene(parsed.run.scenarioId, parsed.run.sceneId)) {
        parsed.run.sceneId = 'legacyResume';
        parsed.run.visitedSceneIds = [...new Set([...parsed.run.visitedSceneIds, 'legacyResume'])];
        parsed.run.message = 'Your earlier search is preserved. Continue from the passage below the chapel.';
      }
      if (parsed.run.scenarioId === 'broken-bell' && parsed.run.visitedSceneIds.includes('priestAfterHound')) {
        parsed.run.flags = [...new Set([...parsed.run.flags, 'foundPriest'])];
      }
    }
    parsed.mostRecentScenarioId ??= null;
    parsed.recentScenarioIds = [...new Set(Array.isArray(parsed.recentScenarioIds) ? parsed.recentScenarioIds.filter((id): id is string => typeof id === 'string') : parsed.run?.qaMode ? [] : parsed.mostRecentScenarioId ? [parsed.mostRecentScenarioId] : [])].slice(0, RECENT_SCENARIO_WINDOW);
    if (parsed.recentRiskHistory !== undefined) {
      const history = (Array.isArray(parsed.recentRiskHistory) ? parsed.recentRiskHistory : []).filter((entry) => entry && typeof entry.scenarioId === 'string' && RISK_TIERS.includes(entry.tier)).slice(0, 8);
      if (JSON.stringify(history) !== JSON.stringify(parsed.recentRiskHistory)) migrated = true;
      parsed.recentRiskHistory = history;
    }
    if (Array.isArray(parsed.recentEasterEggIds)) parsed.recentEasterEggIds = [...new Set(parsed.recentEasterEggIds.filter((id): id is string => typeof id === 'string'))].slice(0, 6);
    if (requireResolvableRun && parsed.run && parsed.run.status !== 'death') {
      const scenario = getScenarioMetadata(parsed.run.scenarioId);
      if (!scenario || !hasScenarioScene(parsed.run.scenarioId, parsed.run.sceneId)) throw new SaveLoadError('INVALID', 'The active Adventure or scene is not available in this build. The original save was preserved.');
    }
    return { data: parsed, migrated };
}

function resolveStorage(storage?: SaveStorage): SaveStorage | null {
  if (storage) return storage;
  try { return globalThis.localStorage; } catch { return null; }
}

function resultForExistingRaw(raw: string, backup: BackupReadResult, priorBackup: BackupReadResult, requireResolvableRun = true): SaveLoadResult {
  let normalized: NormalizedSave;
  try { normalized = normalizeSaveText(raw, requireResolvableRun); }
  catch (error) {
    const issue = error instanceof SaveLoadError ? error : new SaveLoadError('MIGRATION_FAILED', 'The saved data could not be safely normalized.');
    return backup.status === 'VALID' || priorBackup.status === 'VALID'
      ? { status: 'RECOVERABLE', kind: issue.kind as 'MALFORMED' | 'INVALID' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED', message: issue.message, raw, backup, priorBackup }
      : { status: issue.kind as 'MALFORMED' | 'INVALID' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED', message: issue.message, raw, backup, priorBackup };
  }
  return { status: normalized.migrated ? 'MIGRATED' : 'VALID', data: normalized.data, raw, backup, priorBackup };
}

function readSaveResult(storage: SaveStorage | undefined, key: string, requireResolvableRun: boolean): SaveLoadResult {
  const adapter = resolveStorage(storage);
  if (!adapter) return { status: 'STORAGE_UNAVAILABLE', message: 'This browser does not allow access to local game storage.', raw: null, backup: { status: 'MISSING' }, priorBackup: { status: 'MISSING' } };
  if (!adapter.getItem) return { status: 'STORAGE_UNAVAILABLE', message: 'This browser could not read local game storage. The game has not replaced it.', raw: null, backup: { status: 'MISSING' }, priorBackup: { status: 'MISSING' } };
  let raw: string | null;
  try { raw = adapter.getItem(key); }
  catch {
    return { status: 'STORAGE_UNAVAILABLE', message: 'This browser could not read local game storage. The game has not replaced it.', raw: null, backup: { status: 'MISSING' }, priorBackup: { status: 'MISSING' } };
  }
  let backup: BackupReadResult;
  let priorBackup: BackupReadResult;
  try { backup = readBackup(adapter, key); }
  catch { backup = { status: 'INVALID', raw: null }; }
  try { priorBackup = readBackup(adapter, key, priorBackupStorageKey(key), 'prior'); }
  catch { priorBackup = { status: 'INVALID', raw: null }; }
  try {
    if (raw === null) return { status: 'MISSING', data: structuredClone(EMPTY_SAVE), raw: null, backup, priorBackup };
    return resultForExistingRaw(raw, backup, priorBackup, requireResolvableRun);
  } catch { return { status: 'STORAGE_UNAVAILABLE', message: 'This browser could not read local game storage. The game has not replaced it.', raw: null, backup, priorBackup }; }
}

export function loadSaveResult(storage?: SaveStorage, key = KEY): SaveLoadResult {
  return readSaveResult(storage, key, true);
}

export function validateSaveData(value: unknown, key = KEY): { data: SaveData; migrated: boolean } {
  assertRequiredSaveStructure(value);
  const normalized = normalizeParsedSave(structuredClone(value) as SaveData);
  if (normalized.data.run && normalized.data.run.status !== 'death') {
    const scenario = getScenarioMetadata(normalized.data.run.scenarioId);
    if (!scenario || !hasScenarioScene(normalized.data.run.scenarioId, normalized.data.run.sceneId)) throw new SaveLoadError('INVALID', 'The imported active Adventure or scene is not available in this build.');
  }
  saveNamespace(key);
  return normalized;
}

export function readRawRecovery(storage: SaveStorage | null, key = KEY): RawRecoveryRecord | null {
  if (!storage?.getItem) return null;
  let raw: string | null;
  try { raw = storage.getItem(rawRecoveryStorageKey(key)); } catch { return null; }
  if (raw === null) return null;
  try {
    const record = JSON.parse(raw) as RawRecoveryRecord;
    if (record.format !== SAVE_RECOVERY_FORMAT || record.formatVersion !== 1 || record.game !== 'lets-go-shall-we' || record.namespace !== saveNamespace(key) || typeof record.raw !== 'string' || typeof record.failure !== 'string' || !Number.isFinite(record.capturedAt) || (record.additional !== undefined && (!Array.isArray(record.additional) || record.additional.length > 7 || !record.additional.every((entry) => entry && typeof entry.raw === 'string' && typeof entry.failure === 'string' && Number.isFinite(entry.capturedAt))))) return null;
    return record;
  } catch { return null; }
}

function preserveRawRecovery(storage: SaveStorage, key: string, value: string, failure: string): void {
  if (!storage.getItem || !storage.setItem) throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage cannot preserve raw recovery data.');
  const recoveryKey = rawRecoveryStorageKey(key);
  let previous: string | null;
  try { previous = storage.getItem(recoveryKey); }
  catch { throw new SaveWriteError('STORAGE_UNAVAILABLE', 'The original recovery data could not be checked. Nothing was replaced.'); }
  let record: RawRecoveryRecord;
  if (previous === null) {
    record = { format: SAVE_RECOVERY_FORMAT, formatVersion: 1, game: 'lets-go-shall-we', namespace: saveNamespace(key), capturedAt: Date.now(), failure, raw: value };
  } else {
    const existing = readRawRecovery(storage, key);
    if (!existing) throw new SaveWriteError('BACKUP_FAILED', 'An earlier raw recovery record is unreadable. Export or resolve it before replacing any saved data.');
    if (existing.raw === value || existing.additional?.some((entry) => entry.raw === value)) return;
    if ((existing.additional?.length ?? 0) >= 7) throw new SaveWriteError('BACKUP_FAILED', 'The bounded raw recovery record is full. Export and resolve its contents before replacing saved data.');
    record = { ...existing, additional: [...(existing.additional ?? []), { capturedAt: Date.now(), failure, raw: value }] };
  }
  const encoded = JSON.stringify(record);
  try {
    storage.setItem(recoveryKey, encoded);
    if (storage.getItem(recoveryKey) !== encoded) throw new Error('Raw recovery copy did not verify.');
  } catch { throw new SaveWriteError('BACKUP_FAILED', 'The unreadable data could not be preserved. The primary save was left unchanged.'); }
}

export function loadSave(storage?: SaveStorage, key = KEY): SaveData {
  // The compatibility helper also serves engine tests that round-trip an
  // in-memory Scenario not included in the production registry. Application
  // startup uses loadSaveResult, which requires resolvable shipped identities.
  const result = readSaveResult(storage, key, false);
  if (result.status === 'MISSING' || result.status === 'VALID') return result.data;
  if (result.status === 'MIGRATED') {
    const adapter = resolveStorage(storage);
    if (adapter?.setItem) saveGame(result.data, adapter, key, result.raw);
    return result.data;
  }
  throw new SaveLoadError(result.status === 'RECOVERABLE' ? result.kind : result.status, result.message);
}

function verifyBackupWrite(storage: SaveStorage, key: string, previousRaw: string, rotatePrior = true): void {
  if (!storage.getItem || !storage.setItem) throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage cannot create a verified recovery copy. The save was not written.');
  const currentBackupRaw = storage.getItem(backupStorageKey(key));
  const currentBackup = readBackup(storage, key, backupStorageKey(key), 'latest', false);
  const priorKey = priorBackupStorageKey(key);
  const olderBackupRaw = rotatePrior ? storage.getItem(priorKey) : null;
  const olderBackup: BackupReadResult = rotatePrior ? readBackup(storage, key, priorKey, 'prior', false) : { status: 'MISSING' };

  if (currentBackupRaw !== null && currentBackup.status !== 'VALID') {
    if (currentBackup.status !== 'INVALID' || currentBackup.raw === null) throw new SaveWriteError('BACKUP_FAILED', 'An unreadable recovery snapshot could not be preserved. The current primary save was left unchanged.');
    preserveRawRecovery(storage, key, currentBackup.raw, 'unreadable-local-backup');
  }
  if (rotatePrior && olderBackupRaw !== null && olderBackup.status !== 'VALID') {
    if (olderBackup.status !== 'INVALID' || olderBackup.raw === null) throw new SaveWriteError('BACKUP_FAILED', 'An unreadable earlier snapshot could not be preserved. The current primary save was left unchanged.');
    preserveRawRecovery(storage, key, olderBackup.raw, 'unreadable-earlier-snapshot');
  }

  // Shift the previous known-good snapshot first. If a later write is interrupted,
  // the current primary and current backup still contain the same valid state.
  if (rotatePrior && currentBackup.status === 'VALID') {
    try {
      storage.setItem(priorKey, currentBackup.raw);
      if (storage.getItem(priorKey) !== currentBackup.raw) throw new Error('Earlier snapshot readback did not match.');
    } catch { throw new SaveWriteError('BACKUP_FAILED', 'An earlier recovery snapshot could not be verified. The primary save was not changed.'); }
  }

  const candidate = JSON.stringify(backupEnvelope(previousRaw, key));
  try {
    storage.setItem(backupStorageKey(key), candidate);
    if (storage.getItem(backupStorageKey(key)) !== candidate) throw new Error('Backup readback did not match.');
  } catch {
    throw new SaveWriteError('BACKUP_FAILED', 'A verified recovery copy could not be saved. The current primary save was left unchanged.');
  }
}

function writePrimary(state: SaveData, storage: SaveStorage, key: string, expectedRaw?: string | null, allowInvalidCurrent = false, rotatePrior = true): SaveWriteResult {
  let candidate: string;
  try {
    candidate = JSON.stringify(state);
    if (typeof candidate !== 'string') throw new Error('Save could not be serialized.');
    normalizeSaveText(candidate);
  } catch (error) {
    if (error instanceof SaveWriteError) throw error;
    throw new SaveWriteError('INVALID', 'The game could not validate the save it was about to write.');
  }

  if (!storage.setItem) throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage cannot save progress.');
  let currentRaw: string | null = null;
  if (storage.getItem) {
    try { currentRaw = storage.getItem(key); }
    catch { throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage is unavailable. The save was not written.'); }
  }
  if (expectedRaw !== undefined && currentRaw !== expectedRaw) throw new SaveWriteError('CONFLICT', 'The saved progress changed in another tab or session. This tab did not overwrite it.');

  let backup: SaveWriteResult['backup'] = 'NOT_NEEDED';
  if (currentRaw !== null && storage.getItem) {
    try { normalizeSaveText(currentRaw); }
    catch {
      if (!allowInvalidCurrent) throw new SaveWriteError('INVALID', 'The existing save is unreadable. Ordinary saving is blocked to protect the original data.');
    }
    if (!allowInvalidCurrent && supportsAuxiliaryKeys(storage)) {
      verifyBackupWrite(storage, key, currentRaw, rotatePrior);
      backup = 'CREATED';
    }
  }

  try {
    storage.setItem(key, candidate);
    if (storage.getItem && storage.getItem(key) !== candidate) throw new Error('Primary readback did not match.');
  } catch {
    throw new SaveWriteError('WRITE_FAILED', 'The save could not be verified after writing. The previous recoverable data was preserved.');
  }
  return { raw: candidate, backup };
}

export function saveGame(state: SaveData, storage?: SaveStorage, key = KEY, expectedRaw?: string | null): SaveWriteResult {
  const adapter = resolveStorage(storage);
  if (!adapter) throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage is unavailable.');
  return writePrimary(state, adapter, key, expectedRaw);
}

export function saveGameWithLock(state: SaveData, storage: SaveStorage | undefined, key: string, expectedRaw: string | null, lockManager?: SaveLockManager | null): Promise<SaveWriteResult> {
  const commit = () => saveGame(state, storage, key, expectedRaw);
  if (!lockManager || typeof lockManager.request !== 'function') return Promise.resolve().then(commit);
  return lockManager.request(`lgsw-save-${key}`, { mode: 'exclusive' }, commit);
}

export function installExplicitSaveWithLock(state: SaveData, storage: SaveStorage, key: string, expectedRaw: string | null, lockManager?: SaveLockManager | null, backupSourceSlot?: 'latest' | 'prior'): Promise<SaveWriteResult> {
  const commit = () => installExplicitSave(state, storage, key, expectedRaw, backupSourceSlot);
  if (!lockManager || typeof lockManager.request !== 'function') return Promise.resolve().then(commit);
  return lockManager.request(`lgsw-save-${key}`, { mode: 'exclusive' }, commit);
}

export function installExplicitSave(state: SaveData, storage: SaveStorage, key: string, expectedRaw: string | null, backupSourceSlot?: 'latest' | 'prior'): SaveWriteResult {
  if (!storage.getItem || !storage.setItem) throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage cannot safely replace progress.');
  let currentRaw: string | null;
  try { currentRaw = storage.getItem(key); }
  catch { throw new SaveWriteError('STORAGE_UNAVAILABLE', 'Local game storage is unavailable.'); }
  if (currentRaw !== expectedRaw) throw new SaveWriteError('CONFLICT', 'Saved progress changed before this replacement. Nothing was replaced.');
  if (currentRaw !== null) {
    let valid = true;
    try { normalizeSaveText(currentRaw); } catch { valid = false; }
    if (valid) return writePrimary(state, storage, key, expectedRaw, false, backupSourceSlot !== 'prior');
    if (!valid) {
      const recoveryKey = rawRecoveryStorageKey(key);
      let existingRaw: string | null;
      try { existingRaw = storage.getItem(recoveryKey); } catch { throw new SaveWriteError('STORAGE_UNAVAILABLE', 'The original recovery data could not be checked. Nothing was replaced.'); }
      if (existingRaw === null || readRawRecovery(storage, key)?.raw !== currentRaw) preserveRawRecovery(storage, key, currentRaw, 'explicit-replacement');
    }
  }
  return writePrimary(state, storage, key, expectedRaw, true);
}

export function loadQaSaveResult(storage?: SaveStorage): SaveLoadResult { return loadSaveResult(storage, QA_SAVE_KEY); }

export function loadQaSave(storage?: SaveStorage): SaveData {
  const result = readSaveResult(storage, QA_SAVE_KEY, false);
  if (result.status === 'MISSING' || result.status === 'VALID') return result.data;
  if (result.status === 'MIGRATED') {
    const adapter = resolveStorage(storage);
    if (adapter?.setItem) saveGame(result.data, adapter, QA_SAVE_KEY, result.raw);
    return result.data;
  }
  throw new SaveLoadError(result.status === 'RECOVERABLE' ? result.kind : result.status, result.message);
}

export function saveQaGame(state: SaveData, storage?: SaveStorage, expectedRaw?: string | null): SaveWriteResult {
  return saveGame(state, storage, QA_SAVE_KEY, expectedRaw);
}

export { KEY as SAVE_KEY };
