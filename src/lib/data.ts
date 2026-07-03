import type { Plot, StatsSummary, WaterAssessment, SocioEconomic } from '@/types';
import plotsData from '@/data/plots.json';

const plots: Plot[] = plotsData as Plot[];

export function getAllPlots(): Plot[] { return plots; }
export function getPlotById(id: string): Plot | undefined { return plots.find(p => p.id === id); }
export function getPlotsByForestType(type: string): Plot[] { return plots.filter(p => p.forest_type === type); }
export function getPlotsByProvince(province: string): Plot[] { return plots.filter(p => p.province === province); }

export function searchPlots(query: string): Plot[] {
  const q = query.toLowerCase();
  return plots.filter(p =>
    p.id.toLowerCase().includes(q) || p.site_name.toLowerCase().includes(q) ||
    p.forest_type.toLowerCase().includes(q) || p.enumerator.toLowerCase().includes(q) || p.province.toLowerCase().includes(q)
  );
}

export function estimateCarbon(tree: { dbh: number; height: number }): number {
  const rho = 0.6;
  const agb = 0.0673 * Math.pow(rho * Math.pow(tree.dbh, 2) * tree.height, 0.976);
  return Math.round(agb * 1.85 * 100) / 100;
}

export function getPlotCarbonTotal(plot: Plot): number {
  return Math.round(plot.trees.reduce((s, t) => s + estimateCarbon(t), 0) * 100) / 100;
}

function countOccurrences(items: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  items.forEach(item => { counts[item] = (counts[item] || 0) + 1; });
  return counts;
}

function flattenMultiSelect(plots: Plot[], field: 'water_extraction_uses' | 'livelihood_activities' | 'expected_restoration_benefits' | 'restoration_challenges' | 'invasive_species_threats' | 'land_use_history' | 'indigenous_practices_types' | 'capacity_building_needs'): string[] {
  const all: string[] = [];
  plots.forEach(p => {
    if (field === 'water_extraction_uses' && p.water_assessment?.water_extraction_uses) all.push(...p.water_assessment.water_extraction_uses);
    if (field === 'livelihood_activities' && p.socioeconomic?.livelihood_activities) all.push(...p.socioeconomic.livelihood_activities);
    if (field === 'expected_restoration_benefits' && p.socioeconomic?.expected_restoration_benefits) all.push(...p.socioeconomic.expected_restoration_benefits);
    if (field === 'restoration_challenges' && p.socioeconomic?.restoration_challenges) all.push(...p.socioeconomic.restoration_challenges);
    if (field === 'invasive_species_threats' && p.socioeconomic?.invasive_species_threats) all.push(...p.socioeconomic.invasive_species_threats);
    if (field === 'land_use_history' && p.socioeconomic?.land_use_history) all.push(...p.socioeconomic.land_use_history);
    if (field === 'indigenous_practices_types' && p.socioeconomic?.indigenous_practices_types) all.push(...p.socioeconomic.indigenous_practices_types);
    if (field === 'capacity_building_needs' && p.socioeconomic?.capacity_building_needs) all.push(...p.socioeconomic.capacity_building_needs);
  });
  return all;
}

