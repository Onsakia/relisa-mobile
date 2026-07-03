/**
 * IndexedDB layer using Dexie.js for offline-first survey data collection.
 * Stores: survey records, photos, sync queue, form settings.
 */
import Dexie, { type Table } from 'dexie';
import type { SurveyRecord } from '@/types/form';

const DB_NAME = 'ECSurveyDB';
const DB_VERSION = 1;

// Use SurveyRecord directly from types
export type DbRecord = SurveyRecord;

export interface DbPhoto {
  id?: number;
  recordId: string;
  fieldName: string;
  dataUrl: string;
  timestamp: number;
  synced: boolean;
}

export interface DbSetting {
  key: string;
  value: unknown;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface SyncQueueItem { id?: number; instanceId: string; attempts: number; lastAttempt?: number; error?: string }

class SurveyDatabase extends Dexie {
  records!: Table<DbRecord, number>;
  photos!: Table<DbPhoto, number>;
  settings!: Table<DbSetting, string>;
  syncQueue!: Table<SyncQueueItem, number>;

  constructor() {
    super(DB_NAME);
    this.version(DB_VERSION).stores({
      records: '++id, instanceId, formId, status, createdAt, updatedAt',
      photos: '++id, recordId, fieldName, synced',
      settings: 'key',
      syncQueue: '++id, instanceId',
    });
  }
}

export const db = new SurveyDatabase();

// ===== Record Operations =====

export async function saveRecord(record: DbRecord): Promise<number> {
  const data = { ...record, updatedAt: Date.now() };
  if (record.id != null) {
    await db.records.update(record.id, data as never);
    return record.id;
  }
  data.createdAt = data.createdAt || Date.now();
  return await db.records.add(data);
}

export async function getRecord(id: number): Promise<DbRecord | undefined> {
  return await db.records.get(id);
}

export async function getRecordByInstanceId(instanceId: string): Promise<DbRecord | undefined> {
  return await db.records.where('instanceId').equals(instanceId).first();
}

export async function getAllRecords(): Promise<DbRecord[]> {
  return await db.records.orderBy('updatedAt').reverse().toArray();
}

export async function getPendingRecords(): Promise<DbRecord[]> {
  return await db.records.where('status').equals('submitted').or('status').equals('error').toArray();
}

export async function getDraftRecords(): Promise<DbRecord[]> {
  return await db.records.where('status').equals('draft').toArray();
}

export async function deleteRecord(id: number): Promise<void> {
  const record = await db.records.get(id);
  if (record) {
    await db.photos.where('recordId').equals(record.instanceId).delete();
    await db.records.delete(id);
  }
}

export async function updateRecordStatus(
  id: number,
  status: DbRecord['status'],
  extra?: { syncedAt?: number; submittedAt?: number }
): Promise<void> {
  const update = { status, updatedAt: Date.now(), ...extra };
  if (status === 'synced') {
    (update as Record<string, unknown>).syncedAt = Date.now();
  }
  await db.records.update(id, update as never);
}

// ===== Photo Operations =====

export async function savePhoto(
  recordId: string,
  fieldName: string,
  dataUrl: string
): Promise<number> {
  return await db.photos.add({
    recordId,
    fieldName,
    dataUrl,
    timestamp: Date.now(),
    synced: false,
  });
}

export async function getPhotosForRecord(recordId: string): Promise<DbPhoto[]> {
  return await db.photos.where('recordId').equals(recordId).toArray();
}

export async function getPhoto(recordId: string, fieldName: string): Promise<DbPhoto | undefined> {
  return await db.photos.where({ recordId, fieldName }).first();
}

export async function deletePhoto(id: number): Promise<void> {
  await db.photos.delete(id);
}

// ===== Settings =====

export async function getSetting<T>(key: string, defaultValue?: T): Promise<T | undefined> {
  const setting = await db.settings.get(key);
  return setting ? (setting.value as T) : defaultValue;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}

// ===== Sync Queue =====

export async function addToSyncQueue(instanceId: string): Promise<void> {
  const existing = await db.syncQueue.where('instanceId').equals(instanceId).first();
  if (!existing) {
    await db.syncQueue.add({ instanceId, attempts: 0 });
  }
}

export async function removeFromSyncQueue(instanceId: string): Promise<void> {
  await db.syncQueue.where('instanceId').equals(instanceId).delete();
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  return await db.syncQueue.toArray();
}

export async function incrementSyncAttempt(instanceId: string): Promise<void> {
  const item = await db.syncQueue.where('instanceId').equals(instanceId).first();
  if (item && item.id != null) {
    await db.syncQueue.update(item.id, {
      attempts: item.attempts + 1,
      lastAttempt: Date.now(),
    });
  }
}

export async function setSyncError(instanceId: string, errorMsg: string): Promise<void> {
  const item = await db.syncQueue.where('instanceId').equals(instanceId).first();
  if (item && item.id != null) {
    await db.syncQueue.update(item.id, { error: errorMsg });
  }
}

// ===== Statistics =====

export async function getRecordCounts(): Promise<{
  total: number;
  drafts: number;
  submitted: number;
  synced: number;
  error: number;
}> {
  const all = await db.records.toArray();
  return {
    total: all.length,
    drafts: all.filter(r => r.status === 'draft').length,
    submitted: all.filter(r => r.status === 'submitted').length,
    synced: all.filter(r => r.status === 'synced').length,
    error: all.filter(r => r.status === 'error').length,
  };
}

// ===== Export =====

export async function exportAllRecords(): Promise<Record<string, unknown>[]> {
  const records = await db.records.toArray();
  return records.map(r => ({
    instanceId: r.instanceId,
    status: r.status,
    data: r.data,
    photos: r.photos.map(p => ({ id: p.id, name: p.name, timestamp: p.timestamp })),
    createdAt: r.createdAt,
    submittedAt: r.submittedAt,
    deviceId: r.deviceId,
    enumerator: r.enumerator,
  }));
}
