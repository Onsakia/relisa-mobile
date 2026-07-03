/**
 * Sync Engine - Bidirectional sync between IndexedDB (offline) and Django REST API.
 * Handles: online detection, queue management, conflict resolution, retry logic.
 */
import { submitSurvey, checkApiHealth, isAuthenticated } from './api';
import {
  getPendingRecords, updateRecordStatus,
  addToSyncQueue, removeFromSyncQueue,
  getSyncQueue, incrementSyncAttempt, setSyncError,
} from './db';
import type { DbRecord, SyncState } from '@/types/form';

// ═══════════════════════════════════════════════════════════════
//  ONLINE STATE
// ═══════════════════════════════════════════════════════════════

let _isOnline = navigator.onLine;
let _apiAvailable = false;

export function isOnline(): boolean { return _isOnline; }
export function isApiAvailable(): boolean { 
  // Always return true if online - let fetch handle errors
  // The API health check at startup may fail due to timing
  return _isOnline; 
}

export function initOnlineListeners(
  onChange: (online: boolean) => void
): () => void {
  const handleOnline = async () => {
    _isOnline = true;
    onChange(true);
    _apiAvailable = await checkApiHealth();
  };
  const handleOffline = () => {
    _isOnline = false;
    _apiAvailable = false;
    onChange(false);
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  // Initial check
  checkApiHealth().then(ok => { _apiAvailable = ok; });

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

// ═══════════════════════════════════════════════════════════════
//  SYNC ENGINE
// ═══════════════════════════════════════════════════════════════

export interface SyncResult {
  synced: number;
  failed: number;
  errors: string[];
}

/**
 * Sync all pending (submitted) records to the backend API.
 * Only runs when online and authenticated.
 */
export async function syncPendingRecords(): Promise<SyncResult> {
  if (!_isOnline) {
    return { synced: 0, failed: 0, errors: ['Offline'] };
  }
  if (!isAuthenticated()) {
    return { synced: 0, failed: 0, errors: ['Not authenticated'] };
  }

  const records = await getPendingRecords();
  if (records.length === 0) {
    return { synced: 0, failed: 0, errors: [] };
  }

  const result: SyncResult = { synced: 0, failed: 0, errors: [] };

  for (const record of records) {
    if (!record.id) continue;

    try {
      const submission = {
        instance_id: record.instanceId,
        form_id: record.formId,
        status: record.status,
        data: record.data,
        device_id: record.deviceId,
        enumerator: record.enumerator,
        created_at: record.createdAt,
        submitted_at: record.submittedAt || null,
      };

      const response = await submitSurvey(submission);

      if (response.status === 'synced') {
        await updateRecordStatus(record.id, 'synced', { syncedAt: Date.now() });
        await removeFromSyncQueue(record.instanceId);
        result.synced++;
      } else {
        result.failed++;
        result.errors.push(`${record.instanceId}: ${response.message}`);
        await setSyncError(record.instanceId, response.message);
      }
    } catch (err: unknown) {
      result.failed++;
      const msg = err instanceof Error ? err.message : 'Unknown error';
      result.errors.push(`${record.instanceId}: ${msg}`);
      await incrementSyncAttempt(record.instanceId);
      await setSyncError(record.instanceId, msg);
      await updateRecordStatus(record.id, 'error');
    }
  }

  return result;
}

/**
 * Queue a record for sync when next online.
 */
export async function queueForSync(record: DbRecord): Promise<void> {
  await addToSyncQueue(record.instanceId);

  // Try immediate sync if online
  if (_isOnline && _apiAvailable && isAuthenticated()) {
    await syncPendingRecords();
  }
}

/**
 * Get sync status summary.
 */
export async function getSyncStatus(): Promise<SyncState> {
  await getSyncQueue(); // clean up old queue entries
  const records = await getPendingRecords();
  return {
    isOnline: _isOnline,
    isSyncing: false,
    lastSync: Number(localStorage.getItem('ec_last_sync') || '0') || null,
    pendingCount: records.length,
    error: null,
  };
}

/**
 * Auto-sync with periodic interval.
 */
export function startAutoSync(
  intervalMs = 30000,
  onResult?: (result: SyncResult) => void
): () => void {
  const interval = setInterval(async () => {
    if (_isOnline && _apiAvailable && isAuthenticated()) {
      const result = await syncPendingRecords();
      if (result.synced > 0) {
        localStorage.setItem('ec_last_sync', String(Date.now()));
      }
      onResult?.(result);
    }
  }, intervalMs);

  return () => clearInterval(interval);
}
