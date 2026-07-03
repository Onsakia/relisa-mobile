import { useMemo, useEffect, useRef, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Doughnut, Bar, Line, Bubble } from 'react-chartjs-2';
import { MapPin, TreePine, Droplets, Users } from 'lucide-react';
import type { Plot, StatsSummary } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, CHART_COLORS, PROVINCE_LABELS } from '@/lib/constants';
import { computeStats, getPlotCarbonTotal } from '@/lib/data';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface StatisticsViewProps {
  plots: Plot[];
  stats?: StatsSummary | null;
  loading?: boolean;
  source?: 'api' | 'local';
}

// Counter animation hook
function useAnimatedCounter(target: number, duration: number = 600) {
  const [value, setValue] = useState(0);
  const startTime = useRef<number | null>(null);

  useEffect(() => {
    startTime.current = null;
    function animate(ts: number) {
      if (!startTime.current) startTime.current = ts;
      const elapsed = ts - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(Math.round(target * eased * 100) / 100);
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }, [target, duration]);

  return value;
}

export default function StatisticsView({ plots, stats: apiStats, loading, source }: StatisticsViewProps) {
  // ═══ USE PROP PLOTS + API STATS ═══
  // stats from API for chart data, plots from prop for carbon totals
  const stats = useMemo(() => {
    if (apiStats) return apiStats;
    return computeStats();  // Fallback only if no API stats
  }, [apiStats]);

  void loading;
  void source;

  const metricPlots = useAnimatedCounter(plots.length || stats.total_plots);
  const metricDbh = useAnimatedCounter(stats.avg_dbh);

  // Compute total carbon from actual plots prop (dynamic data)
  const totalCarbon = useMemo(() => {
    return plots.reduce((sum, p) => sum + getPlotCarbonTotal(p), 0);
  }, [plots]);

  // Chart.js dark theme defaults
  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: CHART_COLORS.text, font: { size: 11, family: 'Inter' } },
        },
        tooltip: {
          backgroundColor: CHART_COLORS.tooltipBg,
          titleColor: CHART_COLORS.tooltipText,
          bodyColor: CHART_COLORS.tooltipText,
          borderColor: CHART_COLORS.tooltipBorder,
          borderWidth: 1,
          cornerRadius: 8,
          padding: 10,
        },
      },
      scales: {
        x: {
          grid: { color: CHART_COLORS.grid },
          ticks: { color: CHART_COLORS.text, font: { size: 11 } },
          border: { color: CHART_COLORS.grid },
        },
        y: {
          grid: { color: CHART_COLORS.grid },
          ticks: { color: CHART_COLORS.text, font: { size: 11 } },
          border: { color: CHART_COLORS.grid },
        },
      },
    }),
    []
  );

  // Donut: Forest type distribution
  const forestTypeEntries = Object.entries(stats.forest_type_breakdown);
  const donutData = {
    labels: forestTypeEntries.map(([k]) => FOREST_TYPE_STYLES[k]?.label || k),
    datasets: [
      {
        data: forestTypeEntries.map(([, v]) => v),
        backgroundColor: forestTypeEntries.map(([k]) => FOREST_TYPE_STYLES[k]?.color || '#8a9a84'),
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  // Bar: DBH distribution
  const dbhBarData = {
    labels: stats.dbh_labels,
    datasets: [
      {
        label: 'Tree Count',
        data: stats.dbh_distribution,
        backgroundColor: `${COLORS.accentOlive}b0`,
        hoverBackgroundColor: COLORS.accentOlive,
        borderRadius: 4,
      },
    ],
  };

  // Horizontal bar: Species composition
  const sortedSpecies = Object.entries(stats.species_counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);
  const speciesBarData = {
    labels: sortedSpecies.map(([k]) => k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).substring(0, 18)),
    datasets: [
      {
        label: 'Observations',
        data: sortedSpecies.map(([, v]) => v),
        backgroundColor: sortedSpecies.map((_, i) => {
          const ratio = i / (sortedSpecies.length || 1);
          // Gradient from sage to olive
          return `rgb(${154 - ratio * 52}, ${184 - ratio * 26}, ${154 - ratio * 44})`;
        }),
        borderRadius: 4,
      },
    ],
  };

  // Scatter: Canopy vs pH — null-safe with fallback to empty array
  const bubbleData = {
    datasets: Object.entries(FOREST_TYPE_STYLES).map(([type, style]) => ({
      label: style.label,
      data: (stats.canopy_ph_data || [])
        .filter((d: any) => d.forest_type === type)
        .map((d: any) => ({ x: d.x, y: d.y, r: d.r })),
      backgroundColor: `${style.color}90`,
      borderColor: style.color,
      borderWidth: 1,
    })),
  };

  // Line: Timeline — 7 cumulative curves for all sample types
  const timelineData = {
    labels: stats.timeline_labels,
    datasets: [
      {
        label: 'Plots',
        data: stats.timeline_plots,
        borderColor: COLORS.accentOlive,
        backgroundColor: `${COLORS.accentOlive}15`,
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: COLORS.accentOlive,
        pointBorderWidth: 2,
      },
      {
        label: 'Soil Samples',
        data: stats.timeline_samples,
        borderColor: COLORS.accentTerracotta,
        backgroundColor: `${COLORS.accentTerracotta}10`,
        borderWidth: 2,
        borderDash: [6, 4] as number[],
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: COLORS.accentTerracotta,
        pointBorderWidth: 2,
      },
      {
        label: 'Trees',
        data: stats.timeline_trees || [],
        borderColor: '#2E8B57',
        backgroundColor: 'rgba(46,139,87,0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: '#2E8B57',
        pointBorderWidth: 2,
      },
      {
        label: 'Water Assessments',
        data: stats.timeline_water || [],
        borderColor: '#5B9BD5',
        backgroundColor: 'rgba(91,155,213,0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: '#5B9BD5',
        pointBorderWidth: 2,
      },
      {
        label: 'Socio-Economic',
        data: stats.timeline_socio || [],
        borderColor: '#B088C4',
        backgroundColor: 'rgba(176,136,196,0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: '#B088C4',
        pointBorderWidth: 2,
      },
      {
        label: 'Species Observations',
        data: stats.timeline_species_obs || [],
        borderColor: '#c4a84a',
        backgroundColor: 'rgba(196,168,74,0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: '#c4a84a',
        pointBorderWidth: 2,
      },
      {
        label: 'Grass Samples',
        data: stats.timeline_grass || [],
        borderColor: '#9ab89a',
        backgroundColor: 'rgba(154,184,154,0.1)',
        borderWidth: 2,
        fill: false,
        tension: 0.3,
        pointRadius: 3,
        pointBackgroundColor: COLORS.bgEarth,
        pointBorderColor: '#9ab89a',
        pointBorderWidth: 2,
      },
    ],
  };

  // Province distribution
  const provinceEntries = Object.entries(stats.province_breakdown).sort(([,a], [,b]) => b - a);
  const provinceColors = ['#7a9e6e', '#b87a5a', '#c4a84a', '#9ab89a', '#5a6a54', '#7a9e6e99', '#b87a5a99', '#c4a84a99', '#9ab89a99'];
  const provinceBarData = {
    labels: provinceEntries.map(([k]) => PROVINCE_LABELS[k] || k),
    datasets: [{
      label: 'Plots',
      data: provinceEntries.map(([, v]) => v),
      backgroundColor: provinceEntries.map((_, i) => provinceColors[i % provinceColors.length]),
      borderRadius: 4,
    }],
  };

  // Water source breakdown
  const waterEntries = Object.entries(stats.water_source_breakdown).sort(([,a], [,b]) => b - a);
  const waterBarData = {
    labels: waterEntries.map(([k]) => k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()).substring(0, 18)),
    datasets: [{
      label: 'Plots',
      data: waterEntries.map(([, v]) => v),
      backgroundColor: '#5B9BD5b0',
      hoverBackgroundColor: '#5B9BD5',
      borderRadius: 4,
    }],
  };

  // Restoration support
  const supportEntries = Object.entries(stats.restoration_support_breakdown);
  const supportColors: Record<string, string> = {
    very_supportive: '#7a9e6e', supportive: '#9ab89a', neutral: '#c4a84a', opposed: '#b87a5a', very_opposed: '#d44',
  };
  const supportBarData = {
    labels: supportEntries.map(([k]) => k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())),
    datasets: [{
      label: 'Plots',
      data: supportEntries.map(([, v]) => v),
      backgroundColor: supportEntries.map(([k]) => supportColors[k] || '#8a9a84'),
      borderRadius: 4,
    }],
  };

  const metricWater = useAnimatedCounter(stats.total_water_assessments);
  const metricSocio = useAnimatedCounter(stats.total_socioeconomic);
  const metricCarbon = useAnimatedCounter(Math.round(totalCarbon * 10) / 10);

  const metricCards = [
    { label: 'Total Plots', value: metricPlots, suffix: '', icon: <MapPin size={20} />, color: COLORS.accentOlive, iconBg: `${COLORS.accentOlive}20` },
    { label: 'Avg Tree DBH', value: metricDbh, suffix: 'cm', icon: <TreePine size={20} />, color: COLORS.accentGold, iconBg: `${COLORS.accentGold}20` },
    { label: 'Water Assess', value: metricWater, suffix: '', icon: <Droplets size={20} />, color: '#5B9BD5', iconBg: 'rgba(91,155,213,0.15)' },
    { label: 'Total Carbon', value: metricCarbon, suffix: 't', icon: <Users size={20} />, color: '#B088C4', iconBg: 'rgba(176,136,196,0.15)' },
  ];

  return (
    <div
      className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6"
      style={{ backgroundColor: COLORS.bgVoid }}
    >
      {/* Header */}
      <div className="mb-6">
        <h2
          className="text-2xl md:text-3xl font-medium"
          style={{ color: COLORS.textPrimary, fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Survey Analytics
        </h2>
        <p className="text-sm mt-1" style={{ color: COLORS.textSecondary }}>
          Eastern Cape Carbon & Biodiversity Assessment
        </p>
      </div>

      {/* Hero Image Banner */}
      <div className="relative h-40 md:h-48 rounded-2xl overflow-hidden mb-6">
        <img
          src="/hero-aerial.jpg"
          alt="Eastern Cape aerial view"
          className="w-full h-full object-cover"
          style={{ filter: 'brightness(0.5)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to right, rgba(10,14,10,0.8) 0%, transparent 60%)' }}
        />
        <div className="absolute bottom-4 left-5">
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: COLORS.textMuted }}>
            Eastern Cape, South Africa
          </p>
          <p className="text-lg font-semibold" style={{ color: COLORS.textPrimary }}>
            {plots.length} Survey Plots • {stats.total_trees || 0} Trees Measured • {stats.total_soil_samples || 0} Soil Samples
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        {metricCards.map((card, i) => (
          <div
            key={i}
            className="rounded-2xl p-4 md:p-5 animate-slide-up"
            style={{
              backgroundColor: COLORS.bgEarth,
              border: `1px solid ${COLORS.borderSubtle}`,
              animationDelay: `${i * 80}ms`,
              opacity: 0,
              animationFillMode: 'forwards',
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center mb-3"
              style={{ backgroundColor: card.iconBg }}
            >
              <span style={{ color: card.color }}>{card.icon}</span>
            </div>
            <div
              className="text-3xl md:text-4xl font-light"
              style={{
                color: COLORS.textPrimary,
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {card.value}
              {card.suffix && (
                <span className="text-lg ml-0.5" style={{ color: COLORS.textSecondary }}>
                  {card.suffix}
                </span>
              )}
            </div>
            <div className="text-sm mt-1" style={{ color: COLORS.textSecondary }}>
              {card.label}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
        {/* Forest Type Distribution */}
        <div
          className="rounded-2xl p-4 md:p-5 animate-slide-up"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            animationDelay: '320ms',
            opacity: 0,
            animationFillMode: 'forwards',
          }}
        >
          <h3
            className="text-base font-semibold mb-4"
            style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}
          >
            Forest Type Distribution
          </h3>
          <div className="h-56 relative">
            <Doughnut
              data={donutData}
              options={{
                ...chartOptions,
                cutout: '65%',
                plugins: {
                  ...chartOptions.plugins,
                  legend: { display: false },
                },
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span
                className="text-3xl font-light"
                style={{
                  color: COLORS.textPrimary,
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                }}
              >
                {stats.total_plots}
              </span>
              <span className="text-xs uppercase tracking-wider" style={{ color: COLORS.textMuted }}>
                Plots
              </span>
            </div>
          </div>
          {/* Custom legend */}
          <div className="flex flex-wrap gap-3 mt-4 justify-center">
            {forestTypeEntries.map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: FOREST_TYPE_STYLES[k]?.color }}
                />
                <span className="text-xs" style={{ color: COLORS.textSecondary }}>
                  {FOREST_TYPE_STYLES[k]?.label || k}
                </span>
                <span className="text-xs font-medium" style={{ color: COLORS.textPrimary }}>
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* DBH Distribution */}
        <div
          className="rounded-2xl p-4 md:p-5 animate-slide-up"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            animationDelay: '400ms',
            opacity: 0,
            animationFillMode: 'forwards',
          }}
        >
          <h3
            className="text-base font-semibold mb-4"
            style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}
          >
            DBH Distribution
          </h3>
          <div className="h-56">
            <Bar
              data={dbhBarData}
              options={{
                ...chartOptions,
                plugins: { ...chartOptions.plugins, legend: { display: false } },
              }}
            />
          </div>
        </div>

        {/* Species Composition */}
        <div
          className="rounded-2xl p-4 md:p-5 animate-slide-up"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            animationDelay: '480ms',
            opacity: 0,
            animationFillMode: 'forwards',
          }}
        >
          <h3
            className="text-base font-semibold mb-4"
            style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}
          >
            Top Species Composition
          </h3>
          <div className="h-56">
            <Bar
              data={speciesBarData}
              options={{
                ...chartOptions,
                indexAxis: 'y' as const,
                plugins: { ...chartOptions.plugins, legend: { display: false } },
              }}
            />
          </div>
        </div>

        {/* Canopy vs Soil pH */}
        <div
          className="rounded-2xl p-4 md:p-5 animate-slide-up"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            animationDelay: '560ms',
            opacity: 0,
            animationFillMode: 'forwards',
          }}
        >
          <h3
            className="text-base font-semibold mb-4"
            style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}
          >
            Canopy Cover vs Soil pH
          </h3>
          <div className="h-56">
            <Bubble
              data={bubbleData}
              options={{
                ...chartOptions,
                plugins: { ...chartOptions.plugins, legend: { display: true } },
                scales: {
                  ...chartOptions.scales,
                  x: {
                    ...chartOptions.scales.x,
                    title: { display: true, text: 'Canopy Cover (%)', color: CHART_COLORS.text, font: { size: 11 } },
                    min: 0,
                    max: 100,
                  },
                  y: {
                    ...chartOptions.scales.y,
                    title: { display: true, text: 'Soil pH', color: CHART_COLORS.text, font: { size: 11 } },
                    min: 4,
                    max: 8,
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Water Source Distribution */}
      <div
        className="rounded-2xl p-4 md:p-5 mt-4 md:mt-5 animate-slide-up"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
          animationDelay: '560ms',
          opacity: 0,
          animationFillMode: 'forwards',
        }}
      >
        <h3 className="text-base font-semibold mb-4" style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}>
          Water Source Types
        </h3>
        <div className="h-56">
          <Bar data={waterBarData} options={{ ...chartOptions, indexAxis: 'y' as const, plugins: { ...chartOptions.plugins, legend: { display: false } } }} />
        </div>
      </div>

      {/* Restoration Support */}
      <div
        className="rounded-2xl p-4 md:p-5 mt-4 md:mt-5 animate-slide-up"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
          animationDelay: '600ms',
          opacity: 0,
          animationFillMode: 'forwards',
        }}
      >
        <h3 className="text-base font-semibold mb-4" style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}>
          Community Restoration Support
        </h3>
        <div className="h-56">
          <Bar data={supportBarData} options={{ ...chartOptions, plugins: { ...chartOptions.plugins, legend: { display: false } } }} />
        </div>
      </div>

      {/* Province Distribution */}
      <div
        className="rounded-2xl p-4 md:p-5 mt-4 md:mt-5 animate-slide-up"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
          animationDelay: '640ms',
          opacity: 0,
          animationFillMode: 'forwards',
        }}
      >
        <h3 className="text-base font-semibold mb-4" style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}>
          Plots by Province
        </h3>
        <div className="h-56">
          <Bar
            data={provinceBarData}
            options={{
              ...chartOptions,
              indexAxis: 'y' as const,
              plugins: { ...chartOptions.plugins, legend: { display: false } },
            }}
          />
        </div>
      </div>

      {/* Timeline — 7 cumulative curves */}
      <div
        className="rounded-2xl p-4 md:p-5 mt-4 md:mt-5 animate-slide-up"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
          animationDelay: '640ms',
          opacity: 0,
          animationFillMode: 'forwards',
        }}
      >
        <h3
          className="text-base font-semibold mb-4"
          style={{ color: COLORS.textSecondary, fontFamily: "'Inter', sans-serif" }}
        >
          Data Collection Timeline
        </h3>
        <div className="h-72">
          <Line
            data={timelineData}
            options={{
              ...chartOptions,
              interaction: { mode: 'index' as const, intersect: false },
              plugins: {
                ...chartOptions.plugins,
                legend: {
                  labels: { 
                    color: CHART_COLORS.text, 
                    font: { size: 10, family: 'Inter' },
                    boxWidth: 12,
                    padding: 8,
                    usePointStyle: true,
                  },
                  position: 'top' as const,
                },
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}