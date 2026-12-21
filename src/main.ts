import './styles.css';
import { addSupply, addUpgrade, breakItem, carryCapacity, choose, consumeSupply, depositCarried, discardBankItem, emptyBank, failCharacter, finishRewardResolution, forceQaEasterEgg, getCarriedGearItems, getCarriedItems, getCarriedRelics, itemCondition, itemState, meets, newCharacter, openRewardResolution, placeReward, RELIC_SOFT_CAPACITY, removeUpgrade, repairItem, resolveSuccessfulEndingProgress, retireCharacter, runText, sceneText, setCarriedItems, setItemCondition, setSupplyQuantity, startAdventure, SUPPLY_STACK_CAPACITY, timeStatus, withdrawBanked } from './engine';
import { inventoryClass, ITEMS } from './items';
import { BANK_CAPACITY, bankCapacityLabel, bankCapacityMessage, emptyBankConfirmationText } from './bank';
import { showLaunchSplash } from './launchSplash';
import { BUILD_IDENTITY } from './buildIdentity';
import { feedbackContext, renderUtilityFeatures } from './helpPanels';
import { normalizeFeedbackEndpoint, submitFeedback } from './feedback';
import { isQaMode, selectScenario, selectScenarioFromCandidates, simulateScenarioSelection } from './scenarioSelection';
import { getScenarioMetadata, loadAllScenarios, loadScenario, SCENARIO_INDEX } from './scenarioRuntime';
import type { Scenario } from './types';
import { attachLongPress, buildNormalModeUrl, buildQaEntryUrl, QA_BANNER_HOLD_MS } from './qaLongPress';
import { EMPTY_SAVE, installExplicitSaveWithLock, loadSaveResult, priorBackupStorageKey, QA_SAVE_KEY, readRawRecovery, SAVE_KEY, saveGameWithLock, type BackupReadResult, type RawRecoveryRecord, type SaveLockManager, type SaveStorage } from './storage';
import { createSaveExport, parseSaveExport, SAVE_EXPORT_LIMIT_BYTES, type ImportedSavePreview } from './saveBackup';
import type { SaveData } from './types';
import { formatGlobalTotal, normalizeCounterEndpoint, readGlobalTotal, submitGlobalCompletionWithRetry } from './completionCounter';
import { createHomeSceneRotation, HOME_SCENE_LAST_KEY, HOME_SCENES, homeSceneIndex, QA_HOME_SCENE_LAST_KEY, type HomeScene, type HomeSceneStorage } from './homeScenes';
import { EASTER_EGGS } from './easterEggs';
import { travelerMemoryPreview } from './travelerMemoryPresentation';
import { blurUtilityDialogControl } from './utilityDialogFocus';
import { endedTravelerMilestoneCopy, gearCapacityMilestoneCopy } from './progressionCopy';

const app = document.querySelector<HTMLDivElement>('#app')!;
// Keep the exact public build identity in the eager shell as well as the
// deferred QA panel. Release verification relies on the entry proving which
// source/tree produced it, even when QA code is loaded lazily.
app.dataset.buildSourceSha = BUILD_IDENTITY.sourceSha ?? '';
app.dataset.buildSourceTree = BUILD_IDENTITY.sourceTree ?? '';
const qaEnabled = isQaMode(window.location.search);
const assetBaseUrl = (import.meta as ImportMeta & { env: { BASE_URL: string } }).env.BASE_URL;
let SCENARIOS: Scenario[] = [];
let renderQaPanel: (enabled: boolean, state: SaveData, scenarios: Scenario[], items: typeof ITEMS, monthOverride?: number | null, counter?: ReturnType<typeof counterDiagnostics>) => string = () => '';
let filterQaScenarioList: typeof import('./qaPanel').filterQaScenarios = () => [];
let qaReady = !qaEnabled;
let qaInitializationError = '';
async function initializeQaContent(): Promise<void> {
  try {
    const [scenarios, qaPanel] = await Promise.all([loadAllScenarios(assetBaseUrl), import('./qaPanel')]);
    SCENARIOS = scenarios;
    renderQaPanel = qaPanel.renderQaPanel;
    filterQaScenarioList = qaPanel.filterQaScenarios;
    qaReady = true;
    qaInitializationError = '';
  } catch (error) {
    qaInitializationError = error instanceof Error ? error.message : 'The QA library could not be loaded.';
  }
}
const qaInitialization = qaEnabled ? initializeQaContent() : Promise.resolve();
const saveKey = qaEnabled ? QA_SAVE_KEY : SAVE_KEY;
const saveStorage: SaveStorage | null = (() => { try { return window.localStorage; } catch { return null; } })();
const startupLoad = loadSaveResult(saveStorage ?? undefined, saveKey);
type RecoveryPanel = { kind: string; message: string; raw: string | null; backup: BackupReadResult; priorBackup?: BackupReadResult; allowFresh: boolean; allowRestore: boolean; data?: SaveData };
function hasVerifiedBackup(backup: BackupReadResult, priorBackup?: BackupReadResult): boolean {
  return backup.status === 'VALID' || priorBackup?.status === 'VALID';
}
function loadedData(result: ReturnType<typeof loadSaveResult>): result is Extract<ReturnType<typeof loadSaveResult>, { data: SaveData }> {
  return result.status === 'MISSING' || result.status === 'VALID' || result.status === 'MIGRATED';
}
let state: SaveData = loadedData(startupLoad) ? startupLoad.data : structuredClone(EMPTY_SAVE);
let expectedRaw: string | null = startupLoad.status === 'MISSING' ? null : 'raw' in startupLoad ? startupLoad.raw : null;
let recoveryPanel: RecoveryPanel | null = loadedData(startupLoad) ? null : {
  kind: startupLoad.status === 'RECOVERABLE' ? startupLoad.kind : startupLoad.status,
  message: startupLoad.status === 'RECOVERABLE' || startupLoad.status === 'MALFORMED' || startupLoad.status === 'INVALID' || startupLoad.status === 'UNSUPPORTED_VERSION' || startupLoad.status === 'MIGRATION_FAILED' || startupLoad.status === 'STORAGE_UNAVAILABLE' ? startupLoad.message : 'Saved progress needs attention.',
  raw: 'raw' in startupLoad ? startupLoad.raw : null,
  backup: startupLoad.backup,
  priorBackup: startupLoad.priorBackup,
  allowFresh: (startupLoad.status === 'RECOVERABLE' || startupLoad.status === 'MALFORMED' || startupLoad.status === 'INVALID' || startupLoad.status === 'UNSUPPORTED_VERSION' || startupLoad.status === 'MIGRATION_FAILED') && 'raw' in startupLoad && startupLoad.raw !== null,
  allowRestore: hasVerifiedBackup(startupLoad.backup, startupLoad.priorBackup) && startupLoad.status !== 'STORAGE_UNAVAILABLE',
};
let startupMigrationPending = false;
if (startupLoad.status === 'MIGRATED' && saveStorage) {
  startupMigrationPending = true;
  recoveryPanel = { kind: 'MIGRATION_PENDING', message: 'Preparing this older save safely before opening it…', raw: startupLoad.raw, backup: startupLoad.backup, priorBackup: startupLoad.priorBackup, allowFresh: false, allowRestore: false, data: startupLoad.data };
}
let cleanupBannerQaEntry: (() => void) | null = null;
type GameScreen = 'home' | 'play' | 'bank' | 'retire';
let screen: GameScreen | 'saves' = 'home';
let saveToolsReturnTo: { screen: GameScreen } | null = null;
let contentLoadPending: { scenarioId: string; action: 'start' | 'continue' | 'startup' } | null = null;
let contentLoadError: { scenarioId: string; action: 'start' | 'continue' | 'startup'; message: string } | null = null;
const loadedScenarios = new Map<string, Scenario>();
if (qaEnabled) for (const scenario of SCENARIOS) loadedScenarios.set(scenario.id, scenario);
let inventoryOpen = false;
let successRewardsOpen = state.run?.status === 'success' && state.run.rewardSelectionOpen === true;
let pendingBankDestructive: { kind: 'item'; itemId: string } | { kind: 'empty' } | null = null;
let bankConfirmReturnSelector = '#back';
const homeSceneStorage: HomeSceneStorage = (() => {
  return saveStorage?.getItem && saveStorage.setItem
    ? { getItem: (key) => saveStorage.getItem!(key), setItem: (key, value) => saveStorage.setItem!(key, value) }
    : { getItem: () => null, setItem: () => undefined };
})();
const homeSceneStorageKey = qaEnabled ? QA_HOME_SCENE_LAST_KEY : HOME_SCENE_LAST_KEY;
const homeSceneRotation = createHomeSceneRotation(homeSceneStorage, homeSceneStorageKey, Math.random, state.run?.homeSceneId);
let activeHomeScene = homeSceneRotation.current;
const counterEndpoint = normalizeCounterEndpoint((import.meta as ImportMeta & { env: { VITE_GLOBAL_COMPLETION_COUNTER_URL?: string } }).env.VITE_GLOBAL_COMPLETION_COUNTER_URL);
const feedbackEndpoint = normalizeFeedbackEndpoint((import.meta as ImportMeta & { env: { VITE_FEEDBACK_ENDPOINT?: string } }).env.VITE_FEEDBACK_ENDPOINT);
let globalTotal: number | null = null;
let globalTotalRequested = false;
let completionFlushRunning = false;
let counterLastRequestResult = counterEndpoint ? 'Not requested' : 'Not configured';
let qaSelectionMonth: number | null = null;
let pendingWrites = 0;
let writeQueue: Promise<void> = Promise.resolve();
let pendingImport: ImportedSavePreview | null = null;
let saveNotice = '';
let recoveryActionPending = false;
let recoveryActionLabel = 'Saving progress…';
let lastRenderedViewKey = '';
let focusAfterPersist: { viewKey: string; id: string; tagName: string; dataset: Record<string, string> } | null = null;
function updateSavePendingOverlay(): void {
  const existing = document.querySelector<HTMLElement>('#save-pending-overlay');
  if (pendingWrites > 0 || recoveryActionPending) {
    app.setAttribute('aria-busy', 'true');
    app.inert = true;
    if (existing) return;
    const overlay = document.createElement('div');
    overlay.id = 'save-pending-overlay';
    overlay.className = 'save-pending-overlay';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.textContent = recoveryActionPending ? recoveryActionLabel : 'Saving progress…';
    document.body.append(overlay);
  } else {
    app.removeAttribute('aria-busy');
    app.inert = false;
    existing?.remove();
  }
}
function browserLockManager(): SaveLockManager | undefined {
  try { return navigator.locks as unknown as SaveLockManager | undefined; } catch { return undefined; }
}
function persist(): boolean {
  if (recoveryPanel || recoveryActionPending || !saveStorage) return false;
  const active = document.activeElement;
  if (active instanceof HTMLElement && app.contains(active)) {
    focusAfterPersist = { viewKey: lastRenderedViewKey, id: active.id, tagName: active.tagName, dataset: Object.fromEntries(Object.entries(active.dataset).filter(([, value]) => value !== undefined)) as Record<string, string> };
  }
  let snapshot: SaveData;
  try { snapshot = structuredClone(state); }
  catch { const latest = loadSaveResult(saveStorage, saveKey); recoveryPanel = { kind: 'WRITE_FAILED', message: 'Progress could not be prepared for saving. Your last stored save remains unchanged.', raw: expectedRaw, backup: latest.backup, priorBackup: latest.priorBackup, allowFresh: false, allowRestore: false, data: state }; render(); return false; }
  pendingWrites += 1;
  updateSavePendingOverlay();
  writeQueue = writeQueue.then(async () => {
    try {
      if (recoveryPanel || recoveryActionPending) return;
      const result = await saveGameWithLock(snapshot, saveStorage, saveKey, expectedRaw, browserLockManager());
      expectedRaw = result.raw;
    } catch (error) {
      const freshRead = loadSaveResult(saveStorage, saveKey);
      const message = error instanceof Error ? error.message : 'Progress could not be safely stored.';
      recoveryPanel = { kind: error instanceof Error && 'kind' in error ? String(error.kind) : 'WRITE_FAILED', message, raw: expectedRaw, backup: freshRead.backup, priorBackup: freshRead.priorBackup, allowFresh: false, allowRestore: false, data: state };
    } finally {
      pendingWrites -= 1;
      updateSavePendingOverlay();
      if (pendingWrites === 0) render();
    }
  });
  return true;
}
function itemName(id: string): string { return ITEMS[id]?.name ?? id; }
function itemStateLabel(id: string): string {
  const record = itemState(state, id);
  const condition = record.condition === 'NORMAL' ? 'Sound' : record.condition === 'DAMAGED' ? 'Damaged' : 'Broken';
  const upgrades = record.upgrades.map(({ id: upgradeId }) => ITEMS[id]?.upgrades?.find(({ id: candidateId }) => candidateId === upgradeId)?.name).filter((name): name is string => !!name);
  return [condition, ...upgrades].join(' · ');
}
function itemDescription(id: string): string {
  const provenance = itemState(state, id).provenance.at(-1);
  return `${ITEMS[id]?.description ?? ''} · ${itemStateLabel(id)}${provenance ? ` · ${provenance}` : ''}`;
}
function safeText(text: string): string { return text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!); }
function continuityMarkup(character: SaveData['character'], sectionClass = 'gear-group'): string {
  const contacts = character?.contacts ?? [];
  const favors = character?.favors ?? [];
  if (!contacts.length && !favors.length) return '';
  return `<section class="${sectionClass} traveler-connections"><h3>Contacts &amp; Favors</h3>${contacts.length ? `<div class="continuity-list"><strong>Contacts</strong>${contacts.map((contact) => `<article><strong>${safeText(contact.name)} · ${safeText(contact.role)}</strong>${contact.notes ? `<small>${safeText(contact.notes)}</small>` : ''}</article>`).join('')}</div>` : ''}${favors.length ? `<div class="continuity-list"><strong>Favors</strong>${favors.map((favor) => { const contact = contacts.find(({ id }) => id === favor.contactId); return `<article><strong>${safeText(favor.description)} · ${favor.status === 'available' ? 'Available' : 'Used'}</strong><small>${contact ? `From ${safeText(contact.name)} · ` : ''}${favor.status === 'available' ? 'A specific offer this Traveler may use once.' : 'This offer has been used.'}</small></article>`; }).join('')}</div>` : ''}</section>`;
}
function activeScenario() { return state.run ? loadedScenarios.get(state.run.scenarioId) : undefined; }
function requestScenarioContent(scenarioId: string, action: 'start' | 'continue' | 'startup'): void {
  if (contentLoadPending) return;
  contentLoadError = null;
  contentLoadPending = { scenarioId, action };
  render();
  void loadScenario(scenarioId, assetBaseUrl).then((scenario) => {
    if (!scenario) throw new Error('This Adventure is not present in the current release index.');
    if (recoveryPanel || (state.run?.scenarioId !== scenarioId && action !== 'start')) {
      contentLoadPending = null;
      return render();
    }
    loadedScenarios.clear();
    loadedScenarios.set(scenarioId, scenario);
    contentLoadPending = null;
    if (action === 'start') {
      if (state.run?.status === 'active') return render();
      state = startAdventure(state, scenario, Math.random, qaEnabled);
      if (state.run) state.run.homeSceneId = activeHomeScene.id;
      persist(); screen = 'play'; inventoryOpen = false; successRewardsOpen = false;
    } else if (action === 'continue') {
      screen = 'play';
    }
    render();
    if (!recoveryPanel) void flushPendingGlobalCompletions();
  }).catch((error: unknown) => {
    contentLoadPending = null;
    contentLoadError = {
      scenarioId,
      action,
      message: error instanceof Error ? error.message : 'Adventure content could not be loaded. Your progress has not changed.',
    };
    render();
  });
}
function startScenario(scenarioId: string): void {
  if (state.run?.status === 'active') return;
  requestScenarioContent(scenarioId, 'start');
}
function renderContentLoadScreen(): void {
  if (contentLoadPending) {
    app.innerHTML = `<main class="app-shell recovery-screen"><section class="resume-card" role="status" aria-live="polite"><div class="eyebrow">Opening the road</div><h1>Loading your Adventure</h1><p>The selected story is being checked for this release. Your saved progress will not change while it loads.</p><p>${safeText(getScenarioMetadata(contentLoadPending.scenarioId)?.title ?? 'Adventure content')}</p></section></main>`;
    const heading = app.querySelector<HTMLElement>('h1');
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    return;
  }
  if (!contentLoadError) return;
  const { scenarioId, action, message } = contentLoadError;
  const title = getScenarioMetadata(scenarioId)?.title ?? 'Your Adventure';
  app.innerHTML = `<main class="app-shell recovery-screen"><section class="resume-card" role="alert"><div class="eyebrow">Adventure content unavailable</div><h1>${safeText(title)} is still here</h1><p>${safeText(message)} The save remains intact, and this did not create a new Journey or change your selection.</p><div class="stack"><button class="primary" id="retry-adventure-content">Retry loading this Adventure</button></div></section></main>`;
  const heading = app.querySelector<HTMLElement>('h1');
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  document.querySelector<HTMLButtonElement>('#retry-adventure-content')?.addEventListener('click', () => requestScenarioContent(scenarioId, action));
}

