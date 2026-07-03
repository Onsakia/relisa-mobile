import { useState, useEffect, useCallback } from 'react';
import { Wifi, WifiOff, Cloud, CloudOff, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { isOnline, syncPendingRecords, getSyncStatus } from '@/lib/sync';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS } from '@/lib/constants';

export default function SyncStatusBar() {
  const { isLoggedIn } = useAuth();
  const [online, setOnline] = useState(isOnline());
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<{ synced: number; failed: number } | null>(null);
  const [showResult, setShowResult] = useState(false);

  const refresh = useCallback(async () => {
    const status = await getSyncStatus();
    setOnline(status.isOnline);
    setPending(status.pendingCount);
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 10000);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    setShowResult(false);
    try {
      const result = await syncPendingRecords();
      setLastResult(result);
      setShowResult(true);
      setPending(prev => Math.max(0, prev - result.synced));
      setTimeout(() => setShowResult(false), 5000);
    } finally {
      setSyncing(false);
      refresh();
    }
  };

  if (!isLoggedIn && pending === 0) return null;

  return (
    <div
      className="shrink-0 flex items-center justify-between px-4 py-1.5 text-[11px]"
      style={{
        backgroundColor: online ? `${COLORS.accentOlive}10` : 'rgba(221,68,68,0.08)',
        borderBottom: `1px solid ${online ? `${COLORS.accentOlive}20` : 'rgba(221,68,68,0.15)'}`,
      }}
    >
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1" style={{ color: online ? COLORS.accentOlive : '#d44' }}>
          {online ? <Wifi size={12} /> : <WifiOff size={12} />}
          {online ? 'Online' : 'Offline'}
        </span>
        {isLoggedIn && (
          <span className="flex items-center gap-1" style={{ color: COLORS.accentOlive }}>
            <Cloud size={12} />
            Connected
          </span>
        )}
        {!isLoggedIn && online && (
          <span className="flex items-center gap-1" style={{ color: COLORS.textMuted }}>
            <CloudOff size={12} />
            Log in to sync
          </span>
        )}
        {pending > 0 && (
          <span className="flex items-center gap-1" style={{ color: COLORS.accentGold }}>
            <AlertCircle size={12} />
            {pending} pending
          </span>
        )}
        {showResult && lastResult && (
          <span className="flex items-center gap-1" style={{ color: lastResult.failed > 0 ? COLORS.accentGold : COLORS.accentOlive }}>
            <CheckCircle size={12} />
            {lastResult.synced > 0 && `${lastResult.synced} synced`}
            {lastResult.failed > 0 && `, ${lastResult.failed} failed`}
          </span>
        )}
      </div>
      {pending > 0 && isLoggedIn && online && (
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full transition-colors"
          style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentOlive }}
        >
          <RefreshCw size={10} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing...' : 'Sync Now'}
        </button>
      )}
    </div>
  );
}
