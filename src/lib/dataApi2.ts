/**
 * Data layer that integrates local mock data with backend API.
 * Fetches from API when online, falls back to local plots.json when offline.
 * 
 * Security model:
 * - Read operations (plots, stats, layers): Public access, no auth required
 * - Write operations (upload, submit survey): Requires authentication
 * 
 * This is the unified data source for all components.
 */
import { useState, useEffect, useCallback } from 'react';
import type { Plot, StatsSummary } from '@/types';
import { fetchPlots, fetchStats, isAuthenticated } from './api';
import { isOnline, isApiAvailable } from './sync';
import localPlotsData from '@/data/plots.json';
import { computeStats as computeLocalStats, estimateCarbon, getPlotCarbonTotal } from './data';

// ═══════════════════════════════════════════════════════════════
//  HOOK: usePlots - Fetches plots from API (public read)
// ═══════════════════════════════════════════════════════════════

export interface UsePlotsResult {
  plots: Plot[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  source: 'api' | 'local';
}

export function usePlots(province?: string): UsePlotsResult {
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'api' | 'local'>('local');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Try API first if online (public read - no auth required)
    if (isOnline() && isApiAvailable()) {
      try {
        const response = await fetchPlots(province ? { province } : undefined);
        const apiPlots = (response.results || []) as unknown[];
        // Transform API plots to match frontend Plot type
        const transformed = apiPlots.map(p => transformApiPlot(p as Record<string, unknown>));
        setPlots(transformed);
        setSource('api');
        setLoading(false);
        return;
      } catch (e: unknown) {
        // Fall through to local data
        console.warn('API fetch failed, using local data:', e);
      }
    }

    // Use local data as fallback
    const localPlots = (localPlotsData as Plot[]).filter(p => {
      if (!province) return true;
      return p.province === province;
    });
    setPlots(localPlots);
    setSource('local');
    setLoading(false);
  }, [province]);

  useEffect(() => {
    load();
  }, [load]);

  return { plots, loading, error, refetch: load, source };
}

// ═══════════════════════════════════════════════════════════════
//  HOOK: useStats - Fetches stats from API (public read)
// ═══════════════════════════════════════════════════════════════

export interface UseStatsResult {
  stats: StatsSummary | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  source: 'api' | 'local';
}

export function useStats(): UseStatsResult {
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'api' | 'local'>('local');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Try API first if online (public read - no auth required)
    if (isOnline() && isApiAvailable()) {
      try {
        const apiStats = await fetchStats();
        setStats(apiStats as StatsSummary);
        setSource('api');
        setLoading(false);
        return;
      } catch (e: unknown) {
        console.warn('API stats failed, using local:', e);
      }
    }

    // Fallback to local computed stats from plots.json
    setStats(computeLocalStats());
    setSource('local');
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, loading, error, refetch: load, source };
}

// ═══════════════════════════════════════════════════════════════
//  AUTH STATUS HOOK
// ═══════════════════════════════════════════════════════════════