function bindQaPanel(): void {
  if (qaEnabled && !qaReady) return;
  const search = document.querySelector<HTMLInputElement>('[data-qa-scenario-search]');
  if (search) {
    const container = document.querySelector<HTMLElement>('[data-qa-scenario-results]');
    const count = document.querySelector<HTMLElement>('[data-qa-scenario-count]');
    const empty = document.querySelector<HTMLElement>('[data-qa-search-empty]');
    const more = document.querySelector<HTMLButtonElement>('[data-qa-picker-more]');
    let shownPages = 1;
    const updateScenarioSearch = () => {
      const term = search.value.trim().toLocaleLowerCase();
      const matches = filterQaScenarioList(SCENARIOS, term);
      const visible = matches.slice(0, shownPages * 50);
      if (container) {
        container.replaceChildren(...visible.map((scenario) => {
          const entry = document.createElement('div');
          entry.dataset.qaPickerEntry = '';
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.qaStart = scenario.id;
          button.dataset.riskTier = getScenarioMetadata(scenario.id)?.selectionRiskTier ?? 'LOW';
          button.textContent = `Start ${scenario.title} · ${button.dataset.riskTier}`;
          button.addEventListener('click', () => startScenario(scenario.id));
          entry.append(button);
          return entry;
        }));
      }
      if (count) count.textContent = `${visible.length} of ${matches.length} matching · ${SCENARIOS.length} Adventures`;
      if (empty) empty.hidden = matches.length !== 0;
      if (more) {
        more.hidden = visible.length >= matches.length;
        more.textContent = `Show the next ${Math.min(50, matches.length - visible.length)} Adventures`;
      }
    };
    search.addEventListener('input', updateScenarioSearch);
    more?.addEventListener('click', () => { shownPages += 1; updateScenarioSearch(); });
    document.querySelector<HTMLButtonElement>('[data-qa-clear-search]')?.addEventListener('click', () => {
      search.value = '';
      shownPages = 1;
      updateScenarioSearch();
      search.focus();
    });
    updateScenarioSearch();
  }
  if (!qaEnabled) return;
  document.querySelectorAll<HTMLButtonElement>('[data-qa-simulate-selection]').forEach((button) => button.addEventListener('click', () => {
    const draws = Number(button.dataset.qaSimulateSelection) === 1000 ? 1000 : 100;
    const result = simulateScenarioSelection(SCENARIOS, state.recentScenarioIds ?? [], {
      adventuresCompleted: state.character?.adventuresCompleted ?? 0,
      recentRiskHistory: state.recentRiskHistory ?? [],
      categoryHistory: state.character?.scenarioCategoryHistory ?? [],
      scenarioPlayCounts: state.character?.scenarioPlayCounts ?? {},
      character: state.character,
      ...(qaSelectionMonth !== null ? { selectionMonth: qaSelectionMonth } : {}),
    }, draws);
    const output = document.querySelector<HTMLElement>('[data-qa-selection-simulation]');
    if (!output) return;
    output.textContent = JSON.stringify({ ...result, topScenarios: Object.entries(result.scenarioCounts).sort((a, b) => b[1] - a[1]).slice(0, 30) }, null, 2);
    output.hidden = false;
  }));
  document.querySelector<HTMLSelectElement>('[data-qa-season-month]')?.addEventListener('change', (event) => {
    const value = (event.currentTarget as HTMLSelectElement).value;
    qaSelectionMonth = value ? Number(value) : null;
    render();
  });
  document.querySelector<HTMLButtonElement>('[data-qa-diversity-report]')?.addEventListener('click', () => {
    void import('./scenarioDiversity').then(({ analyzeScenarioLibrary }) => {
      const audit = analyzeScenarioLibrary(SCENARIOS);
      const output = document.querySelector<HTMLElement>('[data-qa-diversity-output]');
      if (!output) return;
      output.textContent = JSON.stringify({
        classified: audit.classified, total: audit.total, distributions: audit.distributions,
        historicalReferenceCounts: audit.historicalReferenceCounts,
        similarityWarningCount: audit.similarityWarnings.length, exampleSimilarityWarnings: audit.similarityWarnings.slice(0, 40),
        duplicateStructuralPatternCount: audit.structuralWarnings.length, exampleStructuralWarnings: audit.structuralWarnings.slice(0, 40),
        rows: audit.rows,
      }, null, 2);
      output.hidden = false;
    });
  });
  document.querySelectorAll<HTMLButtonElement>('.qa-risk-launches [data-qa-start]').forEach((button) => button.addEventListener('click', () => startScenario(button.dataset.qaStart!)));
  document.querySelector('[data-qa-content-quality-report]')?.addEventListener('click', () => {
    void Promise.all([import('./contentQuality'), import('./scenarioDiversity')]).then(([qualityModule, diversityModule]) => {
    const quality = qualityModule.auditContentQuality(SCENARIOS);
    const diversity = diversityModule.analyzeScenarioLibrary(SCENARIOS);
    const output = document.querySelector<HTMLElement>('[data-qa-content-quality-output]');
    if (!output) return;
    output.textContent = JSON.stringify({ ...quality, relatedDiversity: { repeatedStructuralPatternCount: diversity.structuralWarnings.length, exampleStructuralWarnings: diversity.structuralWarnings.slice(0, 30) } }, null, 2);
    output.hidden = false;
    });
  });
  document.querySelector('[data-qa-clear-run]')?.addEventListener('click', () => { state.run = null; persist(); rotateHomeScene(); screen = 'home'; render(); });
  document.querySelector('[data-qa-force-easter-egg]')?.addEventListener('click', () => {
    const id = document.querySelector<HTMLSelectElement>('#qa-easter-egg')?.value;
    const egg = EASTER_EGGS.find((entry) => entry.id === id);
    if (!egg || !state.run?.qaMode) return;
    state = forceQaEasterEgg(state, egg); persist(); render();
  });
  document.querySelector('[data-qa-disable-easter-eggs]')?.addEventListener('click', () => {
    if (!state.run?.qaMode) return;
    state.run.qaEasterEggDisabled = true; persist(); render();
  });
  document.querySelector('[data-qa-enable-easter-eggs]')?.addEventListener('click', () => {
    if (!state.run?.qaMode) return;
    state.run.qaEasterEggDisabled = false; persist(); render();
  });
  document.querySelector('[data-qa-reset-character]')?.addEventListener('click', () => { state.character = null; state.run = null; persist(); rotateHomeScene(); screen = 'home'; render(); });
  document.querySelector('[data-qa-clear-save]')?.addEventListener('click', () => {
    if (!window.confirm('Clear the QA save, both local snapshots, and its raw recovery record? Production progress is kept separate.')) return;
    try {
      if (!saveStorage) throw new Error('Local storage is unavailable.');
      if (!saveStorage.removeItem) throw new Error('This browser does not allow removing the QA storage keys.');
      saveStorage.removeItem(QA_SAVE_KEY);
      saveStorage.removeItem(`${QA_SAVE_KEY}.backup.v1`);
      saveStorage.removeItem(priorBackupStorageKey(QA_SAVE_KEY));
      saveStorage.removeItem(`${QA_SAVE_KEY}.recovery-raw.v1`);
      state = structuredClone(EMPTY_SAVE); expectedRaw = null; rotateHomeScene(); screen = 'home'; render();
    } catch { saveNotice = 'QA data could not be cleared. No production data was touched.'; render(); }
  });
  document.querySelector('[data-qa-set-completions]')?.addEventListener('click', () => {
    const input = document.querySelector<HTMLInputElement>('#qa-completions');
    const count = Math.max(0, Math.floor(Number(input?.value ?? 0)));
    state.character ??= newCharacter();
    state.character.adventuresCompleted = Number.isFinite(count) ? count : 0;
    persist(); render();
  });
  document.querySelector('[data-qa-set-health]')?.addEventListener('click', () => {
    if (!state.run || !state.character) return;
    const input = document.querySelector<HTMLInputElement>('#qa-health');
    const health = Math.max(0, Math.min(state.character.maxHealth, Number(input?.value ?? 10)));
    state.run.health = health;
    if (health === 0) { state.run.status = 'death'; state.run.sceneId = '__death'; state.run.visitedSceneIds = [...new Set([...(state.run.visitedSceneIds ?? []), '__death'])]; }
    persist(); render();
  });
  document.querySelector('[data-qa-set-time]')?.addEventListener('click', () => {
    if (!state.run || state.run.status !== 'active') return;
    const input = document.querySelector<HTMLInputElement>('#qa-time');
    const elapsed = Number(input?.value ?? 0);
    state.run.elapsedMinutes = Number.isFinite(elapsed) ? Math.max(0, Math.floor(elapsed)) : 0;
    persist(); render();
  });
  document.querySelector('[data-qa-reset-time]')?.addEventListener('click', () => {
    if (!state.run || state.run.status !== 'active') return;
    state.run.elapsedMinutes = 0;
    persist(); render();
  });
  document.querySelector('[data-qa-add-item]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    if (!state.run || !itemId || !ITEMS[itemId]?.carryable) return;
    state.run.inventory = [...new Set([...state.run.inventory, itemId])];
    state.run.acquiredThisRun = [...new Set([...state.run.acquiredThisRun, itemId])];
    persist(); render();
  });
  document.querySelector('[data-qa-add-carried]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    if (!state.run || !state.character || !itemId || !ITEMS[itemId]?.carryable) return;
    const carried = getCarriedItems(state.character);
    if (carried.includes(itemId) || (inventoryClass(itemId) === 'GEAR' && getCarriedGearItems(state.character).length >= carryCapacity(state.character.adventuresCompleted))) return;
    setCarriedItems(state.character, [...carried, itemId]);
    state.run.inventory = [...new Set([...state.run.inventory, itemId])];
    state.run.acquiredThisRun = [...new Set([...state.run.acquiredThisRun, itemId])];
    persist(); render();
  });
  document.querySelector('[data-qa-set-item-condition]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    const condition = document.querySelector<HTMLSelectElement>('#qa-item-condition')?.value as 'NORMAL' | 'DAMAGED' | 'BROKEN' | undefined;
    if (!itemId || !condition) return;
    state = setItemCondition(state, itemId, condition); persist(); render();
  });
  document.querySelector('[data-qa-break-item]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    if (!itemId) return;
    state = breakItem(state, itemId); persist(); render();
  });
  document.querySelector('[data-qa-repair-item]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    if (!itemId) return;
    state = repairItem(state, itemId, 'QA repair'); persist(); render();
  });
  document.querySelector('[data-qa-add-upgrade]')?.addEventListener('click', () => {
    const choice = document.querySelector<HTMLSelectElement>('#qa-upgrade')?.value;
    if (!choice) return;
    const [itemId, upgradeId] = choice.split(':');
    state = addUpgrade(state, itemId, upgradeId, 'QA test'); persist(); render();
  });
  document.querySelector('[data-qa-remove-upgrade]')?.addEventListener('click', () => {
    const choice = document.querySelector<HTMLSelectElement>('#qa-upgrade')?.value;
    if (!choice) return;
    const [itemId, upgradeId] = choice.split(':');
    state = removeUpgrade(state, itemId, upgradeId); persist(); render();
  });
  document.querySelector('[data-qa-remove-carried]')?.addEventListener('click', () => {
    const itemId = document.querySelector<HTMLSelectElement>('#qa-item')?.value;
    if (!state.run || !state.character || !itemId || !getCarriedItems(state.character).includes(itemId)) return;
    setCarriedItems(state.character, getCarriedItems(state.character).filter((id) => id !== itemId));
    state.run.inventory = state.run.inventory.filter((id) => id !== itemId);
    state.run.acquiredThisRun = state.run.acquiredThisRun.filter((id) => id !== itemId);
    if (!state.bank.includes(itemId)) delete state.itemStates?.[itemId];
    persist(); render();
  });
  document.querySelector('[data-qa-set-gear-capacity]')?.addEventListener('click', () => {
    const capacity = Number(document.querySelector<HTMLSelectElement>('#qa-gear-capacity')?.value ?? 1);
    if (!state.character || ![1, 2, 3].includes(capacity)) return;
    state.character.adventuresCompleted = capacity === 1 ? Math.min(9, state.character.adventuresCompleted) : capacity === 2 ? Math.max(10, Math.min(19, state.character.adventuresCompleted)) : Math.max(20, state.character.adventuresCompleted);
    persist(); render();
  });
  document.querySelector('[data-qa-add-supply]')?.addEventListener('click', () => {
    const id = document.querySelector<HTMLSelectElement>('#qa-supply')?.value;
    const qty = Math.max(1, Math.floor(Number(document.querySelector<HTMLInputElement>('#qa-supply-quantity')?.value ?? 1)));
    if (!id || !state.character) return;
    state = addSupply(state, id, qty); persist(); render();
  });
  document.querySelector('[data-qa-set-supply]')?.addEventListener('click', () => {
    const id = document.querySelector<HTMLSelectElement>('#qa-supply')?.value;
    const qty = Math.max(0, Math.floor(Number(document.querySelector<HTMLInputElement>('#qa-supply-quantity')?.value ?? 0)));
    if (!id || !state.character) return;
    state = setSupplyQuantity(state, id, qty); persist(); render();
  });
  document.querySelector('[data-qa-consume-supply]')?.addEventListener('click', () => {
    const id = document.querySelector<HTMLSelectElement>('#qa-supply')?.value;
    const qty = Math.max(1, Math.floor(Number(document.querySelector<HTMLInputElement>('#qa-supply-quantity')?.value ?? 1)));
    if (!id || !state.character) return;
    state = consumeSupply(state, id, qty); persist(); render();
  });
}
function icon(name: 'bag' | 'bank' | 'heart' | 'coin'): string {
  const paths = {
    bag: '<path d="M7 8h10l1 11H6L7 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    bank: '<path d="m3 9 9-5 9 5"/><path d="M5 10v8m5-8v8m4-8v8m5-8v8M3 20h18"/>',
    heart: '<path d="M20.8 5.7c-1.8-2-4.9-2-6.8 0L12 8l-2-2.3c-1.9-2-5-2-6.8 0-1.7 1.9-1.6 4.9.2 6.7L12 21l8.6-8.6c1.8-1.8 1.9-4.8.2-6.7Z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m3-8.5h-4.5a2 2 0 0 0 0 4H14a2 2 0 0 1 0 4H9"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}

function shell(content: string, extra = '', style = ''): void {
  const previouslyFocused = document.activeElement instanceof HTMLElement && app.contains(document.activeElement) ? document.activeElement : null;
  const rememberedFocus = focusAfterPersist;
  const focusId = previouslyFocused?.id ?? '';
  const focusChoice = previouslyFocused?.dataset.choice ?? '';
  const viewKey = `${screen}|${state.run?.runId ?? 'home'}|${state.run?.status ?? ''}|${state.run?.scenarioId ?? ''}|${state.run?.sceneId ?? ''}|${successRewardsOpen ? 'reward' : 'story'}`;
  const priorViewKey = rememberedFocus?.viewKey || lastRenderedViewKey;
  const viewChanged = priorViewKey !== '' && priorViewKey !== viewKey;
  cleanupBannerQaEntry?.();
  cleanupBannerQaEntry = null;
  const qaModeBanner = qaEnabled ? '<div class="qa-mode-banner" role="status"><strong>QA MODE</strong><button type="button" data-exit-qa>Exit QA</button></div>' : '';
  app.innerHTML = `<main class="app-shell ${extra}"${style ? ` style="${style}"` : ''}>${qaModeBanner}${content}${renderQaPanel(qaEnabled, state, SCENARIOS, ITEMS, qaSelectionMonth, counterDiagnostics())}${renderUtilityFeatures(feedbackContext(state, SCENARIOS, qaEnabled, window.innerWidth))}<footer>${screen === 'saves' ? '' : '<button class="save-tools-link" type="button" id="open-save-tools">Save &amp; Recovery</button>'}<span>MIRPWORKS · v0.1</span><span>${pendingWrites ? 'Saving progress…' : 'Saved on this device'}</span></footer></main>`;
  lastRenderedViewKey = viewKey;
  if (viewChanged || previouslyFocused?.tagName === 'H1' || rememberedFocus?.tagName === 'H1') {
      const heading = app.querySelector<HTMLElement>('h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  } else if (previouslyFocused || rememberedFocus) {
    const rememberedId = rememberedFocus?.id ?? '';
    const restoreId = (focusId || rememberedId) === 'closeInventory' ? 'inventory' : focusId || rememberedId;
    let target = restoreId ? [...app.querySelectorAll<HTMLElement>('[id]')].find((element) => element.id === restoreId) : null;
    const dataset = previouslyFocused ? { ...previouslyFocused.dataset } : rememberedFocus?.dataset ?? {};
    if (!target && focusChoice) target = [...app.querySelectorAll<HTMLElement>('[data-choice]')].find((element) => element.dataset.choice === focusChoice) ?? null;
    if (!target && Object.keys(dataset).length) {
      target = [...app.querySelectorAll<HTMLElement>('[data-choice], [data-deposit], [data-bank-swap], [data-withdraw], [data-bank-discard], [data-retire-deposit], [data-qa-start]')]
        .find((element) => Object.entries(dataset).every(([key, value]) => element.dataset[key] === value)) ?? null;
    }
    target?.focus({ preventScroll: true });
  }
  if (!app.inert) focusAfterPersist = null;
  document.querySelector<HTMLButtonElement>('#open-save-tools')?.addEventListener('click', () => {
    if (screen === 'saves') return;
    saveToolsReturnTo = { screen };
    screen = 'saves';
    render();
  });
  document.querySelector<HTMLButtonElement>('[data-exit-qa]')?.addEventListener('click', () => {
    window.location.replace(buildNormalModeUrl(window.location.href));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-open-help]').forEach((button) => button.addEventListener('click', () => {
    const dialog = document.querySelector<HTMLDialogElement>(`#${button.dataset.openHelp}-dialog`);
    if (dialog && !dialog.open) dialog.showModal();
  }));
  document.querySelectorAll<HTMLDialogElement>('.utility-dialog').forEach((dialog) => {
    const releaseFocusedControl = () => {
      const active = document.activeElement;
      blurUtilityDialogControl(dialog, active instanceof HTMLElement ? active : null);
    };
    // Escape/cancel and native close paths should not leave a text control focused in a closed modal.
    dialog.addEventListener('cancel', releaseFocusedControl);
    dialog.addEventListener('close', releaseFocusedControl);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-close-help]').forEach((button) => button.addEventListener('click', () => {
    const dialog = button.closest<HTMLDialogElement>('dialog');
    if (!dialog) return;
    const active = document.activeElement;
    blurUtilityDialogControl(dialog, active instanceof HTMLElement ? active : null);
    dialog.close();
  }));
  document.querySelector<HTMLFormElement>('[data-feedback-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    if (!form.reportValidity() || form.dataset.sending === 'true') return;
    const status = form.querySelector<HTMLElement>('[data-feedback-status]');
    const submit = form.querySelector<HTMLButtonElement>('[data-feedback-submit]');
    const contextText = form.dataset.context ?? '{}';
    let context;
    try { context = JSON.parse(contextText); }
    catch { if (status) status.textContent = 'Feedback context was invalid. Please close and reopen the form.'; return; }
    const data = new FormData(form);
    const replyEmail = String(data.get('replyEmail') ?? '').trim();
    const payload = {
      category: String(data.get('category') ?? ''),
      message: String(data.get('message') ?? ''),
      ...(replyEmail ? { replyEmail } : {}),
      context,
      website: String(data.get('website') ?? ''),
    };
    form.dataset.sending = 'true';
    form.setAttribute('aria-busy', 'true');
    if (submit) { submit.disabled = true; submit.textContent = 'Sending…'; }
    if (status) status.textContent = 'Sending your feedback…';
    void submitFeedback(feedbackEndpoint, payload)
      .then(() => {
        if (status) status.textContent = 'Thanks — your feedback was sent.';
        form.dataset.sent = 'true';
        if (submit) submit.textContent = 'Sent';
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select').forEach((field) => { field.disabled = true; });
      })
      .catch((error: unknown) => {
        if (status) status.textContent = error instanceof Error ? error.message : 'We could not send that just now. Your message is still here; please try again.';
      })
      .finally(() => {
        form.dataset.sending = 'false';
        form.removeAttribute('aria-busy');
        if (submit && form.dataset.sent !== 'true') { submit.disabled = false; submit.textContent = 'Try again'; }
      });
  });
  bindQaPanel();
}

