import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, Cloud, Check, AlertTriangle, Trash2, Wifi, WifiOff, RotateCw } from 'lucide-react';
import { COLORS } from '@/lib/constants';
import { getAllRecords, deleteRecord, getRecordCounts, type DbRecord } from '@/lib/db';
import type { SyncState } from '@/types/form';

interface SurveyListProps {
  onNewSurvey: () => void;
  onEditSurvey: (record: DbRecord) => void;
  syncState: SyncState;
  onSync: () => void;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StatusBadge({ status }: { status: DbRecord['status'] }) {
  const config: Record<string, { color: string; bg: string; label: string; icon: React.ReactNode }> = {
    draft: { color: COLORS.accentGold, bg: `${COLORS.accentGold}15`, label: 'Draft', icon: <FileText size={12} /> },
    submitted: { color: COLORS.accentOlive, bg: `${COLORS.accentOlive}15`, label: 'Ready to Sync', icon: <Cloud size={12} /> },
    synced: { color: COLORS.accentSage, bg: `${COLORS.accentSage}15`, label: 'Synced', icon: <Check size={12} /> },
    error: { color: '#d44', bg: 'rgba(221,68,68,0.15)', label: 'Error', icon: <AlertTriangle size={12} /> },
  };
  const c = config[status] || config.draft;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
      style={{ color: c.color, backgroundColor: c.bg }}
    >
      {c.icon}
      {c.label}
    </span>
  );
}

export default function SurveyList({ onNewSurvey, onEditSurvey, syncState, onSync }: SurveyListProps) {
  const [records, setRecords] = useState<DbRecord[]>([]);
  const [counts, setCounts] = useState({ total: 0, drafts: 0, submitted: 0, synced: 0, error: 0 });
  const [filter, setFilter] = useState<'all' | 'draft' | 'submitted' | 'synced' | 'error'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const loadRecords = useCallback(async () => {
    const all = await getAllRecords();
    setRecords(all);
    const c = await getRecordCounts();
    setCounts(c);
  }, []);

  useEffect(() => {
    loadRecords();
    const interval = setInterval(loadRecords, 3000); // Refresh every 3s
    return () => clearInterval(interval);
  }, [loadRecords]);

  const handleDelete = async (id: number) => {
    await deleteRecord(id);
    setDeleteConfirm(null);
    await loadRecords();
  };

  const filtered = filter === 'all' ? records : records.filter(r => r.status === filter);

  const filterTabs: { key: typeof filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.total },
    { key: 'draft', label: 'Drafts', count: counts.drafts },
    { key: 'submitted', label: 'Pending', count: counts.submitted },
    { key: 'synced', label: 'Synced', count: counts.synced },
    { key: 'error', label: 'Errors', count: counts.error },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-24" style={{ backgroundColor: COLORS.bgVoid }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2
            className="text-2xl md:text-3xl font-medium"
            style={{ color: COLORS.textPrimary, fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Data Collection
          </h2>
          <p className="text-sm mt-1" style={{ color: COLORS.textSecondary }}>
            EC Carbon &amp; Biodiversity Survey
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Online indicator */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
            style={{
              backgroundColor: syncState.isOnline ? `${COLORS.accentOlive}15` : `${COLORS.accentGold}15`,
              color: syncState.isOnline ? COLORS.accentOlive : COLORS.accentGold,
            }}
          >
            {syncState.isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
            {syncState.isOnline ? 'Online' : 'Offline'}
          </div>
          {counts.submitted > 0 && syncState.isOnline && (
            <button
              onClick={onSync}
              disabled={syncState.isSyncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
              style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentOlive }}
            >
              <RotateCw size={14} className={syncState.isSyncing ? 'animate-spin' : ''} />
              Sync ({counts.submitted})
            </button>
          )}
        </div>
      </div>

      {/* New Survey Button */}
      <button
        onClick={onNewSurvey}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-semibold mb-5 transition-all"
        style={{
          backgroundColor: COLORS.accentOlive,
          color: COLORS.bgVoid,
        }}
      >
        <Plus size={18} />
        New Survey
      </button>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {filterTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: filter === tab.key ? COLORS.bgMoss : 'transparent',
              color: filter === tab.key ? COLORS.accentOlive : COLORS.textMuted,
              border: `1px solid ${filter === tab.key ? COLORS.borderMedium : 'transparent'}`,
            }}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Records */}
      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <FileText size={40} color={COLORS.textMuted} className="mx-auto mb-3" />
          <p style={{ color: COLORS.textMuted }}>
            {filter === 'all' ? 'No surveys yet. Tap "New Survey" to start.' : `No ${filter} surveys.`}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(record => {
            const data = record.data as Record<string, unknown>;
            const plotId = (data.plot_id as string) || record.instanceId.slice(-8);
            const siteName = (data.site_name as string) || 'Untitled';
            const date = record.submittedAt || record.updatedAt;

            return (
              <div
                key={record.id}
                className="rounded-xl p-4 transition-colors"
                style={{
                  backgroundColor: COLORS.bgEarth,
                  border: `1px solid ${COLORS.borderSubtle}`,
                }}
              >
                <div className="flex items-start justify-between">
                  <button
                    onClick={() => onEditSurvey(record)}
                    className="flex-1 text-left"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="font-mono text-xs font-medium px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentGold }}
                      >
                        {plotId}
                      </span>
                      <StatusBadge status={record.status} />
                    </div>
                    <div className="text-sm font-medium mb-0.5" style={{ color: COLORS.textPrimary }}>
                      {siteName}
                    </div>
                    <div className="text-[11px]" style={{ color: COLORS.textMuted }}>
                      {record.enumerator} • {formatDate(date)}
                      {record.photos.length > 0 && ` • ${record.photos.length} photos`}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 ml-2">
                    {deleteConfirm === record.id ? (
                      <>
                        <button
                          onClick={() => handleDelete(record.id!)}
                          className="p-1.5 rounded-lg text-xs"
                          style={{ color: '#d44' }}
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="p-1.5 rounded-lg text-xs"
                          style={{ color: COLORS.textMuted }}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(record.id!)}
                        className="p-1.5 rounded-lg transition-colors"
                        style={{ color: COLORS.textMuted }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
