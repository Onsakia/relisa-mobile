/**
 * Offline/online sync hook.
 * Detects connectivity, manages sync queue, syncs records via Django API when online.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import type { SyncState } from '@/types/form';
import { syncPendingRecords, getSyncStatus, isOnline } from '@/lib/sync';
import { isAuthenticated } from '@/lib/api';

export function useSync() {
  const [syncState, setSyncState] = useState<SyncState>({
    isOnline: navigator.onLine,
    isSyncing: false,
    lastSync: null,
    pendingCount: 0,
    error: null,
  });
  const syncInProgress = useRef(false);

  // Update sync status periodically
  const refreshStatus = useCallback(async () => {
    const status = await getSyncStatus();
    setSyncState(prev => ({
      ...prev,
      isOnline: isOnline(),
      pendingCount: status.pendingCount,
      lastSync: status.lastSync,
    }));
  }, []);

  useEffect(() => {
    refreshStatus();
    const interval = setInterval(refreshStatus, 5000);
    return () => clearInterval(interval);
  }, [refreshStatus]);

  // Auto-sync when coming online
  useEffect(() => {
    const handleOnline = () => {
      setSyncState(s => ({ ...s, isOnline: true, error: null }));
      // Trigger sync after a brief delay
      setTimeout(() => sync(), 2000);
    };
    const handleOffline = () => setSyncState(s => ({ ...s, isOnline: false }));
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync function - pushes to Django API
  const sync = useCallback(async () => {
    if (syncInProgress.current) return;
    if (!isOnline()) {
      setSyncState(s => ({ ...s, error: 'Cannot sync while offline' }));
      return;
    }
    if (!isAuthenticated()) {
      setSyncState(s => ({ ...s, error: 'Please sign in to sync' }));
      return;
    }

    syncInProgress.current = true;
    setSyncState(s => ({ ...s, isSyncing: true, error: null }));

    try {
      const result = await syncPendingRecords();

      if (result.synced > 0) {
        localStorage.setItem('ec_last_sync', String(Date.now()));
      }

      setSyncState(s => ({
        ...s,
        isSyncing: false,
        lastSync: Date.now(),
        pendingCount: Math.max(0, s.pendingCount - result.synced),
        error: result.failed > 0
          ? `${result.synced} synced, ${result.failed} failed`
          : null,
      }));
    } catch (err) {
      setSyncState(s => ({
        ...s,
        isSyncing: false,
        error: err instanceof Error ? err.message : 'Sync failed',
      }));
    } finally {
      syncInProgress.current = false;
      await refreshStatus();
    }
  }, [refreshStatus]);

  return { syncState, sync, refreshPending: refreshStatus };
}