function bindBannerQaEntry(): void {
  if (qaEnabled) return;
  const banner = document.querySelector<HTMLElement>('.masthead');
  if (!banner) return;
  banner.style.setProperty('--qa-hold-duration', `${QA_BANNER_HOLD_MS}ms`);
  cleanupBannerQaEntry = attachLongPress(banner, {
    onProgressChange: (active) => {
      if (active) banner.dataset.qaHold = 'true';
      else delete banner.dataset.qaHold;
    },
    onActivate: () => window.location.assign(buildQaEntryUrl(window.location.href)),
  });
}

function homeSceneStyle(scene: HomeScene = activeHomeScene): string {
  return `--home-scene-art:url(${assetBaseUrl}home-scenes/${scene.file});--home-scene-position:${scene.focalPosition}`;
}

function activeRunHomeScene(): HomeScene {
  const run = state.run;
  const assigned = run && HOME_SCENES.find(({ id }) => id === run.homeSceneId);
  if (assigned) return assigned;
  if (run) {
    run.homeSceneId = activeHomeScene.id;
    persist();
  }
  return activeHomeScene;
}

function rotateHomeScene(): void {
  activeHomeScene = homeSceneRotation.enterHome();
}

function homeSceneQaControls(): string {
  if (!qaEnabled) return '';
  const index = homeSceneIndex(activeHomeScene.id);
  return `<section class="qa-home-scene" aria-label="QA home scene preview"><div><span class="eyebrow">QA · Home scene</span><strong>${safeText(activeHomeScene.name)}</strong><small>${index + 1} of ${HOME_SCENES.length} · ${safeText(activeHomeScene.description)}</small></div><div class="qa-home-scene-actions"><button type="button" data-home-scene-previous aria-label="Previous home scene">Previous</button><button type="button" data-home-scene-next aria-label="Next home scene">Next</button></div></section>`;
}