export function computeStats(): StatsSummary {
  const total_plots = plots.length;
  const total_trees_measured = plots.reduce((s, p) => s + p.total_trees, 0);
  const allTrees = plots.flatMap(p => p.trees);
  const avg_dbh = allTrees.length > 0 ? Math.round((allTrees.reduce((s, t) => s + t.dbh, 0) / allTrees.length) * 100) / 100 : 0;
  const avg_canopy_cover = Math.round((plots.reduce((s, p) => s + p.canopy_cover, 0) / (plots.length || 1)) * 10) / 10;

  const speciesSet = new Set<string>();
  plots.forEach(p => { p.trees.forEach(t => speciesSet.add(t.species)); p.transects.forEach(tr => tr.species_observations.forEach(so => speciesSet.add(so.species))); });
  const total_species_observed = speciesSet.size;
  const total_soil_samples = plots.reduce((s, p) => s + p.samples_collected, 0);
  const total_transects = plots.reduce((s, p) => s + p.num_transects, 0);
  const total_grass_samples = plots.reduce((s, p) => s + p.transects.reduce((ts, t) => ts + t.grass_samples.length, 0), 0);
  const total_species_obs = plots.reduce((s, p) => s + p.transects.reduce((ts, t) => ts + t.species_observations.length, 0), 0);
  const total_water_assessments = plots.filter(p => p.water_assessment).length;
  const total_socioeconomic = plots.filter(p => p.socioeconomic).length;

  const allSoil = plots.flatMap(p => p.soil_samples);
  const avg_ph = allSoil.length > 0 ? Math.round((allSoil.reduce((s, ss) => s + (ss.ph || 0), 0) / allSoil.length) * 100) / 100 : 0;

  const forest_type_breakdown: Record<string, number> = {};
  plots.forEach(p => { forest_type_breakdown[p.forest_type] = (forest_type_breakdown[p.forest_type] || 0) + 1; });

  const province_breakdown: Record<string, number> = {};
  plots.forEach(p => { province_breakdown[p.province] = (province_breakdown[p.province] || 0) + 1; });

  const species_counts: Record<string, number> = {};
  plots.forEach(p => p.trees.forEach(t => { species_counts[t.species] = (species_counts[t.species] || 0) + 1; }));

  const dbh_labels = ['5-15', '15-25', '25-35', '35-45', '45-55', '55+'];
  const dbhDistribution = [0, 0, 0, 0, 0, 0];
  allTrees.forEach(t => { if (t.dbh < 15) dbhDistribution[0]++; else if (t.dbh < 25) dbhDistribution[1]++; else if (t.dbh < 35) dbhDistribution[2]++; else if (t.dbh < 45) dbhDistribution[3]++; else if (t.dbh < 55) dbhDistribution[4]++; else dbhDistribution[5]++; });

  // Timeline — 7 cumulative curves for all sample types
  const dateMap = new Map<string, { plots: number; samples: number; trees: number; water: number; socio: number; species_obs: number; grass: number }>();
  plots.forEach(p => {
    const d = p.date;
    const ex = dateMap.get(d) || { plots: 0, samples: 0, trees: 0, water: 0, socio: 0, species_obs: 0, grass: 0 };
    ex.plots += 1;
    ex.samples += p.samples_collected;
    ex.trees += p.total_trees;
    ex.water += p.water_assessment ? 1 : 0;
    ex.socio += p.socioeconomic ? 1 : 0;
    ex.species_obs += p.transects.reduce((ts, t) => ts + (t.species_observations?.length || 0), 0);
    ex.grass += p.transects.reduce((ts, t) => ts + (t.grass_samples?.length || 0), 0);
    dateMap.set(d, ex);
  });
  const sortedDates = Array.from(dateMap.keys()).sort();
  let cumPlots = 0, cumSamples = 0, cumTrees = 0, cumWater = 0, cumSocio = 0, cumSpecies = 0, cumGrass = 0;
  const timeline_labels = sortedDates;
  const timeline_plots: number[] = [];
  const timeline_samples: number[] = [];
  const timeline_trees: number[] = [];
  const timeline_water: number[] = [];
  const timeline_socio: number[] = [];
  const timeline_species_obs: number[] = [];
  const timeline_grass: number[] = [];
  sortedDates.forEach(d => {
    const v = dateMap.get(d)!;
    cumPlots += v.plots;
    cumSamples += v.samples;
    cumTrees += v.trees;
    cumWater += v.water;
    cumSocio += v.socio;
    cumSpecies += v.species_obs;
    cumGrass += v.grass;
    timeline_plots.push(cumPlots);
    timeline_samples.push(cumSamples);
    timeline_trees.push(cumTrees);
    timeline_water.push(cumWater);
    timeline_socio.push(cumSocio);
    timeline_species_obs.push(cumSpecies);
    timeline_grass.push(cumGrass);
  });

  const canopy_ph_data = plots.map(p => ({
    x: p.canopy_cover, y: p.soil_samples.length > 0 ? p.soil_samples.reduce((s, ss) => s + (ss.ph || 0), 0) / p.soil_samples.length : 0,
    r: p.total_trees * 1.5 + 4, forest_type: p.forest_type,
  }));

  const water_source_breakdown: Record<string, number> = {};
  plots.forEach(p => { if (p.water_assessment?.water_source_type) water_source_breakdown[p.water_assessment.water_source_type] = (water_source_breakdown[p.water_assessment.water_source_type] || 0) + 1; });

  const livelihood_breakdown = countOccurrences(flattenMultiSelect(plots, 'livelihood_activities'));
  const restoration_support_breakdown: Record<string, number> = {};
  plots.forEach(p => { if (p.socioeconomic?.restoration_support) restoration_support_breakdown[p.socioeconomic.restoration_support] = (restoration_support_breakdown[p.socioeconomic.restoration_support] || 0) + 1; });

  return {
    total_plots, total_trees_measured, avg_dbh, avg_canopy_cover, total_species_observed,
    total_soil_samples, total_transects, total_grass_samples, total_species_obs,
    total_water_assessments, total_socioeconomic, avg_ph, forest_type_breakdown,
    province_breakdown, species_counts, dbh_distribution: dbhDistribution, dbh_labels,
    timeline_labels, timeline_plots, timeline_samples, timeline_trees, timeline_water,
    timeline_socio, timeline_species_obs, timeline_grass,
    canopy_ph_data, water_source_breakdown, livelihood_breakdown, restoration_support_breakdown,
  };
}

export function emptyWaterAssessment(): WaterAssessment {
  return {
    water_source_type: '', water_source_name: '', water_source_gps: null,
    flow_regime: '', seasonal_availability: '', water_ph: null, water_temperature: null,
    water_turbidity_ntu: null, electrical_conductivity: null, water_quality_category: '',
    riparian_veg_condition: '', stream_bank_erosion: '', wetland_type: '',
    wetland_condition: '', wetland_width_m: null, water_extraction_uses: [],
    downstream_impacts: '', water_notes: '',
  };
}

export function emptySocioEconomic(): SocioEconomic {
  return {
    community_type: '', households_nearby: null, population_estimate: null,
    tenure_security: '', land_use_current: '', land_use_history: [],
    livelihood_activities: [], primary_income_source: '', household_income_level: '',
    community_restoration_awareness: '', restoration_support: '',
    expected_restoration_benefits: [], willingness_to_participate: '',
    traditional_leadership_involved: '', indigenous_practices_present: '',
    indigenous_practices_types: [], traditional_knowledge_notes: '',
    capacity_building_needs: [], job_creation_potential: '',
    gender_balance_participation: '', restoration_challenges: [],
    fire_risk_level: '', invasive_species_threats: [], socioeconomic_notes: '',
  };
}