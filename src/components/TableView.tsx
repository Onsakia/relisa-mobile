import { useState, useMemo } from 'react';
import { Search, Download, ChevronUp, ChevronDown, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Plot } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, FOREST_TYPE_LABELS } from '@/lib/constants';
import { getPlotCarbonTotal } from '@/lib/data';

interface TableViewProps {
  plots?: Plot[];
}

type SortField = 'date' | 'id' | 'canopy_cover' | 'total_trees' | 'site_name';
type SortDir = 'asc' | 'desc';

export default function TableView({ plots: propPlots }: TableViewProps) {
  // ═══ USE PROP DATA ONLY — App.tsx fetches via usePlots() ═══
  const plots = propPlots || [];

  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filterType, setFilterType] = useState<string>('');
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null);
  // ═══ PAGINATION (25 per page) ═══
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 25;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const filtered = useMemo(() => {
    // Reset to page 1 when filters change
    setCurrentPage(1);
    let data = [...plots];
    if (search) {
      const q = search.toLowerCase();
      data = data.filter(
        p =>
          p.id.toLowerCase().includes(q) ||
          p.site_name.toLowerCase().includes(q) ||
          p.forest_type.toLowerCase().includes(q) ||
          p.enumerator.toLowerCase().includes(q)
      );
    }
    if (filterType) {
      data = data.filter(p => p.forest_type === filterType);
    }
    data.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'id':
          cmp = a.id.localeCompare(b.id);
          break;
        case 'site_name':
          cmp = a.site_name.localeCompare(b.site_name);
          break;
        case 'date':
          cmp = a.date.localeCompare(b.date);
          break;
        case 'canopy_cover':
          cmp = a.canopy_cover - b.canopy_cover;
          break;
        case 'total_trees':
          cmp = a.total_trees - b.total_trees;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return data;
  }, [plots, search, sortField, sortDir, filterType]);

  // ═══ PAGINATED DATA (25 per page) ═══
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleExport = () => {
    const headers = ['Plot ID', 'Site Name', 'Forest Type', 'Date', 'Trees', 'Canopy %', 'Soil Samples', 'Carbon (t CO2e)', 'Latitude', 'Longitude', 'Altitude', 'Enumerator'];
    const rows = filtered.map(p => [
      p.id,
      p.site_name,
      FOREST_TYPE_LABELS[p.forest_type] || p.forest_type,
      p.date,
      p.total_trees,
      p.canopy_cover,
      p.samples_collected,
      getPlotCarbonTotal(p),
      p.latitude,
      p.longitude,
      p.altitude,
      p.enumerator,
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ec_carbon_survey_plots.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <Filter size={12} color={COLORS.textMuted} />;
    return sortDir === 'asc' ? (
      <ChevronUp size={12} color={COLORS.accentOlive} />
    ) : (
      <ChevronDown size={12} color={COLORS.accentOlive} />
    );
  };

  return (
    <div
      className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6"
      style={{ backgroundColor: COLORS.bgVoid }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2
            className="text-2xl md:text-3xl font-medium"
            style={{ color: COLORS.textPrimary, fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Plot Records
          </h2>
          <p className="text-sm mt-1" style={{ color: COLORS.textSecondary }}>
            Showing {filtered.length} of {plots.length} plots
          </p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors self-start sm:self-auto"
          style={{
            backgroundColor: COLORS.bgMoss,
            border: `1px solid ${COLORS.borderMedium}`,
            color: COLORS.accentOlive,
          }}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {/* Filter Bar */}
      <div
        className="rounded-2xl p-3 md:p-4 mb-4 flex flex-col sm:flex-row gap-3"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
        }}
      >
        <div
          className="flex items-center rounded-full px-4 h-10 flex-1"
          style={{ backgroundColor: COLORS.bgMoss }}
        >
          <Search size={16} color={COLORS.textMuted} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search plots..."
            className="flex-1 bg-transparent border-none outline-none ml-2.5 text-sm"
            style={{ color: COLORS.textPrimary }}
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="h-10 px-4 rounded-full text-sm outline-none cursor-pointer"
          style={{
            backgroundColor: COLORS.bgMoss,
            color: COLORS.textSecondary,
            border: 'none',
          }}
        >
          <option value="">All Forest Types</option>
          {Object.entries(FOREST_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Desktop Table */}
      <div
        className="hidden md:block rounded-2xl overflow-hidden"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
        }}
      >
        <table className="w-full">
          <thead>
            <tr style={{ backgroundColor: COLORS.bgMoss }}>
              {[
                { key: 'id' as SortField, label: 'Plot ID', w: 'w-20' },
                { key: 'site_name' as SortField, label: 'Site Name', w: 'w-40' },
                { key: undefined, label: 'Forest Type', w: 'w-28' },
                { key: 'total_trees' as SortField, label: 'Trees', w: 'w-14' },
                { key: undefined, label: 'Waypoints', w: 'w-18' },
                { key: 'canopy_cover' as SortField, label: 'Canopy %', w: 'w-18' },
                { key: undefined, label: 'Soil', w: 'w-14' },
                { key: undefined, label: 'Carbon (t)', w: 'w-18' },
                { key: 'date' as SortField, label: 'Date', w: 'w-24' },
                { key: undefined, label: 'Status', w: 'w-20' },
              ].map((col, i) => (
                <th
                  key={i}
                  className={`text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider ${col.w || ''}`}
                  style={{ color: COLORS.textSecondary }}
                >
                  {col.key ? (
                    <button
                      onClick={() => handleSort(col.key!)}
                      className="flex items-center gap-1"
                    >
                      {col.label}
                      <SortIcon field={col.key!} />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.map(plot => {
              const fStyle = FOREST_TYPE_STYLES[plot.forest_type];
              const isComplete = plot.samples_collected >= 5;
              return (
                <tr
                  key={plot.id}
                  className="transition-colors duration-150"
                  style={{
                    borderBottom: `1px solid ${COLORS.borderSubtle}`,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = COLORS.bgMoss)}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <td className="px-4 py-3">
                    <span
                      className="font-mono text-xs font-medium px-2 py-0.5 rounded"
                      style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentGold }}
                    >
                      {plot.id}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textPrimary }}>
                    {plot.site_name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                      style={{
                        backgroundColor: fStyle?.bg || COLORS.bgMoss,
                        color: fStyle?.color || COLORS.textSecondary,
                      }}
                    >
                      {fStyle?.label || plot.forest_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textPrimary }}>
                    {plot.total_trees}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs" style={{ color: COLORS.accentTerracotta }}>
                      {plot.total_waypoints || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textPrimary }}>
                    {plot.canopy_cover}%
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textPrimary }}>
                    {plot.samples_collected}/5
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textPrimary }}>
                    {getPlotCarbonTotal(plot)}
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: COLORS.textSecondary }}>
                    {plot.date}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: isComplete ? COLORS.accentOlive : COLORS.accentGold,
                        }}
                      />
                      <span className="text-xs" style={{ color: COLORS.textSecondary }}>
                        {isComplete ? 'Complete' : 'Partial'}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {paginatedData.map(plot => {
          const fStyle = FOREST_TYPE_STYLES[plot.forest_type];
          const isExpanded = expandedMobile === plot.id;
          const isComplete = plot.samples_collected >= 5;
          return (
            <div
              key={plot.id}
              className="rounded-xl overflow-hidden"
              style={{
                backgroundColor: COLORS.bgEarth,
                border: `1px solid ${COLORS.borderSubtle}`,
              }}
            >
              <button
                onClick={() => setExpandedMobile(isExpanded ? null : plot.id)}
                className="w-full flex items-center justify-between px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: fStyle?.color }}
                  />
                  <div>
                    <div className="text-sm font-medium" style={{ color: COLORS.textPrimary }}>
                      {plot.site_name}
                    </div>
                    <div className="text-xs font-mono" style={{ color: COLORS.textMuted }}>
                      {plot.id}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: fStyle?.bg, color: fStyle?.color }}
                  >
                    {plot.total_trees} trees
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={16} color={COLORS.textMuted} />
                  ) : (
                    <ChevronDown size={16} color={COLORS.textMuted} />
                  )}
                </div>
              </button>
              {isExpanded && (
                <div className="px-4 pb-3 pt-1 border-t" style={{ borderColor: COLORS.borderSubtle }}>
                  <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                    <div style={{ color: COLORS.textMuted }}>
                      Forest Type: <span style={{ color: COLORS.textPrimary }}>{fStyle?.label}</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Waypoints: <span style={{ color: COLORS.textPrimary }}>{plot.total_waypoints || 0}</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Canopy: <span style={{ color: COLORS.textPrimary }}>{plot.canopy_cover}%</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Soil Samples: <span style={{ color: COLORS.textPrimary }}>{plot.samples_collected}/5</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Carbon: <span style={{ color: COLORS.textPrimary }}>{getPlotCarbonTotal(plot)} t CO2e</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Date: <span style={{ color: COLORS.textPrimary }}>{plot.date}</span>
                    </div>
                    <div style={{ color: COLORS.textMuted }}>
                      Status:{' '}
                      <span style={{ color: isComplete ? COLORS.accentOlive : COLORS.accentGold }}>
                        {isComplete ? 'Complete' : 'Partial'}
                      </span>
                    </div>
                  </div>
                  <div className="font-mono text-xs" style={{ color: COLORS.textMuted }}>
                    {Math.abs(plot.latitude).toFixed(4)}°S, {Math.abs(plot.longitude).toFixed(4)}°E
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between mt-4 px-2">
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Showing {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} plots
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30"
              style={{ color: COLORS.textSecondary, backgroundColor: COLORS.bgMoss }}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs px-2 py-1 rounded" style={{ color: COLORS.textPrimary, backgroundColor: COLORS.bgMoss }}>
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg transition-colors disabled:opacity-30"
              style={{ color: COLORS.textSecondary, backgroundColor: COLORS.bgMoss }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-12" style={{ color: COLORS.textMuted }}>
          No plots match your search criteria.
        </div>
      )}
    </div>
  );
}