function bindHomeSceneQaControls(): void {
  if (!qaEnabled) return;
  const move = (direction: number) => {
    const index = (homeSceneIndex(activeHomeScene.id) + direction + HOME_SCENES.length) % HOME_SCENES.length;
    activeHomeScene = homeSceneRotation.preview(HOME_SCENES[index].id) ?? activeHomeScene;
    renderHome();
  };
  document.querySelector('[data-home-scene-previous]')?.addEventListener('click', () => move(-1));
  document.querySelector('[data-home-scene-next]')?.addEventListener('click', () => move(1));
}

function downloadLocalFile(filename: string, contents: string): void {
  const blob = new Blob([contents], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function saveFileTimestamp(): string {
  return new Date().toISOString().replaceAll(':', '-').replace(/\.\d{3}Z$/, 'Z');
}

function exportCurrentSave(data = state): void {
  const stamp = saveFileTimestamp();
  downloadLocalFile(`lets-go-shall-we-save-${stamp}.json`, createSaveExport(data, saveKey));
  saveNotice = 'A local backup file was prepared by your browser. It has not been sent anywhere.';
  if (!recoveryPanel) renderSaveManagement();
}

function exportRawSave(raw: string, failure: string): void {
  const record = { format: 'lgsw-raw-recovery.v1', formatVersion: 1, game: 'lets-go-shall-we', namespace: qaEnabled ? 'qa' : 'production', capturedAt: new Date().toISOString(), failure, raw };
  downloadLocalFile(`lets-go-shall-we-raw-recovery-${saveFileTimestamp()}.json`, JSON.stringify(record, null, 2));
}

function exportRawRecoveryRecord(record: RawRecoveryRecord): void {
  downloadLocalFile(`lets-go-shall-we-recovery-record-${saveFileTimestamp()}.json`, JSON.stringify(record, null, 2));
  saveNotice = 'The local recovery record was exported. Its raw entries are not validated playable saves.';
  if (!recoveryPanel) renderSaveManagement();
}

function bindImportControl(): void {
  const picker = document.querySelector<HTMLInputElement>('#save-import-file');
  let latestRead = 0;
  picker?.addEventListener('change', async () => {
    const read = ++latestRead;
    const file = picker.files?.[0];
    pendingImport = null;
    // An old snapshot must not remain confirmable while its replacement is read.
    document.querySelector('#confirm-save-import')?.closest('.save-preview')?.remove();
    picker.value = '';
    if (!file) { saveNotice = 'No file was selected. Your current save has not changed.'; render(); return; }
    if (file.size > SAVE_EXPORT_LIMIT_BYTES) { saveNotice = 'This file is larger than the 2 MB import limit. Your current save has not changed.'; render(); return; }
    // A re-render or exit detaches this binding. A newer selection supersedes it even on the same screen.
    const isCurrent = () => read === latestRead && picker.isConnected;
    try {
      const text = await file.text();
      if (!isCurrent()) return;
      pendingImport = parseSaveExport(text, saveKey);
      saveNotice = '';
    } catch (error) {
      if (!isCurrent()) return;
      saveNotice = error instanceof Error ? error.message : 'This backup could not be read. Your current save has not changed.';
    }
    render();
  });
  document.querySelector<HTMLButtonElement>('#cancel-save-import')?.addEventListener('click', () => {
    latestRead++;
    pendingImport = null; saveNotice = 'Import cancelled. Your current save has not changed.'; render();
  });
  document.querySelector<HTMLButtonElement>('#confirm-save-import')?.addEventListener('click', () => { void confirmImportedSave(); });
}

async function confirmImportedSave(): Promise<void> {
  const preview = pendingImport;
  if (!preview || !saveStorage || recoveryPanel?.kind === 'CONFLICT' || recoveryActionPending) return;
  const name = preview.data.character?.name ?? 'No active Traveler';
  const completions = preview.data.character?.adventuresCompleted ?? 0;
  const replaces = state.character ? `${state.character.name} (${state.character.adventuresCompleted} completed)` : 'the current local save';
  if (!window.confirm(`Import ${name} (${completions} completed) from ${preview.exportedAt}? This replaces ${replaces} with the selected snapshot. The current save will be kept as a local recovery copy where possible.`)) return;
  recoveryActionPending = true; recoveryActionLabel = 'Verifying and importing the selected backup…'; updateSavePendingOverlay();
  await writeQueue;
  try {
    const result = await installExplicitSaveWithLock(preview.data, saveStorage, saveKey, expectedRaw, browserLockManager());
    state = preview.data;
    expectedRaw = result.raw;
    recoveryPanel = null;
    pendingImport = null;
    saveNotice = 'Backup imported and verified in local storage.';
    successRewardsOpen = state.run?.status === 'success' && state.run.rewardSelectionOpen === true;
    screen = 'home';
  } catch (error) {
    saveNotice = error instanceof Error ? error.message : 'The backup was not installed. Your current save remains protected.';
    const current = loadSaveResult(saveStorage, saveKey);
    const kind = error instanceof Error && 'kind' in error ? String(error.kind) : 'WRITE_FAILED';
    recoveryPanel = { kind, message: saveNotice, raw: expectedRaw, backup: current.backup, priorBackup: current.priorBackup, allowFresh: false, allowRestore: kind !== 'CONFLICT' && hasVerifiedBackup(current.backup, current.priorBackup), data: state };
  } finally {
    recoveryActionPending = false; updateSavePendingOverlay();
  }
  render();
}

function recoveryMessage(): string {
  if (recoveryPanel?.kind === 'MIGRATION_PENDING') return recoveryPanel.message;
  if (recoveryPanel?.kind === 'CONFLICT') return 'This save changed in another tab or was removed while this page was open. This tab has stopped saving so it cannot replace the newer state.';
  if (recoveryPanel?.kind === 'STORAGE_UNAVAILABLE') return recoveryPanel.data
    ? 'This browser cannot currently verify or store the latest progress. The current session is only in memory and may be lost if this page closes; retry storage access or export the readable snapshot before leaving.'
    : 'This browser cannot currently read the game’s local storage. No new Traveler has been created.';
  if (recoveryPanel?.data) return `Saving stopped: ${recoveryPanel.message} Your last stored progress is still available for review.`;
  return `We couldn’t safely load your saved progress. ${recoveryPanel?.raw !== null ? 'The original stored value is still present and has not been replaced by recovery.' : 'The browser did not provide the stored value, so its contents could not be verified.'} ${recoveryPanel?.message ?? ''}`;
}

function renderRecovery(): void {
  const backupCandidates = [
    { slot: 'latest' as const, result: recoveryPanel?.backup },
    { slot: 'prior' as const, result: recoveryPanel?.priorBackup },
  ].filter((candidate): candidate is { slot: 'latest' | 'prior'; result: Extract<BackupReadResult, { status: 'VALID' }> } => candidate.result?.status === 'VALID');
  const backup = backupCandidates[0]?.result.data ?? null;
  const backupSummary = backupCandidates.length
    ? backupCandidates.map(({ slot, result }) => `<p class="save-preview"><strong>${slot === 'latest' ? 'Verified local snapshot' : 'Earlier verified snapshot'}</strong><br>${safeText(result.data.character?.name ?? 'No active Traveler')} · ${result.data.character?.adventuresCompleted ?? 0} completed · Bank ${result.data.bank.length}/5${result.data.run?.status === 'active' ? ' · active Adventure included' : result.data.run?.status === 'success' ? ' · pending ending/reward state included' : ''}</p>`).join('')
    : '<p class="save-note">No validated local recovery snapshot is available.</p>';
  const rawRecovery = readRawRecovery(saveStorage, saveKey);
  const rawToExport = recoveryPanel?.raw ?? rawRecovery?.raw ?? null;
  const importPreview = pendingImport ? `<section class="save-preview"><h2>Backup preview</h2><p>${safeText(pendingImport.data.character?.name ?? 'No active Traveler')} · ${pendingImport.data.character?.adventuresCompleted ?? 0} completed · Bank ${pendingImport.data.bank.length}/5 · ${pendingImport.data.run?.status === 'active' ? 'active Adventure' : pendingImport.data.run?.status === 'success' ? 'ending/reward in progress' : 'no active Adventure'}</p><button class="primary" id="confirm-save-import">Import this snapshot</button><button class="text-button" id="cancel-save-import">Cancel import</button></section>` : '';
  const importArea = !saveStorage || recoveryPanel?.kind === 'STORAGE_UNAVAILABLE'
    ? '<section class="save-import-area"><h2>Import unavailable</h2><p>Import is disabled until this browser can safely verify local storage. Retry storage access first; no file has been installed.</p></section>'
    : `<section class="save-import-area"><h2>Import a local backup</h2><p>A supported backup stays on this device. Choosing a file only previews it; it does not replace progress.</p><label class="file-picker-label" for="save-import-file">Choose backup file</label><input id="save-import-file" type="file" accept="application/json,.json" aria-label="Choose a Let’s Go, Shall We? backup file">${importPreview}${saveNotice ? `<p class="save-notice" role="status">${safeText(saveNotice)}</p>` : ''}</section>`;
  app.innerHTML = `<main class="app-shell recovery-screen"><section class="resume-card" role="alert"><div class="eyebrow">Local save protection</div><h1>Let’s take care of your journey.</h1><p>${safeText(recoveryMessage())}</p>${recoveryPanel?.kind === 'MIGRATION_PENDING' ? '<p role="status">A verified save update is in progress. This page will open when it finishes.</p>' : ''}${backupSummary}<div class="stack">${recoveryPanel?.kind === 'CONFLICT' ? '<button class="primary" id="reload-latest-save">Reload latest saved progress</button>' : '<button class="primary" id="retry-save-load">Try loading again</button>'}${recoveryPanel?.kind === 'MISSING_AFTER_CONFLICT' ? '<button class="danger-ghost" id="initialize-after-removal">Start with an empty save</button>' : ''}${recoveryPanel?.data && recoveryPanel.kind !== 'CONFLICT' && recoveryPanel.kind !== 'MIGRATION_PENDING' ? '<button id="retry-save-write">Try saving this readable snapshot again</button>' : ''}${recoveryPanel?.allowRestore && backup ? '<button id="restore-local-backup">Restore verified local snapshot</button>' : ''}${rawToExport !== null ? '<button id="export-raw-save">Export original stored data</button>' : ''}${rawRecovery ? '<button id="export-recovery-record">Export saved recovery record</button>' : ''}${recoveryPanel?.data ? '<button id="export-readable-save">Export the last readable snapshot</button>' : ''}${recoveryPanel?.allowFresh && saveStorage ? '<button class="danger-ghost" id="start-fresh-recovery">Start fresh after preserving this data</button>' : ''}</div>${importArea}<p class="fine-print">The game stores progress in this browser. Recovery cannot protect against all browser-data deletion or loss of this device. A downloaded backup file is yours to keep separately.</p></section></main>`;
  if (recoveryPanel?.allowRestore && backupCandidates.some(({ slot }) => slot === 'latest') && backupCandidates.some(({ slot }) => slot === 'prior')) {
    const button = document.createElement('button'); button.id = 'restore-prior-backup'; button.textContent = 'Restore earlier verified snapshot';
    document.querySelector('.recovery-screen .stack')?.append(button);
  }
  for (const candidate of [
    { id: 'export-corrupt-backup', label: 'Export unreadable local snapshot', result: recoveryPanel?.backup },
    { id: 'export-corrupt-prior-backup', label: 'Export unreadable earlier snapshot', result: recoveryPanel?.priorBackup },
  ]) if (candidate.result?.status === 'INVALID' && candidate.result.raw !== null) {
    const button = document.createElement('button'); button.id = candidate.id; button.textContent = candidate.label;
    document.querySelector('.recovery-screen .stack')?.append(button);
  }
  document.querySelector('#retry-save-load')?.addEventListener('click', () => { void reloadSavedState(); });
  document.querySelector('#reload-latest-save')?.addEventListener('click', () => { void reloadSavedState(); });
  document.querySelector('#retry-save-write')?.addEventListener('click', () => { if (!recoveryPanel?.data) return; state = recoveryPanel.data; recoveryPanel = null; persist(); render(); });
  document.querySelector('#export-raw-save')?.addEventListener('click', () => { if (rawToExport !== null) exportRawSave(rawToExport, recoveryPanel?.kind ?? rawRecovery?.failure ?? 'unreadable-save'); });
  document.querySelector('#export-corrupt-backup')?.addEventListener('click', () => { if (recoveryPanel?.backup.status === 'INVALID' && recoveryPanel.backup.raw !== null) exportRawSave(recoveryPanel.backup.raw, 'unreadable-local-backup'); });
  document.querySelector('#export-corrupt-prior-backup')?.addEventListener('click', () => { if (recoveryPanel?.priorBackup?.status === 'INVALID' && recoveryPanel.priorBackup.raw !== null) exportRawSave(recoveryPanel.priorBackup.raw, 'unreadable-earlier-snapshot'); });
  document.querySelector('#export-recovery-record')?.addEventListener('click', () => { if (rawRecovery) exportRawRecoveryRecord(rawRecovery); });
  document.querySelector('#export-readable-save')?.addEventListener('click', () => { if (recoveryPanel?.data) exportCurrentSave(recoveryPanel.data); });
  document.querySelector('#restore-local-backup')?.addEventListener('click', () => { void restoreLocalBackup(undefined, recoveryPanel?.kind === 'MISSING_AFTER_CONFLICT' ? null : expectedRaw); });
  document.querySelector('#restore-prior-backup')?.addEventListener('click', () => { if (recoveryPanel?.priorBackup?.status === 'VALID') void restoreLocalBackup(recoveryPanel.priorBackup, recoveryPanel.kind === 'MISSING_AFTER_CONFLICT' ? null : expectedRaw); });
  document.querySelector('#start-fresh-recovery')?.addEventListener('click', () => { void startFreshAfterRecovery(); });
  document.querySelector('#initialize-after-removal')?.addEventListener('click', () => { void initializeAfterExternalRemoval(); });
  bindImportControl();
}

async function reloadSavedState(): Promise<void> {
  if (!saveStorage) { saveNotice = 'Local storage is still unavailable. No data was changed.'; render(); return; }
  if (recoveryPanel?.kind === 'CONFLICT') {
    let currentRaw: string | null;
    try { currentRaw = saveStorage.getItem?.(saveKey) ?? null; }
    catch { saveNotice = 'Local storage is still unavailable. No data was changed.'; render(); return; }
    if (currentRaw === null) {
      const latestMissing = loadSaveResult(saveStorage, saveKey);
      expectedRaw = null;
      recoveryPanel = { kind: 'MISSING_AFTER_CONFLICT', message: 'This save was removed in another tab or by clearing browser data. A remaining local snapshot, if present, is shown separately and will not be restored automatically.', raw: null, backup: latestMissing.backup, priorBackup: latestMissing.priorBackup, allowFresh: false, allowRestore: hasVerifiedBackup(latestMissing.backup, latestMissing.priorBackup) };
      render(); return;
    }
  }
  const latest = loadSaveResult(saveStorage, saveKey);
  if (!loadedData(latest)) {
    recoveryPanel = { kind: latest.status === 'RECOVERABLE' ? latest.kind : latest.status, message: 'The latest stored data still needs recovery.', raw: 'raw' in latest ? latest.raw : null, backup: latest.backup, priorBackup: latest.priorBackup, allowFresh: (latest.status === 'RECOVERABLE' || latest.status === 'MALFORMED' || latest.status === 'INVALID' || latest.status === 'UNSUPPORTED_VERSION' || latest.status === 'MIGRATION_FAILED') && 'raw' in latest && latest.raw !== null, allowRestore: hasVerifiedBackup(latest.backup, latest.priorBackup) };
    saveNotice = latest.status === 'RECOVERABLE' || latest.status === 'MALFORMED' || latest.status === 'INVALID' || latest.status === 'UNSUPPORTED_VERSION' || latest.status === 'MIGRATION_FAILED' || latest.status === 'STORAGE_UNAVAILABLE' ? latest.message : '';
    render(); return;
  }
  if (latest.status === 'MIGRATED') {
    recoveryPanel = { kind: 'MIGRATION_PENDING', message: 'Preparing this older save safely before opening it…', raw: latest.raw, backup: latest.backup, priorBackup: latest.priorBackup, allowFresh: false, allowRestore: false, data: latest.data };
    render();
    try {
      const result = await saveGameWithLock(latest.data, saveStorage, saveKey, latest.raw, browserLockManager());
      state = latest.data; expectedRaw = result.raw; recoveryPanel = null;
    } catch (error) {
      recoveryPanel = { kind: 'MIGRATION_FAILED', message: error instanceof Error ? error.message : 'The save update could not be verified.', raw: latest.raw, backup: latest.backup, priorBackup: latest.priorBackup, allowFresh: false, allowRestore: hasVerifiedBackup(latest.backup, latest.priorBackup), data: latest.data };
    }
  } else {
    state = latest.data; expectedRaw = latest.raw; recoveryPanel = null;
  }
  saveNotice = ''; screen = 'home'; render();
}

async function restoreLocalBackup(selected?: Extract<BackupReadResult, { status: 'VALID' }>, expected = expectedRaw): Promise<void> {
  const panel = recoveryPanel;
  const backup = selected ?? (panel?.backup.status === 'VALID' ? panel.backup : panel?.priorBackup?.status === 'VALID' ? panel.priorBackup : null);
  if (!saveStorage || !backup || panel?.kind === 'CONFLICT' || recoveryActionPending) return;
  const warning = `Restore ${backup.data.character?.name ?? 'this saved state'} (${backup.data.character?.adventuresCompleted ?? 0} completed)? This replaces the current snapshot and may return to an earlier point in time.`;
  if (!window.confirm(warning)) return;
  recoveryActionPending = true; recoveryActionLabel = 'Restoring the selected local snapshot…'; updateSavePendingOverlay();
  try {
    await writeQueue;
    const result = await installExplicitSaveWithLock(backup.data, saveStorage, saveKey, expected, browserLockManager(), backup.slot);
    state = backup.data; expectedRaw = result.raw; recoveryPanel = null; pendingImport = null; successRewardsOpen = state.run?.status === 'success' && state.run.rewardSelectionOpen === true; screen = 'home'; saveNotice = 'Verified local snapshot restored.'; render();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The snapshot could not be restored. Existing recovery data remains available.';
    if (panel) recoveryPanel = { ...panel, message };
    else {
      const current = loadSaveResult(saveStorage, saveKey);
      const kind = error instanceof Error && 'kind' in error ? String(error.kind) : 'WRITE_FAILED';
      recoveryPanel = { kind, message, raw: expectedRaw, backup: current.backup, priorBackup: current.priorBackup, allowFresh: false, allowRestore: kind !== 'CONFLICT' && hasVerifiedBackup(current.backup, current.priorBackup), data: state };
    }
    render();
  } finally {
    recoveryActionPending = false; updateSavePendingOverlay();
  }
}

async function startFreshAfterRecovery(): Promise<void> {
  const panel = recoveryPanel;
  if (!saveStorage || !panel?.allowFresh || panel.raw === null || recoveryActionPending) return;
  if (!window.confirm('Start with an empty save? The unreadable value will first be preserved as a local raw-recovery record. If that preservation fails, the game will not replace it.')) return;
  recoveryActionPending = true; recoveryActionLabel = 'Preserving the original before starting fresh…'; updateSavePendingOverlay();
  try {
    const result = await installExplicitSaveWithLock(structuredClone(EMPTY_SAVE), saveStorage, saveKey, panel.raw, browserLockManager());
    state = structuredClone(EMPTY_SAVE); expectedRaw = result.raw; recoveryPanel = null; screen = 'home'; saveNotice = 'A fresh save is ready. The previous raw data remains available from Save & Recovery.'; render();
  } catch (error) {
    recoveryPanel = { ...panel, message: error instanceof Error ? error.message : 'The original save was not replaced.' };
    render();
  } finally {
    recoveryActionPending = false; updateSavePendingOverlay();
  }
}

async function initializeAfterExternalRemoval(): Promise<void> {
  if (!saveStorage || recoveryPanel?.kind !== 'MISSING_AFTER_CONFLICT' || recoveryActionPending) return;
  if (!window.confirm('The primary save is missing. Start with an empty save? Any remaining local snapshot stays available and will not be restored unless you choose it.')) return;
  recoveryActionPending = true; recoveryActionLabel = 'Starting with an empty local save…'; updateSavePendingOverlay();
  try {
    const result = await installExplicitSaveWithLock(structuredClone(EMPTY_SAVE), saveStorage, saveKey, null, browserLockManager());
    state = structuredClone(EMPTY_SAVE); expectedRaw = result.raw; recoveryPanel = null; screen = 'home'; render();
  } catch (error) {
    const panel = recoveryPanel;
    if (panel) recoveryPanel = { ...panel, message: error instanceof Error ? error.message : 'The new save could not be initialized.' };
    render();
  } finally {
    recoveryActionPending = false; updateSavePendingOverlay();
  }
}

function renderSaveManagement(): void {
  const rawRecord = readRawRecovery(saveStorage, saveKey);
  const latest = loadSaveResult(saveStorage ?? undefined, saveKey);
  const missingPrimaryBackup = latest.status === 'MISSING' && latest.backup.status === 'VALID' ? latest.backup : null;
  const restorableBackups = latest.status !== 'STORAGE_UNAVAILABLE'
    ? [latest.backup, latest.priorBackup].filter((entry): entry is Extract<BackupReadResult, { status: 'VALID' }> => entry.status === 'VALID')
    : [];
  const restorableBackup = restorableBackups[0] ?? null;
  const status = pendingWrites ? 'Save in progress…' : latest.status === 'STORAGE_UNAVAILABLE' ? 'This browser could not verify that the current session is durably saved.' : 'The current save is available locally.';
  const preview = pendingImport ? `<section class="save-preview"><h2>Backup preview</h2><p><strong>${safeText(pendingImport.data.character?.name ?? 'No active Traveler')}</strong> · ${pendingImport.data.character?.adventuresCompleted ?? 0} completed · Bank ${pendingImport.data.bank.length}/5 · ${pendingImport.data.run?.status === 'active' ? 'active Adventure included' : pendingImport.data.run?.status === 'success' ? 'pending reward state included' : 'no active Adventure'}</p><p class="fine-print">Exported ${safeText(pendingImport.exportedAt)}${pendingImport.migrated ? ' · supported legacy fields will be normalized' : ''}. Import replaces the whole save snapshot.</p><button class="primary" id="confirm-save-import">Import this snapshot</button><button class="text-button" id="cancel-save-import">Cancel import</button></section>` : '';
  shell(`<section class="resume-card save-management"><div class="eyebrow">Your journey, kept on this device</div><h1>Save &amp; Recovery</h1><p role="status">${status}</p><p>The game saves progress locally in this browser. Export a backup file if you want a copy outside browser storage. Importing an older file replaces this save with that earlier snapshot.</p><section class="save-preview"><h2>Current snapshot</h2><p><strong>${safeText(state.character?.name ?? 'No active Traveler')}</strong> · ${state.character?.adventuresCompleted ?? 0} completed · Bank ${state.bank.length}/5${state.run?.status === 'active' ? ' · active Adventure' : state.run?.status === 'success' ? ' · ending or reward decision in progress' : ''}</p><p class="fine-print">Exports include the Traveler, Bank, active Adventure, pending reward, possessions, condition, Knowledge, History, Lore, Contacts, Favors, money, and saved selection history. Decorative home-scene preference and local settings remain in this browser and are not included.</p></section>${restorableBackup ? `<section class="save-preview" role="status"><h2>${missingPrimaryBackup ? 'A local snapshot is available' : 'Previous verified snapshot'}</h2><p>${safeText(restorableBackup.data.character?.name ?? 'No active Traveler')} · ${restorableBackup.data.character?.adventuresCompleted ?? 0} completed · Bank ${restorableBackup.data.bank.length}/5${restorableBackup.data.run?.status === 'active' ? ' · active Adventure included' : restorableBackup.data.run?.status === 'success' ? ' · pending reward included' : ''}. This is a coherent earlier snapshot and will replace the current save only if you confirm.</p><button id="restore-missing-backup">Review and restore this snapshot</button></section>` : ''}<div class="stack"><button class="primary" id="export-save">Export Save</button></div><section class="save-import-area"><h2>Import Save</h2><p>Selecting a file previews its contents. No change is made until you confirm the replacement.</p><label class="file-picker-label" for="save-import-file">Choose backup file</label><input id="save-import-file" type="file" accept="application/json,.json" aria-label="Choose a Let’s Go, Shall We? backup file">${preview}${rawRecord ? `<p class="save-note">${(rawRecord.additional?.length ?? 0) + 1} unreadable original value(s) are preserved in local recovery storage. They are not validated playable saves.</p><button id="export-recovery-record">Export saved recovery record</button>` : ''}${saveNotice ? `<p class="save-notice" role="status">${safeText(saveNotice)}</p>` : ''}</section><button class="text-button" id="back-to-game">Return to game</button></section>`, 'centered save-management-screen');
  if (restorableBackups.length > 1) {
    const section = document.createElement('section');
    section.className = 'save-preview';
    const title = document.createElement('h2'); title.textContent = 'Earlier verified snapshot';
    const data = restorableBackups[1].data;
    const description = document.createElement('p');
    description.textContent = `${data.character?.name ?? 'No active Traveler'} · ${data.character?.adventuresCompleted ?? 0} completed · Bank ${data.bank.length}/5. This is an earlier coherent snapshot.`;
    const button = document.createElement('button'); button.id = 'restore-earlier-backup'; button.textContent = 'Review and restore earlier snapshot';
    section.append(title, description, button);
    document.querySelector('.save-management .save-import-area')?.before(section);
    button.addEventListener('click', () => { void restoreLocalBackup(restorableBackups[1], latest.status === 'MISSING' ? null : latest.raw); });
  }
  if (latest.status === 'STORAGE_UNAVAILABLE' || !saveStorage) {
    document.querySelector('#save-import-file')?.remove();
    document.querySelector('.save-import-area .file-picker-label')?.remove();
    const notice = document.createElement('p'); notice.className = 'save-notice'; notice.setAttribute('role', 'alert'); notice.textContent = 'Import is unavailable until local storage can be safely verified. No file has been installed.';
    document.querySelector('.save-import-area')?.append(notice);
  }
  document.querySelector('#export-save')?.addEventListener('click', () => exportCurrentSave());
  document.querySelector('#export-recovery-record')?.addEventListener('click', () => { if (rawRecord) exportRawRecoveryRecord(rawRecord); });
  document.querySelector('#restore-missing-backup')?.addEventListener('click', () => { if (restorableBackup) void restoreLocalBackup(restorableBackup, latest.status === 'MISSING' ? null : latest.raw); });
  document.querySelector('#back-to-game')?.addEventListener('click', () => {
    screen = saveToolsReturnTo?.screen ?? 'home';
    pendingImport = null;
    saveNotice = '';
    render();
    document.querySelector<HTMLButtonElement>('#open-save-tools')?.focus({ preventScroll: true });
  });
  bindImportControl();
}

async function completeStartupMigration(): Promise<void> {
  if (!startupMigrationPending || startupLoad.status !== 'MIGRATED' || !saveStorage) return;
  try {
    const result = await saveGameWithLock(startupLoad.data, saveStorage, saveKey, startupLoad.raw, browserLockManager());
    expectedRaw = result.raw;
    recoveryPanel = null;
  } catch (error) {
    recoveryPanel = { kind: 'MIGRATION_FAILED', message: error instanceof Error ? error.message : 'This older save could not be safely updated.', raw: startupLoad.raw, backup: startupLoad.backup, priorBackup: startupLoad.priorBackup, allowFresh: false, allowRestore: hasVerifiedBackup(startupLoad.backup, startupLoad.priorBackup), data: startupLoad.data };
  } finally { startupMigrationPending = false; render(); }
}

function render(): void {
  // Import, restore, and other exits must not retain the old Save & Recovery opener.
  if (screen !== 'saves') saveToolsReturnTo = null;
  if (qaEnabled && qaInitializationError) {
    app.innerHTML = `<main class="app-shell recovery-screen"><section class="resume-card" role="alert"><h1>QA content unavailable</h1><p>${safeText(qaInitializationError)} The normal game save was not changed.</p><button class="primary" id="retry-qa-content">Retry QA content</button></section></main>`;
    document.querySelector<HTMLButtonElement>('#retry-qa-content')?.addEventListener('click', (event) => {
      const button = event.currentTarget as HTMLButtonElement;
      button.disabled = true;
      button.textContent = 'Retrying…';
      void initializeQaContent().then(() => render());
    });
    return;
  }
  if (recoveryPanel) return renderRecovery();
  if (contentLoadPending || contentLoadError) return renderContentLoadScreen();
  if (screen === 'saves') return renderSaveManagement();
  if (screen === 'play') return renderPlay();
  if (screen === 'bank') return renderBank();
  if (screen === 'retire') return renderRetire();
  if (state.run?.status === 'death') return renderDeath();
  if (state.run?.status === 'success') return renderSuccess();
  renderHome();
}

function renderHome(): void {
  requestGlobalTotal();
  if (state.run?.status === 'active') {
    const scenario = activeScenario();
    const character = state.character!;
    const runScene = activeRunHomeScene();
    shell(`<section class="resume-card"><div class="eyebrow">An adventure waits</div><h1>Where were we?</h1><p>Your journey through <strong>${scenario?.title ?? 'an unfinished adventure'}</strong> is still waiting. Closing the page never abandons a run.</p><p class="traveler-ending-count">${character.adventuresCompleted} adventures completed · Gear capacity: ${carryCapacity(character.adventuresCompleted)}</p><div class="stack"><button class="primary" id="continue">Continue Adventure</button><button class="danger-ghost" id="abandon">Abandon Adventure</button></div><p class="fine-print">Abandoning is a failed run. This character, all unbanked gear, relics, supplies, money, lore, knowledge, and personal history will be lost. Banked items remain safe.</p></section>${homeSceneQaControls()}`, 'centered home-screen resume-home', homeSceneStyle(runScene));
    bindHomeSceneQaControls();
  document.querySelector('#continue')!.addEventListener('click', () => {
    if (activeScenario()) { screen = 'play'; render(); }
    else if (state.run) requestScenarioContent(state.run.scenarioId, 'continue');
  });
    document.querySelector('#abandon')!.addEventListener('click', () => {
      if (confirm('Abandon this adventure? Your active character and everything not banked will be lost.')) { state = failCharacter(state); persist(); rotateHomeScene(); render(); }
    });
    return;
  }

  const hasCharacter = Boolean(state.character);
  const counterLabel = globalTotal === null ? '' : `<p class="global-completions" role="status" aria-live="polite" aria-atomic="true">Adventures completed by travelers: ${formatGlobalTotal(globalTotal)}</p>`;
  const homeRelicCount = getCarriedRelics(state.character).length;
  const travelerStatus = state.character ? `<section class="traveler-status" aria-label="Traveler progress"><strong>${state.character.adventuresCompleted} adventure${state.character.adventuresCompleted === 1 ? '' : 's'} completed</strong><span>Gear capacity: ${carryCapacity(state.character.adventuresCompleted)} slot${carryCapacity(state.character.adventuresCompleted) === 1 ? '' : 's'}</span><small>Supplies: ${Object.values(state.character.supplies ?? {}).filter((qty) => qty > 0).length}/${SUPPLY_STACK_CAPACITY} stacks · Relics: ${homeRelicCount}${homeRelicCount >= RELIC_SOFT_CAPACITY ? ' (unusually many)' : ''}</small>${state.character.adventuresCompleted < 20 ? `<small>Next Gear slot at ${state.character.adventuresCompleted < 10 ? 10 : 20}</small>` : ''}${(state.character.ownedAssets ?? []).length ? `<small class="owned-property-summary">Owned property: ${state.character.ownedAssets!.map(({ name }) => safeText(name)).join(', ')}</small>` : ''}</section>` : '';
  shell(`<header class="masthead"><div class="brand-mark" aria-hidden="true">LG</div><div><div class="eyebrow">A Mirpworks adventure</div><h1>Let’s Go,<br><em>Shall We?</em></h1></div></header>
    <section class="start-card"><p>${hasCharacter ? `Welcome back, ${safeText(state.character!.name)}. A new journey is waiting.` : 'A little adventure is waiting.'}</p><button class="primary" id="begin">Begin Adventure</button></section>${travelerStatus}
    <nav class="home-tools${hasCharacter ? '' : ' single-tool'}" aria-label="Character options"><button id="bank">${icon('bank')}<span>Inventory &amp; Bank</span><small>${bankCapacityLabel(state.bank.length)} stored</small></button>${hasCharacter ? `<button id="retire"><span class="retire-icon">◇</span><span>Retire</span><small>${state.character!.name}</small></button>` : ''}</nav>${counterLabel}${homeSceneQaControls()}`, 'home-screen', homeSceneStyle());
  bindBannerQaEntry();
  bindHomeSceneQaControls();
  document.querySelector('#begin')!.addEventListener('click', () => {
    const scenario = selectScenarioFromCandidates(SCENARIO_INDEX, state.recentScenarioIds ?? state.mostRecentScenarioId, Math.random, {
      adventuresCompleted: state.character?.adventuresCompleted ?? 0,
      recentRiskHistory: state.recentRiskHistory,
      categoryHistory: state.character?.scenarioCategoryHistory ?? [],
      scenarioPlayCounts: state.character?.scenarioPlayCounts ?? {},
      character: state.character,
      ...(qaEnabled && qaSelectionMonth !== null ? { selectionMonth: qaSelectionMonth } : {}),
    });
    if (scenario) startScenario(scenario.id);
  });
  document.querySelector('#bank')!.addEventListener('click', () => { screen = 'bank'; render(); });
  document.querySelector('#retire')?.addEventListener('click', () => { screen = 'retire'; render(); });
}

function counterDiagnostics() {
  return {
    endpointConfigured: !!counterEndpoint,
    endpoint: counterEndpoint || null,
    currentGlobalTotal: globalTotal,
    currentRunId: state.run?.runId ?? null,
    currentRunQA: state.run?.qaMode ?? false,
    currentRunQueuedForSubmission: state.run?.globalCompletionQueued ?? false,
    pendingRetryCount: state.pendingGlobalCompletions?.length ?? 0,
    lastRequestResult: counterLastRequestResult,
  };
}

function updateCounterQaInspector(): void {
  if (!qaEnabled) return;
  const output = document.querySelector<HTMLElement>('[data-qa-counter-inspection]');
  if (output) output.textContent = JSON.stringify(counterDiagnostics(), null, 2);
}

function requestGlobalTotal(): void {
  if (!counterEndpoint || globalTotalRequested) return;
  globalTotalRequested = true;
  counterLastRequestResult = 'Loading current total';
  updateCounterQaInspector();
  void readGlobalTotal(counterEndpoint)
    .then((total) => {
      globalTotal = Math.max(globalTotal ?? 0, total);
      counterLastRequestResult = 'Current total loaded';
      updateCounterQaInspector();
      if (screen === 'home' && !state.run) render();
    })
    .catch(() => {
      counterLastRequestResult = 'Current total unavailable; play is unaffected';
      updateCounterQaInspector();
    });
}

function renderPlay(): void {
  const run = state.run;
  const character = state.character;
  if (!run || !character) { screen = 'home'; return render(); }
  const scenario = activeScenario();
  if (!scenario) {
    if (getScenarioMetadata(run.scenarioId)) { requestScenarioContent(run.scenarioId, 'continue'); return; }
    contentLoadError = { scenarioId: run.scenarioId, action: 'continue', message: 'The saved Adventure identity is not present in this release. Your save has not been changed.' };
    return render();
  }
  if (run.status === 'death') return renderDeath();
  if (run.status === 'success') return renderSuccess();
  const runScene = activeRunHomeScene();
  const scene = scenario.scenes[run.sceneId];
  const choices = scene.choices.filter((choice) => meets(choice.requirements, state));
  const timing = timeStatus(scenario, run.elapsedMinutes ?? 0);
  const healthPct = (run.health / character.maxHealth) * 100;
  const carriedItems = getCarriedItems(character);
  const carriedGear = getCarriedGearItems(character);
  const carriedRelics = getCarriedRelics(character);
  const capacity = carryCapacity(character.adventuresCompleted);
  const gearSection = (title: string, ids: string[], getDetails: (id: string) => string) => ids.length ? `<section class="gear-group"><h3>${title}</h3>${ids.map((id) => `<article><strong>${safeText(itemName(id))}</strong><small>${safeText(getDetails(id))}</small></article>`).join('')}</section>` : '';
  const availableThisRun = [...new Set(run.inventory)].filter((id) => !carriedItems.includes(id));
  const availableGear = availableThisRun.filter((id) => inventoryClass(id) === 'GEAR');
  const availableRelics = availableThisRun.filter((id) => inventoryClass(id) === 'RELIC');
  const temporary = availableThisRun.filter((id) => inventoryClass(id) === 'TEMPORARY' || ['borrowed', 'supplied', 'temporary'].includes(run.inventorySources?.[id] ?? ''));
  const supplies = Object.entries(character.supplies ?? {}).filter(([id, quantity]) => inventoryClass(id) === 'SUPPLY' && quantity > 0);
  const banked = [...new Set(state.bank)];
  const memory = travelerMemoryPreview(character.knowledge, character.lore);
  const conditionLabel = run.health < character.maxHealth ? 'Wounded during this adventure' : 'No wounds in this adventure';
  const memorySection = memory.knowledge.length || memory.lore.length
    ? `<section class="gear-group traveler-memory"><h3>Traveler’s memory</h3><p class="memory-count">${memory.knowledgeCount} learned fact${memory.knowledgeCount === 1 ? '' : 's'} · ${memory.loreCount} remembered tale${memory.loreCount === 1 ? '' : 's'}</p>${memory.knowledge.length ? `<details><summary>Recent Knowledge</summary>${memory.knowledge.map((entry) => `<p>${safeText(entry)}</p>`).join('')}</details>` : ''}${memory.lore.length ? `<details><summary>Recent Lore</summary>${memory.lore.map((entry) => `<p>${safeText(entry)}</p>`).join('')}</details>` : ''}</section>`
    : '';
  shell(`<header class="play-header"><div><span class="eyebrow">${scenario.title}</span><span class="scene-count">${scene.title}</span></div><button class="icon-button" id="inventory" aria-expanded="${inventoryOpen}" aria-label="Carried gear: ${carriedGear.length} of ${capacity} slots used">${icon('bag')}<span>${carriedGear.length}/${capacity}</span><b class="sr-only">Inventory</b></button></header>
    <section class="status-row"><div class="health-block">${icon('heart')}<strong>${run.health}/${character.maxHealth}</strong><div class="health-track"><i style="width:${healthPct}%"></i></div></div><div class="money">${icon('coin')}<strong>${character.money}</strong></div></section>
    ${inventoryOpen ? `<aside class="inventory-panel" aria-label="Traveler and possessions"><div><span class="eyebrow">${safeText(character.name)} · Traveler</span><button id="closeInventory" aria-label="Close traveler record">×</button></div><p class="carry-usage">${character.adventuresCompleted} adventures completed · Gear ${carriedGear.length}/${capacity} slots · ${character.money} coin${character.money === 1 ? '' : 's'} · Supplies ${supplies.length}/${SUPPLY_STACK_CAPACITY} stacks · Relics ${carriedRelics.length}${carriedRelics.length >= RELIC_SOFT_CAPACITY ? ' (unusually many)' : ''}</p><p class="traveler-condition" role="status">${conditionLabel}</p>${gearSection('Carried Gear', carriedGear, itemDescription) || '<section class="gear-group"><h3>Carried Gear</h3><p class="empty">No Gear carried. Starting tools do not use Gear slots.</p></section>'}${gearSection('Carried Relics', carriedRelics, itemDescription)}${supplies.length ? `<section class="gear-group"><h3>Supplies · not Bankable</h3>${supplies.map(([id, quantity]) => `<article><strong>${safeText(itemName(id))} ×${quantity}</strong><small>${safeText(ITEMS[id].description)} · stack limit ${ITEMS[id].stackLimit}</small></article>`).join('')}</section>` : ''}${(character.ownedAssets ?? []).length ? `<section class="gear-group owned-assets"><h3>Owned property</h3>${character.ownedAssets!.map((asset) => `<article><strong>${safeText(asset.name)} · Owned</strong><small>${safeText(asset.description)} · Location is not tracked here; this does not mean it is physically with you.</small></article>`).join('')}</section>` : ''}${continuityMarkup(character)}${banked.length ? `<section class="gear-group banked-items"><h3>Banked · safe deposit, not carried (${banked.length}/${BANK_CAPACITY})</h3>${banked.map((id) => `<article><strong>${safeText(itemName(id))}</strong><small>${safeText(inventoryClass(id))} · ${safeText(itemDescription(id))}</small></article>`).join('')}</section>` : ''}${memorySection}${gearSection('Available Gear · not carried', availableGear, itemDescription)}${gearSection('Available Relics · not carried', availableRelics, itemDescription)}${gearSection('Current adventure equipment · temporary', temporary, (id) => `${safeText(run.inventorySources?.[id] ?? 'Temporary')} · ${ITEMS[id]?.description ?? ''}`)}</aside>` : ''}
    <article class="story-card ${scene.tone ?? ''}"><div class="scene-ornament">${scene.tone === 'danger' ? '!' : '◆'}</div><h1>${scene.title}</h1>${timing.phase ? `<p class="story-time" aria-label="Story time: ${timing.phase.label}">${timing.phase.label}</p>` : ''}${run.message ? `<p class="result-message">${run.message}</p>` : ''}${run.supplyNotice ? `<p class="result-message">${safeText(run.supplyNotice)}</p>` : ''}<p class="story-text">${sceneText(scene, state)}</p></article>
    <section class="choices count-${choices.length}" aria-label="Actions">${choices.map((choice) => `<button data-choice="${choice.id}"><strong>${safeText(runText(choice.label, state))}</strong>${choice.hint ? `<small>${safeText(runText(choice.hint, state))}</small>` : ''}</button>`).join('')}</section>`, `playing run-background scenario-${scenario.id}`, homeSceneStyle(runScene));
  document.querySelector('#inventory')!.addEventListener('click', () => { inventoryOpen = !inventoryOpen; render(); });
  document.querySelector('#closeInventory')?.addEventListener('click', () => { inventoryOpen = false; render(); });
  document.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button) => button.addEventListener('click', () => {
    const choice = choices.find((entry) => entry.id === button.dataset.choice)!;
    state = choose(state, scenario, choice); persist(); inventoryOpen = false; render(); void flushPendingGlobalCompletions();
  }));
}

