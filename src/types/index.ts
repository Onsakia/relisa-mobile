// ==================== TREE ====================
export interface Tree {
  tree_id: string;
  tree_num: number;
  gps_waypoint_number: number;
  species: string;
  status: string;
  dbh: number;
  height: number;
  crown_width_n: number;
  crown_width_e: number;
}

// ==================== SPECIES OBSERVATION ====================
export interface SpeciesObservation {
  observation_num: number;
  gps_waypoint_number: number;
  bio_type: string;
  species: string;
  abundance: number;
  threat_status: string;
}

// ==================== GRASS BIOMASS SAMPLE ====================
export interface GrassSample {
  sample_num: number;
  gps_waypoint_number: number;
  species: string;
  weight: number;
  last_burned: string;
}

// ==================== TRANSECT ====================
export interface Transect {
  transect_id: string;
  transect_num: number;
  species_observations: SpeciesObservation[];
  grass_samples: GrassSample[];
}

// ==================== SOIL SAMPLE ====================
export interface SoilSample {
  point_id: string;
  point_num: number;
  gps_waypoint_number: number;
  depth_class: string;
  depth_cm: number;
  texture: string;
  bulk_density: number;
  ph: number;
}

// ==================== WATER / HYDROLOGY ====================
export interface WaterAssessment {
  water_source_type: string;
  water_source_name: string;
  water_source_gps: { lat: number; lng: number } | null;
  flow_regime: string;
  seasonal_availability: string;
  water_ph: number | null;
  water_temperature: number | null;
  water_turbidity_ntu: number | null;
  electrical_conductivity: number | null;
  water_quality_category: string;
  riparian_veg_condition: string;
  stream_bank_erosion: string;
  wetland_type: string;
  wetland_condition: string;
  wetland_width_m: number | null;
  water_extraction_uses: string[];
  downstream_impacts: string;
  water_notes: string;
}

// ==================== SOCIO-ECONOMIC ====================
export interface SocioEconomic {
  community_type: string;
  households_nearby: number | null;
  population_estimate: number | null;
  tenure_security: string;
  land_use_current: string;
  land_use_history: string[];
  livelihood_activities: string[];
  primary_income_source: string;
  household_income_level: string;
  community_restoration_awareness: string;
  restoration_support: string;
  expected_restoration_benefits: string[];
  willingness_to_participate: string;
  traditional_leadership_involved: string;
  indigenous_practices_present: string;
  indigenous_practices_types: string[];
  traditional_knowledge_notes: string;
  capacity_building_needs: string[];
  job_creation_potential: string;
  gender_balance_participation: string;
  restoration_challenges: string[];
  fire_risk_level: string;
  invasive_species_threats: string[];
  socioeconomic_notes: string;
}

// ==================== MAIN PLOT ====================
export interface Plot {
  id: string;
  site_name: string;
  province: string;
  date: string;
  enumerator: string;
  latitude: number;
  longitude: number;
  altitude: number;
  gps_accuracy: number;
  gps_point_number: number;
  plot_radius: number;
  dist_water_point: string;
  dist_settlement: string;
  forest_type: string;
  trees_count_est: number;
  total_trees: number;
  total_waypoints: number;
  trees: Tree[];
  transects: Transect[];
  num_transects: number;
  soil_samples: SoilSample[];
  samples_collected: number;
  habitat_condition: string;
  canopy_cover: number;
  carbon_standard: string;
  land_tenure: string;
  community_consult: string;
  soil_coverage: number;
  water_assessment?: WaterAssessment;
  socioeconomic?: SocioEconomic;
}

// ==================== VIEW ====================
export type ViewType = 'map' | 'statistics' | 'table' | 'collect';

// ==================== FOREST TYPE STYLE ====================
export interface ForestTypeStyle {
  color: string;
  bg: string;
  label: string;
}

// ==================== STATS ====================
export interface StatsSummary {
  total_plots: number;
  total_trees_measured: number;
  avg_dbh: number;
  avg_canopy_cover: number;
  total_species_observed: number;
  total_soil_samples: number;
  total_transects: number;
  total_grass_samples: number;
  total_species_obs: number;
  total_water_assessments: number;
  total_socioeconomic: number;
  avg_ph: number;
  forest_type_breakdown: Record<string, number>;
  province_breakdown: Record<string, number>;
  species_counts: Record<string, number>;
  dbh_distribution: number[];
  dbh_labels: string[];
  timeline_labels: string[];
  timeline_plots: number[];
  timeline_samples: number[];
  canopy_ph_data: Array<{ x: number; y: number; r: number; forest_type: string }>;
  water_source_breakdown: Record<string, number>;
  livelihood_breakdown: Record<string, number>;
  restoration_support_breakdown: Record<string, number>;
}