export function useAuthStatus(): { isLoggedIn: boolean; canWrite: boolean } {
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());

  useEffect(() => {
    // Check auth status periodically
    const interval = setInterval(() => {
      setIsLoggedIn(isAuthenticated());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return { isLoggedIn, canWrite: isLoggedIn };
}

// ═══════════════════════════════════════════════════════════════
//  API PLOT TRANSFORMATION
// ═══════════════════════════════════════════════════════════════

function transformApiPlot(apiPlot: Record<string, unknown>): Plot {
  // Convert API response (snake_case with Django conventions)
  // to frontend Plot type (camelCase/snake_case mix)
  const plot = apiPlot as unknown as Plot;

  // Ensure latitude/longitude are set
  if (!plot.latitude && apiPlot.latitude) {
    plot.latitude = apiPlot.latitude as number;
  }
  if (!plot.longitude && apiPlot.longitude) {
    plot.longitude = apiPlot.longitude as number;
  }

  // Ensure nested arrays exist
  if (!plot.trees) plot.trees = [];
  if (!plot.transects) plot.transects = [];
  if (!plot.soil_samples) plot.soil_samples = [];

  // Transform API nested data to frontend format
  if (apiPlot.trees && Array.isArray(apiPlot.trees)) {
    plot.trees = (apiPlot.trees as Array<Record<string, unknown>>).map(t => ({
      tree_id: (t.tree_id as string) || '',
      tree_num: (t.tree_num as number) || 0,
      gps_waypoint_number: (t.gps_waypoint_number as number) || 0,
      species: (t.species as string) || '',
      status: (t.tree_status as string) || 'live',
      dbh: parseFloat(String(t.dbh || 0)),
      height: parseFloat(String(t.height || 0)),
      crown_width_n: parseFloat(String((t as Record<string, unknown>).crown_width_n || 0)),
      crown_width_e: parseFloat(String((t as Record<string, unknown>).crown_width_e || 0)),
    }));
  }

  if (apiPlot.soil_samples && Array.isArray(apiPlot.soil_samples)) {
    plot.soil_samples = (apiPlot.soil_samples as Array<Record<string, unknown>>).map(s => ({
      point_id: (s.point_id as string) || '',
      point_num: (s.point_num as number) || 0,
      gps_waypoint_number: (s.gps_waypoint_number as number) || 0,
      depth_class: (s.depth_class as string) || 'topsoil',
      depth_cm: parseFloat(String(s.depth_cm || 0)),
      texture: (s.soil_texture as string) || 'loam',
      bulk_density: parseFloat(String(s.bulk_density || 0)) || 0,
      ph: parseFloat(String(s.soil_ph || 0)) || 0,
    }));
  }

  if (apiPlot.transects && Array.isArray(apiPlot.transects)) {
    plot.transects = (apiPlot.transects as Array<Record<string, unknown>>).map(tr => ({
      transect_id: (tr.transect_id as string) || '',
      transect_num: (tr.transect_num as number) || 0,
      species_observations: ((tr.species_obs as Array<Record<string, unknown>>) || []).map(so => ({
        observation_num: (so.observation_num as number) || 0,
        gps_waypoint_number: (so.gps_waypoint_number as number) || 0,
        bio_type: (so.bio_type as string) || '',
        species: (so.species as string) || '',
        abundance: (so.abundance as number) || 0,
        threat_status: (so.threat_status as string) || '',
      })),
      grass_samples: ((tr.grass_samples as Array<Record<string, unknown>>) || []).map(gs => ({
        sample_num: (gs.sample_num as number) || 0,
        gps_waypoint_number: (gs.gps_waypoint_number as number) || 0,
        species: (gs.grass_species as string) || '',
        weight: parseFloat(String(gs.grass_weight || 0)),
        last_burned: (gs.last_burned as string) || '',
      })),
    }));
  }

  // Transform water assessment
  if (apiPlot.water_assessment && typeof apiPlot.water_assessment === 'object') {
    const wa = apiPlot.water_assessment as Record<string, unknown>;
    plot.water_assessment = {
      water_source_type: (wa.water_source_type as string) || '',
      water_source_name: (wa.water_source_name as string) || '',
      water_source_gps: wa.water_source_gps as { lat: number; lng: number } | null,
      flow_regime: (wa.flow_regime as string) || '',
      seasonal_availability: (wa.seasonal_availability as string) || '',
      water_ph: (wa.water_ph as number) ?? null,
      water_temperature: (wa.water_temperature as number) ?? null,
      water_turbidity_ntu: (wa.water_turbidity_ntu as number) ?? null,
      electrical_conductivity: (wa.electrical_conductivity as number) ?? null,
      water_quality_category: (wa.water_quality_category as string) || '',
      riparian_veg_condition: (wa.riparian_veg_condition as string) || '',
      stream_bank_erosion: (wa.stream_bank_erosion as string) || '',
      wetland_type: (wa.wetland_type as string) || '',
      wetland_condition: (wa.wetland_condition as string) || '',
      wetland_width_m: (wa.wetland_width_m as number) ?? null,
      water_extraction_uses: (wa.water_extraction_uses_list as string[]) || [],
      downstream_impacts: (wa.downstream_impacts as string) || '',
      water_notes: (wa.water_notes as string) || '',
    };
  }

  // Transform socioeconomic
  if (apiPlot.socioeconomic && typeof apiPlot.socioeconomic === 'object') {
    const se = apiPlot.socioeconomic as Record<string, unknown>;
    plot.socioeconomic = {
      community_type: (se.community_type as string) || '',
      households_nearby: (se.households_nearby as number) ?? null,
      population_estimate: (se.population_estimate as number) ?? null,
      tenure_security: (se.tenure_security as string) || '',
      land_use_current: (se.land_use_current as string) || '',
      land_use_history: (se.land_use_history_list as string[]) || [],
      livelihood_activities: (se.livelihood_activities_list as string[]) || [],
      primary_income_source: (se.primary_income_source as string) || '',
      household_income_level: (se.household_income_level as string) || '',
      community_restoration_awareness: (se.community_restoration_awareness as string) || '',
      restoration_support: (se.restoration_support as string) || '',
      expected_restoration_benefits: (se.expected_benefits_list as string[]) || [],
      willingness_to_participate: (se.willingness_to_participate as string) || '',
      traditional_leadership_involved: (se.traditional_leadership_involved as string) || '',
      indigenous_practices_present: (se.indigenous_practices_present as string) || '',
      indigenous_practices_types: (se.indigenous_practices_list as string[]) || [],
      traditional_knowledge_notes: (se.traditional_knowledge_notes as string) || '',
      capacity_building_needs: (se.capacity_needs_list as string[]) || [],
      job_creation_potential: (se.job_creation_potential as string) || '',
      gender_balance_participation: (se.gender_balance_participation as string) || '',
      restoration_challenges: (se.restoration_challenges_list as string[]) || [],
      fire_risk_level: (se.fire_risk_level as string) || '',
      invasive_species_threats: (se.invasive_species_list as string[]) || [],
      socioeconomic_notes: (se.socioeconomic_notes as string) || '',
    };
  }

  // Ensure computed fields
  plot.total_trees = plot.trees?.length || 0;
  plot.num_transects = plot.transects?.length || 0;
  plot.samples_collected = plot.soil_samples?.length || 0;

  // Calculate total_waypoints
  const treeWps = plot.trees?.length || 0;
  const speciesWps = plot.transects?.reduce((s, t) => s + (t.species_observations?.length || 0), 0) || 0;
  const grassWps = plot.transects?.reduce((s, t) => s + (t.grass_samples?.length || 0), 0) || 0;
  const soilWps = plot.soil_samples?.length || 0;
  plot.total_waypoints = 1 + treeWps + speciesWps + grassWps + soilWps;

  return plot;
}

// ═══════════════════════════════════════════════════════════════
//  DATA HELPERS (re-export from local data with API awareness)
// ═══════════════════════════════════════════════════════════════

export { estimateCarbon, getPlotCarbonTotal };

export function getPlotById(plots: Plot[], id: string): Plot | undefined {
  return plots.find(p => p.id === id);
}

export function searchPlots(plots: Plot[], query: string): Plot[] {
  const q = query.toLowerCase();
  return plots.filter(p =>
    p.id.toLowerCase().includes(q) ||
    p.site_name.toLowerCase().includes(q) ||
    p.forest_type.toLowerCase().includes(q) ||
    p.enumerator.toLowerCase().includes(q) ||
    p.province.toLowerCase().includes(q)
  );
}

export function getPlotsByProvince(plots: Plot[], province: string): Plot[] {
  return plots.filter(p => p.province === province);
}

export function getPlotsByForestType(plots: Plot[], type: string): Plot[] {
  return plots.filter(p => p.forest_type === type);
}