async function flushPendingGlobalCompletions(): Promise<void> {
  await writeQueue;
  if (recoveryPanel) return;
  if (!counterEndpoint || completionFlushRunning) return;
  completionFlushRunning = true;
  try {
    for (const runId of [...(state.pendingGlobalCompletions ?? [])]) {
      // Older saves may have queued a success before its reward screen was resolved.
      if (state.run?.status === 'success' && state.run.runId === runId) continue;
      let total: number;
      try { total = await submitGlobalCompletionWithRetry(counterEndpoint, runId); }
      catch {
        counterLastRequestResult = 'Completion pending; service unavailable after retry';
        updateCounterQaInspector();
        continue;
      }
      state.pendingGlobalCompletions = (state.pendingGlobalCompletions ?? []).filter((pendingId) => pendingId !== runId);
      globalTotal = Math.max(globalTotal ?? 0, total);
      counterLastRequestResult = 'Completion counted or already counted';
      persist();
      updateCounterQaInspector();
      if (screen === 'home' && !state.run) render();
    }
  } finally { completionFlushRunning = false; }
}

function renderDeath(): void {
  const scenario = activeScenario();
  const run = state.run;
  const runScene = activeRunHomeScene();
  const scene = run && run.sceneId !== '__death' ? scenario?.scenes[run.sceneId] : null;
  const milestone = run?.completionMilestoneReached === 10
    ? `<p class="milestone-note">${endedTravelerMilestoneCopy(10)}</p>`
    : run?.completionMilestoneReached === 20 ? `<p class="milestone-note">${endedTravelerMilestoneCopy(20)}</p>` : '';
  shell(`<section class="ending death-ending"><div class="ending-mark">†</div><div class="eyebrow">The adventure ends</div><h1>${scene?.title ?? 'The Journey Ends'}</h1><p>${scene ? sceneText(scene, state) : 'Your wounds overcome you before the danger passes. Another traveler will have to take up the road.'}</p>${state.character ? `<p class="traveler-ending-count">This traveler completed ${state.character.adventuresCompleted} adventure${state.character.adventuresCompleted === 1 ? '' : 's'}.</p>` : ''}${milestone}<div class="loss-list"><span>Character lost</span><span>Unbanked Gear, Relics, Supplies, assets, money, lore, and history lost</span><strong>${state.bank.length} banked item${state.bank.length === 1 ? '' : 's'} safe</strong></div><button class="primary" id="acceptDeath">Begin Again</button></section>`, 'centered ending-screen run-background', homeSceneStyle(runScene));
  document.querySelector('#acceptDeath')!.addEventListener('click', () => { state = failCharacter(state); persist(); rotateHomeScene(); screen = 'home'; render(); void flushPendingGlobalCompletions(); });
}

