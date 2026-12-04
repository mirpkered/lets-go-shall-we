import type { SaveData } from './types';
import { saveNamespace, validateSaveData } from './storage';

export const SAVE_EXPORT_FORMAT = 'lgsw-save-export.v1';
export const SAVE_EXPORT_LIMIT_BYTES = 2 * 1024 * 1024;

export interface SaveExportEnvelope {
  game: 'lets-go-shall-we';
  format: typeof SAVE_EXPORT_FORMAT;
  formatVersion: 1;
  saveVersion: 1;
  namespace: 'production' | 'qa';
  exportedAt: string;
  save: SaveData;
}

export interface ImportedSavePreview {
  data: SaveData;
  namespace: 'production' | 'qa';
  exportedAt: string;
  migrated: boolean;
}

export function createSaveExport(data: SaveData, key: string, exportedAt = new Date().toISOString()): string {
  const envelope: SaveExportEnvelope = {
    game: 'lets-go-shall-we', format: SAVE_EXPORT_FORMAT, formatVersion: 1,
    saveVersion: 1, namespace: saveNamespace(key), exportedAt,
    save: structuredClone(data),
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseSaveExport(text: string, key: string): ImportedSavePreview {
  if (new TextEncoder().encode(text).byteLength > SAVE_EXPORT_LIMIT_BYTES) throw new Error('This backup is larger than the 2 MB import limit.');
  let parsed: unknown;
  try { parsed = JSON.parse(text); }
  catch { throw new Error('This file is not complete JSON. Your current save has not changed.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('This file does not contain a supported game backup.');
  const envelope = parsed as Partial<SaveExportEnvelope>;
  if (envelope.game !== 'lets-go-shall-we' || envelope.format !== SAVE_EXPORT_FORMAT || envelope.formatVersion !== 1 || envelope.saveVersion !== 1) throw new Error('This file is not a supported Let’s Go, Shall We? backup.');
  const expectedNamespace = saveNamespace(key);
  if (envelope.namespace !== expectedNamespace) throw new Error(`This backup belongs to ${envelope.namespace === 'qa' ? 'QA' : 'production'} mode and cannot be imported here.`);
  if (typeof envelope.exportedAt !== 'string' || !Number.isFinite(Date.parse(envelope.exportedAt))) throw new Error('The backup date is missing or invalid.');
  const normalized = validateSaveData(envelope.save, key);
  return { data: normalized.data, namespace: envelope.namespace, exportedAt: envelope.exportedAt, migrated: normalized.migrated };
}
