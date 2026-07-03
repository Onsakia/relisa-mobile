/**
 * Data layer - Backend API only.
 * Fetches exclusively from Django REST API. No local fallback.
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
import { estimateCarbon, getPlotCarbonTotal } from './data';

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

    // ALWAYS try API first - backend database is the single source of truth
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
        const msg = e instanceof Error ? e.message : String(e);
        console.error('API fetch failed:', msg);
        setError(msg);
        // Do NOT fall back to local data - show error instead
        setPlots([]);
        setSource('api');
        setLoading(false);
        return;
      }
    }

    // Offline: show empty with error
    setError('Offline - cannot fetch from backend database');
    setPlots([]);
    setSource('api');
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

    // ALWAYS try API first - backend database is the single source of truth
    if (isOnline() && isApiAvailable()) {
      try {
        const apiStats = await fetchStats();
        setStats(apiStats as StatsSummary);
        setSource('api');
        setLoading(false);
        return;
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error('API stats failed:', msg);
        setError(msg);
        // Do NOT fall back to local computed stats
        setStats(null);
        setSource('api');
        setLoading(false);
        return;
      }
    }

    // Offline: show empty with error
    setError('Offline - cannot fetch stats from backend database');
    setStats(null);
    setSource('api');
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
  const p = apiPlot as Record<string, any>;

  // ═══ CORE FIELDS (from PlotListSerializer) ═══
  // plot_id is the business ID (e.g., "P-MP-060"), id is the DB PK (e.g., 111)
  const plot: Plot = {
    id: (p.plot_id as string) || String(p.id || ''),
    site_name: (p.site_name as string) || '',
    province: (p.province as string) || '',
    date: (p.date as string) || '',
    enumerator: (p.enumerator as string) || '',
    latitude: parseFloat(String(p.latitude ?? 0)) || 0,
    longitude: parseFloat(String(p.longitude ?? 0)) || 0,
    altitude: parseFloat(String(p.altitude ?? 0)) || 0,
    gps_accuracy: parseFloat(String(p.gps_accuracy ?? 0)) || 0,
    gps_point_number: (p.gps_point_number as number) || 0,
    plot_radius: (p.plot_radius as number) || 25,
    dist_water_point: (p.dist_water_point as string) || '',
    dist_settlement: (p.dist_settlement as string) || '',
    forest_type: (p.forest_type as string) || '',
    trees_count_est: (p.trees_count_est as number) || 0,
    total_trees: (p.total_trees as number) || 0,
    total_waypoints: (p.total_waypoints as number) || 0,
    trees: [],
    transects: [],
    num_transects: 0,
    soil_samples: [],
    samples_collected: (p.samples_collected as number) || 0,
    habitat_condition: (p.habitat_condition as string) || '',
    canopy_cover: (p.canopy_cover as number) || 0,
    carbon_standard: (p.carbon_standard as string) || '',
    land_tenure: (p.land_tenure as string) || '',
    community_consult: (p.community_consult as string) || '',
    soil_coverage: (p.soil_coverage as number) || 0,
  };

  // ═══ NESTED DATA (from PlotDetailSerializer or expanded list) ═══
  // These may be present if the endpoint returns nested data

  // Trees
  if (p.trees && Array.isArray(p.trees)) {
    plot.trees = (p.trees as Array<Record<string, unknown>>).map(t => ({
      tree_id: (t.tree_id as string) || String(t.id || ''),
      tree_num: (t.tree_num as number) || 0,
      gps_waypoint_number: (t.gps_waypoint_number as number) || 0,
      species: (t.species as string) || '',
      status: (t.tree_status as string) || 'live',
      dbh: parseFloat(String(t.dbh || 0)),
      height: parseFloat(String(t.height || 0)),
      crown_width_n: parseFloat(String((t as Record<string, unknown>).crown_width_n || 0)),
      crown_width_e: parseFloat(String((t as Record<string, unknown>).crown_width_e || 0)),
    }));
    plot.total_trees = plot.trees.length;
  }

  // Transects (with species_observations and grass_samples)
  if (p.transects && Array.isArray(p.transects)) {
    plot.transects = (p.transects as Array<Record<string, unknown>>).map(tr => {
      const transect: Transect = {
        transect_id: (tr.transect_id as string) || String(tr.id || ''),
        transect_num: (tr.transect_num as number) || 0,
        species_observations: [],
        grass_samples: [],
      };

      // species_obs in API → species_observations in frontend
      const speciesObs = (tr.species_obs as Array<Record<string, unknown>>) || [];
      transect.species_observations = speciesObs.map(so => ({
        observation_num: (so.observation_num as number) || 0,
        gps_waypoint_number: (so.gps_waypoint_number as number) || 0,
        bio_type: (so.bio_type as string) || '',
        species: (so.species as string) || '',
        abundance: (so.abundance as number) || 0,
        threat_status: (so.threat_status as string) || '',
      }));

      // grass_samples
      const grassSamples = (tr.grass_samples as Array<Record<string, unknown>>) || [];
      transect.grass_samples = grassSamples.map(gs => ({
        sample_num: (gs.sample_num as number) || 0,
        gps_waypoint_number: (gs.gps_waypoint_number as number) || 0,
        species: (gs.grass_species as string) || (gs.species as string) || '',
        weight: parseFloat(String(gs.grass_weight || gs.weight || 0)),
        last_burned: (gs.last_burned as string) || '',
      }));

      return transect;
    });
    plot.num_transects = plot.transects.length;
  }

  // Soil samples
  if (p.soil_samples && Array.isArray(p.soil_samples)) {
    plot.soil_samples = (p.soil_samples as Array<Record<string, unknown>>).map(s => ({
      point_id: (s.point_id as string) || String(s.id || ''),
      point_num: (s.point_num as number) || 0,
      gps_waypoint_number: (s.gps_waypoint_number as number) || 0,
      depth_class: (s.depth_class as string) || 'topsoil',
      depth_cm: parseFloat(String(s.depth_cm || 0)),
      texture: (s.soil_texture as string) || (s.texture as string) || 'loam',
      bulk_density: parseFloat(String(s.bulk_density || 0)) || 0,
      ph: parseFloat(String(s.soil_ph || s.ph || 0)) || 0,
    }));
    plot.samples_collected = plot.soil_samples.length;
  }

  // Water assessment
  if (p.water_assessment && typeof p.water_assessment === 'object' && p.water_assessment !== null) {
    const wa = p.water_assessment as Record<string, unknown>;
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
      water_extraction_uses: (wa.water_extraction_uses_list as string[]) || (wa.water_extraction_uses as string[]) || [],
      downstream_impacts: (wa.downstream_impacts as string) || '',
      water_notes: (wa.water_notes as string) || '',
    };
  }

  // Socioeconomic
  if (p.socioeconomic && typeof p.socioeconomic === 'object' && p.socioeconomic !== null) {
    const se = p.socioeconomic as Record<string, unknown>;
    plot.socioeconomic = {
      community_type: (se.community_type as string) || '',
      households_nearby: (se.households_nearby as number) ?? null,
      population_estimate: (se.population_estimate as number) ?? null,
      tenure_security: (se.tenure_security as string) || '',
      land_use_current: (se.land_use_current as string) || '',
      land_use_history: (se.land_use_history_list as string[]) || (se.land_use_history as string[]) || [],
      livelihood_activities: (se.livelihood_activities_list as string[]) || (se.livelihood_activities as string[]) || [],
      primary_income_source: (se.primary_income_source as string) || '',
      household_income_level: (se.household_income_level as string) || '',
      community_restoration_awareness: (se.community_restoration_awareness as string) || '',
      restoration_support: (se.restoration_support as string) || '',
      expected_restoration_benefits: (se.expected_benefits_list as string[]) || (se.expected_restoration_benefits as string[]) || [],
      willingness_to_participate: (se.willingness_to_participate as string) || '',
      traditional_leadership_involved: (se.traditional_leadership_involved as string) || '',
      indigenous_practices_present: (se.indigenous_practices_present as string) || '',
      indigenous_practices_types: (se.indigenous_practices_list as string[]) || (se.indigenous_practices_types as string[]) || [],
      traditional_knowledge_notes: (se.traditional_knowledge_notes as string) || '',
      capacity_building_needs: (se.capacity_needs_list as string[]) || (se.capacity_building_needs as string[]) || [],
      job_creation_potential: (se.job_creation_potential as string) || '',
      gender_balance_participation: (se.gender_balance_participation as string) || '',
      restoration_challenges: (se.restoration_challenges_list as string[]) || (se.restoration_challenges as string[]) || [],
      fire_risk_level: (se.fire_risk_level as string) || '',
      invasive_species_threats: (se.invasive_species_list as string[]) || (se.invasive_species_threats as string[]) || [],
      socioeconomic_notes: (se.socioeconomic_notes as string) || '',
    };
  }

  // Recalculate total_waypoints from actual data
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