function renderSuccess(): void {
  if (state.run?.authoredEndingRecorded && !state.run.completionCountRecorded) {
    state = resolveSuccessfulEndingProgress(state);
    persist();
  }
  if (successRewardsOpen && state.run?.rewardPendingItems === undefined) {
    state = openRewardResolution(state);
    persist();
  }
  const run = state.run!;
  const scenario = activeScenario()!;
  const scene = scenario.scenes[run.sceneId];
  const runScene = activeRunHomeScene();
  const capacity = carryCapacity(state.character?.adventuresCompleted ?? 0);
  const milestone = run.completionMilestoneReached === 10
    ? `<p class="milestone-note">${gearCapacityMilestoneCopy(10)}</p>`
    : run.completionMilestoneReached === 20 ? `<p class="milestone-note">${gearCapacityMilestoneCopy(20)}</p>` : '';
  if (!successRewardsOpen) {
    shell(`<section class="ending success-ending"><div class="ending-mark">✦</div><div class="eyebrow">Adventure complete</div><h1>${scene.title}</h1><p>${sceneText(scene, state)}</p>${milestone}<p class="traveler-ending-count">${state.character?.adventuresCompleted ?? 0} adventures completed · Gear capacity: ${capacity}</p><button class="primary" id="openRewards">Prepare for the road</button></section>`, 'centered ending-screen run-background', homeSceneStyle(runScene));
    document.querySelector('#openRewards')!.addEventListener('click', () => {
      state = openRewardResolution(state);
      successRewardsOpen = true;
      persist(); render();
    });
    return;
  }
  const pending = run.rewardPendingItems ?? [];
  const carried = getCarriedItems(state.character);
  const rewardId = pending[0];
  const carriedGear = getCarriedGearItems(state.character);
  const carryOpen = !!state.character && (!!rewardId && inventoryClass(rewardId) === 'RELIC' || carriedGear.length < capacity);
  const bankAlreadyHasReward = rewardId ? state.bank.includes(rewardId) : false;
  const bankOpen = state.bank.length < BANK_CAPACITY && !bankAlreadyHasReward;
  const rewardPanel = rewardId
    ? `<h1>Keep this for the road?</h1><p><strong>${itemName(rewardId)}</strong><br>${ITEMS[rewardId]?.description ?? 'A newly earned item.'}</p><div class="reward-box"><p class="carry-selection-count">Gear: ${carriedGear.length}/${capacity} · Relics: ${getCarriedRelics(state.character).length} · Bank: ${state.bank.length}/${BANK_CAPACITY}</p>${!carryOpen ? '<p class="bank-capacity-note">Gear capacity is full. No item will be replaced.</p>' : ''}${!bankOpen ? `<p class="bank-capacity-note">${bankAlreadyHasReward ? 'This item is already in the Bank.' : 'The Bank is full. No banked item will be replaced.'}</p>` : ''}<button class="primary" id="carry-reward"${carryOpen ? '' : ' disabled'}>Carry this item</button><button id="bank-reward"${bankOpen ? '' : ' disabled'}>Store this item in the Bank</button><button class="text-button" id="decline-reward">Leave this item behind</button></div>`
    : `<h1>Ready for the road</h1><p>No new persistent item remains to place. Your existing carried gear and Bank contents are unchanged.</p><button class="primary" id="finish-rewards">Complete Adventure</button>`;
  shell(`<section class="ending success-ending reward-screen"><div class="eyebrow">Prepare for the next adventure</div>${rewardPanel}</section>`, 'centered ending-screen run-background', homeSceneStyle(runScene));
  const chooseDestination = (destination: 'carry' | 'bank' | 'decline') => {
    if (!rewardId) return;
    state = placeReward(state, rewardId, destination);
    persist(); render();
  };
  document.querySelector('#carry-reward')?.addEventListener('click', () => chooseDestination('carry'));
  document.querySelector('#bank-reward')?.addEventListener('click', () => chooseDestination('bank'));
  document.querySelector('#decline-reward')?.addEventListener('click', () => chooseDestination('decline'));
  document.querySelector('#finish-rewards')?.addEventListener('click', () => {
    state = finishRewardResolution(state);
    if (state.run) return;
    successRewardsOpen = false;
    persist(); rotateHomeScene(); screen = 'home'; render(); void flushPendingGlobalCompletions();
  });
}

function renderBank(): void {
  const carriedGear = getCarriedGearItems(state.character);
  const carriedRelics = getCarriedRelics(state.character);
  const supplies = Object.entries(state.character?.supplies ?? {}).filter(([id, quantity]) => inventoryClass(id) === 'SUPPLY' && quantity > 0);
  const capacity = carryCapacity(state.character?.adventuresCompleted ?? 0);
  const memory = travelerMemoryPreview(state.character?.knowledge, state.character?.lore);
  const capacityMessage = bankCapacityMessage(state.bank.length);
  const legacyCarryNote = state.bank.length > BANK_CAPACITY && carriedGear.length ? ' Your carried Gear remains safe; withdraw into an open Gear slot to reduce the saved bank.' : '';
  const emptyBankCopy = emptyBankConfirmationText(state.bank.length);
  const confirmationText = pendingBankDestructive?.kind === 'empty'
    ? emptyBankCopy
    : pendingBankDestructive?.kind === 'item'
      ? `This permanently removes ${itemName(pendingBankDestructive.itemId)} from your bank. This cannot be undone.`
      : null;
  const confirmationTitle = pendingBankDestructive?.kind === 'empty' ? 'Empty the bank?' : `Discard ${pendingBankDestructive ? itemName(pendingBankDestructive.itemId) : 'item'}?`;
  const confirmationAction = pendingBankDestructive?.kind === 'empty' ? 'Empty Bank' : 'Discard Item';
  const carriedRows = (ids: string[]) => ids.map((id) => `<article class="item-row"><div><strong>${itemName(id)}</strong><small>${itemDescription(id)}</small></div>${state.bank.length < BANK_CAPACITY ? `<button data-deposit="${id}">Deposit</button>` : state.bank.length > BANK_CAPACITY ? '<span class="empty">Deposit unavailable while the saved Bank is above capacity.</span>' : `<details class="bank-swap-options"><summary>Swap</summary><div>${state.bank.map((bankId) => `<button data-bank-swap="${bankId}" data-carried="${id}">for ${itemName(bankId)}</button>`).join('')}</div></details>`}</article>`).join('');
  shell(`<header class="subhead"><button class="back" id="back">← <span>Back</span></button><div><span class="eyebrow">${state.character ? `${safeText(state.character.name)} · Traveler record` : 'Traveler inventory'}</span><h1>Inventory &amp; Bank</h1></div></header>${state.character ? `<section class="bank-note traveler-overview" aria-label="Traveler progress"><p><strong>${state.character.adventuresCompleted} adventures completed</strong> · ${state.character.money} coin${state.character.money === 1 ? '' : 's'} · Gear capacity ${capacity} slot${capacity === 1 ? '' : 's'}</p></section>` : ''}<section class="bank-note"><p>Gear and Relics may be Banked. Supplies belong to this traveler and cannot be stored. Death or retirement loses all unbanked possessions; the Bank survives.</p></section>${capacityMessage ? `<section class="bank-note bank-capacity-note" role="status"><p>${safeText(capacityMessage + legacyCarryNote)}</p></section>` : ''}
    <section class="bank-section"><h2>Gear (${carriedGear.length}/${capacity} slots)</h2>${carriedGear.length ? carriedRows(carriedGear) : '<p class="empty">No Gear carried. Starting tools do not use Gear slots.</p>'}</section>
    ${carriedRelics.length ? `<section class="bank-section"><h2>Relics (${carriedRelics.length}; separate from Gear capacity${carriedRelics.length >= RELIC_SOFT_CAPACITY ? ', unusually many' : ''})</h2>${carriedRows(carriedRelics)}</section>` : ''}
    <section class="bank-section"><h2>Supplies (${supplies.length}/${SUPPLY_STACK_CAPACITY} stacks · character-bound)</h2>${supplies.length ? supplies.map(([id, quantity]) => `<article class="item-row"><div><strong>${itemName(id)} ×${quantity}</strong><small>${safeText(ITEMS[id].description)} · limit ${ITEMS[id].stackLimit}; never Banked</small></div></article>`).join('') : '<p class="empty">No persistent Supplies.</p>'}</section>
    ${(state.character?.ownedAssets ?? []).length ? `<section class="bank-section"><h2>Owned assets</h2>${state.character!.ownedAssets!.map((asset) => `<article class="item-row"><div><strong>${safeText(asset.name)}</strong><small>${safeText(asset.description)} · character-bound, not Bankable</small></div></article>`).join('')}</section>` : ''}
    ${continuityMarkup(state.character, 'bank-section')}
    <section class="bank-section traveler-memory"><h2>Traveler’s memory</h2><p class="empty">${memory.knowledgeCount} learned fact${memory.knowledgeCount === 1 ? '' : 's'} · ${memory.loreCount} remembered tale${memory.loreCount === 1 ? '' : 's'}</p>${memory.knowledge.length ? `<details><summary>Recent Knowledge</summary>${memory.knowledge.map((entry) => `<p>${safeText(entry)}</p>`).join('')}</details>` : '<p class="empty">No Knowledge recorded yet.</p>'}${memory.lore.length ? `<details><summary>Recent Lore</summary>${memory.lore.map((entry) => `<p>${safeText(entry)}</p>`).join('')}</details>` : '<p class="empty">No Lore recorded yet.</p>'}</section>
    <section class="bank-section"><h2>Safe deposit (${bankCapacityLabel(state.bank.length)})</h2>${state.bank.length ? state.bank.map((id) => `<article class="item-row bank-item-row"><div><strong>${itemName(id)}</strong><small>${safeText(inventoryClass(id))} · ${itemDescription(id)}</small></div><div class="bank-item-actions">${(!state.character || inventoryClass(id) !== 'GEAR' || carriedGear.length < capacity) ? `<button data-withdraw="${id}">Withdraw</button>` : ''}<button class="bank-discard" data-bank-discard="${id}" aria-label="Discard ${safeText(itemName(id))}" title="Permanently discard this banked item">Discard</button></div></article>`).join('') : '<p class="empty">Nothing has been banked yet.</p>'}</section>
    ${emptyBankCopy ? `<section class="bank-destructive-controls"><div><h2>Permanent disposal</h2><p>Discard stored items permanently. This cannot be undone.</p></div><button type="button" class="bank-discard bank-empty-button" id="empty-bank">Empty Bank</button></section>` : ''}
    ${confirmationText ? `<dialog class="bank-confirm-dialog" id="bank-confirm-dialog" aria-labelledby="bank-confirm-title" aria-describedby="bank-confirm-message"><div class="bank-confirm-content"><span class="eyebrow">Permanent disposal</span><h2 id="bank-confirm-title">${safeText(confirmationTitle)}</h2><p id="bank-confirm-message">${safeText(confirmationText)}</p><div class="bank-confirm-actions"><button type="button" class="bank-cancel" id="cancel-bank-disposal" autofocus>Cancel</button><button type="button" class="bank-discard bank-confirm-destructive" id="confirm-bank-disposal">${confirmationAction}</button></div></div></dialog>` : ''}`, 'subscreen');
  document.querySelector('#back')!.addEventListener('click', () => { screen = 'home'; render(); });
  document.querySelectorAll<HTMLButtonElement>('[data-deposit]').forEach((button) => button.addEventListener('click', () => { state = depositCarried(state, undefined, button.dataset.deposit); persist(); render(); }));
  document.querySelectorAll<HTMLButtonElement>('[data-bank-swap]').forEach((button) => button.addEventListener('click', () => { state = depositCarried(state, button.dataset.bankSwap, button.dataset.carried); persist(); render(); }));
  document.querySelectorAll<HTMLButtonElement>('[data-withdraw]').forEach((button) => button.addEventListener('click', () => { state = withdrawBanked(state, button.dataset.withdraw!); persist(); render(); }));
  document.querySelectorAll<HTMLButtonElement>('[data-bank-discard]').forEach((button) => button.addEventListener('click', () => {
    const itemId = button.dataset.bankDiscard!;
    bankConfirmReturnSelector = `[data-bank-discard="${itemId}"]`;
    pendingBankDestructive = { kind: 'item', itemId };
    renderBank();
    document.querySelector<HTMLDialogElement>('#bank-confirm-dialog')?.showModal();
  }));
  document.querySelector('#empty-bank')?.addEventListener('click', () => {
    bankConfirmReturnSelector = '#empty-bank';
    pendingBankDestructive = { kind: 'empty' };
    renderBank();
    document.querySelector<HTMLDialogElement>('#bank-confirm-dialog')?.showModal();
  });
  const confirmDialog = document.querySelector<HTMLDialogElement>('#bank-confirm-dialog');
  const cancelDisposal = () => {
    confirmDialog?.close();
    pendingBankDestructive = null;
    renderBank();
    requestAnimationFrame(() => document.querySelector<HTMLElement>(bankConfirmReturnSelector)?.focus());
  };
  document.querySelector('#cancel-bank-disposal')?.addEventListener('click', cancelDisposal);
  confirmDialog?.addEventListener('cancel', (event) => { event.preventDefault(); cancelDisposal(); });
  document.querySelector('#confirm-bank-disposal')?.addEventListener('click', () => {
    if (!pendingBankDestructive) return;
    state = pendingBankDestructive.kind === 'empty'
      ? emptyBank(state)
      : discardBankItem(state, pendingBankDestructive.itemId);
    confirmDialog?.close();
    pendingBankDestructive = null;
    persist();
    render();
  });
}

function renderRetire(): void {
  const carried = getCarriedItems(state.character);
  const retirementBankHint = carried.length && state.bank.length >= BANK_CAPACITY ? `<p class="bank-capacity-note">${safeText(bankCapacityMessage(state.bank.length) ?? '')}</p>` : '';
  shell(`<section class="resume-card"><div class="eyebrow">Voluntary retirement</div><h1>Lay down the lantern?</h1><p>This survivor’s money, lore, knowledge, Gear, Relics, Supplies, assets, and personal history will end with their story. Banked Gear and Relics remain safe. Store any equipment you want to preserve before retiring; Supplies cannot be Banked.</p>${carried.length ? `<div class="retirement-item"><strong>Unbanked equipment (${carried.length})</strong>${carried.map((id) => `<span>${itemName(id)}</span>`).join('')}${state.bank.length < BANK_CAPACITY ? carried.map((id) => `<button data-retire-deposit="${id}">Bank ${itemName(id)}</button>`).join('') : '<button id="manageBank">Manage bank</button>'}</div>${retirementBankHint}` : ''}${Object.keys(state.character?.supplies ?? {}).length ? `<p class="fine-print">Unbanked Supplies: ${Object.entries(state.character!.supplies!).filter(([, n]) => n > 0).map(([id,n]) => `${itemName(id)} ×${n}`).join(', ')} will be lost at retirement.</p>` : ''}<div class="stack"><button class="danger-ghost" id="confirmRetire">Retire Character</button><button class="text-button" id="cancel">Keep Adventuring</button></div></section>`, 'centered');
  document.querySelectorAll<HTMLButtonElement>('[data-retire-deposit]').forEach((button) => button.addEventListener('click', () => { state = depositCarried(state, undefined, button.dataset.retireDeposit); persist(); render(); }));
  document.querySelector('#manageBank')?.addEventListener('click', () => { screen = 'bank'; render(); });
  document.querySelector('#confirmRetire')!.addEventListener('click', () => { state = retireCharacter(state); persist(); rotateHomeScene(); screen = 'home'; render(); });
  document.querySelector('#cancel')!.addEventListener('click', () => { screen = 'home'; render(); });
}

window.addEventListener('storage', (event) => {
  if (event.key !== saveKey && event.key !== null) return;
  if (event.newValue === expectedRaw) return;
  const latest = loadSaveResult(saveStorage ?? undefined, saveKey);
  recoveryPanel = { kind: 'CONFLICT', message: 'Storage changed outside this tab.', raw: expectedRaw, backup: latest.backup, priorBackup: latest.priorBackup, allowFresh: false, allowRestore: false, data: state };
  render();
});
if (startupMigrationPending) void completeStartupMigration();
void qaInitialization.then(() => { if (qaEnabled) render(); });
if (state.run && getScenarioMetadata(state.run.scenarioId) && !loadedScenarios.has(state.run.scenarioId)) requestScenarioContent(state.run.scenarioId, 'startup');
else render();
if (!recoveryPanel && !contentLoadPending && !contentLoadError) void flushPendingGlobalCompletions();
showLaunchSplash();
