// Forest type colors matching design tokens
export const FOREST_TYPE_STYLES: Record<string, { color: string; bg: string; label: string }> = {
  afrotemperate: { color: '#7a9e6e', bg: 'rgba(122, 158, 110, 0.15)', label: 'Afrotemperate Forest' },
  thicket: { color: '#b87a5a', bg: 'rgba(184, 122, 90, 0.15)', label: 'Albany Thicket' },
  savanna: { color: '#c4a84a', bg: 'rgba(196, 168, 74, 0.15)', label: 'Savanna Woodland' },
  grassland: { color: '#9ab89a', bg: 'rgba(154, 184, 154, 0.15)', label: 'Grassland' },
  plantation: { color: '#5a6a54', bg: 'rgba(90, 106, 84, 0.15)', label: 'Commercial Plantation' },
};

// Forest type images
export const FOREST_TYPE_IMAGES: Record<string, string> = {
  afrotemperate: '/forest-afrotemperate.jpg',
  thicket: '/forest-thicket.jpg',
  savanna: '/forest-savanna.jpg',
  grassland: '/forest-grassland.jpg',
  plantation: '/forest-plantation.jpg',
};

// Design tokens
export const COLORS = {
  bgVoid: '#0a0e0a',
  bgEarth: '#121a12',
  bgMoss: '#1a2e1a',
  bgCanopy: '#0f1f0f',
  textPrimary: '#e8f0e6',
  textSecondary: '#8a9a84',
  textMuted: '#5a6a54',
  accentOlive: '#7a9e6e',
  accentGold: '#c4a84a',
  accentTerracotta: '#b87a5a',
  accentSage: '#9ab89a',
  borderSubtle: '#1f2f1f',
  borderMedium: '#2a3f2a',
};

// Chart colors for dark theme
export const CHART_COLORS = {
  grid: 'rgba(31, 47, 31, 0.6)',
  text: '#8a9a84',
  tooltipBg: '#121a12',
  tooltipBorder: '#2a3f2a',
  tooltipText: '#e8f0e6',
};

// ==================== ALL SOUTH AFRICA PROVINCES ====================
export const PROVINCE_LABELS: Record<string, string> = {
  eastern_cape: 'Eastern Cape',
  free_state: 'Free State',
  gauteng: 'Gauteng',
  kwazulu_natal: 'KwaZulu-Natal',
  limpopo: 'Limpopo',
  mpumalanga: 'Mpumalanga',
  northern_cape: 'Northern Cape',
  north_west: 'North West',
  western_cape: 'Western Cape',
  other: 'Other (Specify)',
};

// Province approximate centers for map auto-centering [lat, lng]
export const PROVINCE_CENTERS: Record<string, [number, number]> = {
  eastern_cape: [-32.0, 27.0],
  free_state: [-28.5, 27.0],
  gauteng: [-26.0, 28.0],
  kwazulu_natal: [-28.5, 30.5],
  limpopo: [-23.5, 29.5],
  mpumalanga: [-25.5, 30.5],
  northern_cape: [-29.0, 22.0],
  north_west: [-26.0, 26.0],
  western_cape: [-33.5, 20.0],
};

// ==================== FOREST TYPE ====================
export const FOREST_TYPE_LABELS: Record<string, string> = {
  afrotemperate: 'Afrotemperate Forest',
  thicket: 'Albany Thicket',
  savanna: 'Savanna Woodland',
  grassland: 'Grassland',
  plantation: 'Commercial Plantation',
  other: 'Other (Specify)',
};

// ==================== WATER DISTANCE ====================
export const WATER_DIST_LABELS: Record<string, string> = {
  less_200m: '0-200m (Very close)',
  '200_600m': '200-600m (Moderate)',
  beyond_600m: 'Beyond 600m (Distant)',
};

// ==================== SETTLEMENT DISTANCE ====================
export const SETTLEMENT_DIST_LABELS: Record<string, string> = {
  less_500m: '0-500m (Very close)',
  '500_1500m': '500m-1.5km (Moderate)',
  beyond_1500m: 'More than 1.5km (Remote)',
};

// ==================== HABITAT CONDITION ====================
export const HABITAT_CONDITION_LABELS: Record<string, string> = {
  pristine: 'Pristine/Natural',
  good: 'Good Condition',
  moderate: 'Moderate Degradation',
  degraded: 'Degraded',
  other: 'Other (Specify)',
};

// ==================== CARBON STANDARDS ====================
export const CARBON_STANDARD_LABELS: Record<string, string> = {
  ccb: 'CCB (Climate, Community & Biodiversity)',
  vcs: 'VCS (Verified Carbon Standard)',
  ccb_vcs: 'CCB + VCS',
  gold: 'Gold Standard',
  planvivo: 'Plan Vivo',
  multiple: 'Multiple Standards',
  other: 'Other (Specify)',
};

// ==================== LAND TENURE ====================
export const LAND_TENURE_LABELS: Record<string, string> = {
  communal: 'Communal Land',
  private: 'Private Land',
  state: 'State Land',
  community: 'Community Trust',
  pa: 'Protected Area',
  other: 'Other (Specify)',
};

// ==================== TREE STATUS ====================
export const TREE_STATUS_LABELS: Record<string, string> = {
  live: 'Live/Healthy',
  live_damaged: 'Live/Damaged',
  dead_standing: 'Dead Standing',
  dead_down: 'Dead Down',
  stump: 'Stump',
  other: 'Other (Specify)',
};

// ==================== THREAT STATUS ====================
export const THREAT_STATUS_LABELS: Record<string, string> = {
  lc: 'Least Concern (LC)',
  nt: 'Near Threatened (NT)',
  vu: 'Vulnerable (VU)',
  en: 'Endangered (EN)',
  cr: 'Critically Endangered (CR)',
  invasive: 'Invasive/Alien',
  other: 'Other (Specify)',
};

// ==================== ASPECT ====================
export const ASPECT_LABELS: Record<string, string> = {
  north: 'North (0)',
  northeast: 'North-East (45)',
  east: 'East (90)',
  southeast: 'South-East (135)',
  south: 'South (180)',
  southwest: 'South-West (225)',
  west: 'West (270)',
  northwest: 'North-West (315)',
  flat: 'Flat/No Aspect',
  other: 'Other (Specify)',
};

// ==================== LANDFORM ====================
export const LANDFORM_LABELS: Record<string, string> = {
  ridge: 'Ridge/Crest',
  upper_slope: 'Upper Slope',
  mid_slope: 'Middle Slope',
  lower_slope: 'Lower Slope',
  valley: 'Valley/Footslope',
  plain: 'Plain/Flat',
  depression: 'Depression/Wetland',
  other: 'Other (Specify)',
};

// ==================== DEGRADATION LEVEL ====================
export const DEGRADATION_LABELS: Record<string, string> = {
  none: 'None/Pristine',
  low: 'Low - Minor disturbances',
  moderate: 'Moderate - Some loss of function',
  high: 'High - Significant degradation',
  severe: 'Severe - Major rehabilitation needed',
  other: 'Other (Specify)',
};

// ==================== EROSION ====================
export const EROSION_LABELS: Record<string, string> = {
  none: 'No visible erosion',
  sheet: 'Sheet erosion (surface wash)',
  rill: 'Rill erosion (small channels)',
  gully: 'Gully erosion (large channels)',
  slump: 'Slumping/mass movement',
  wind: 'Wind erosion',
  other: 'Other (Specify)',
};

// ==================== SOIL DEPTH CLASS ====================
export const DEPTH_CLASS_LABELS: Record<string, string> = {
  topsoil: 'Topsoil (0-10cm)',
  subsoil: 'Subsoil (10-30cm)',
  deep: 'Deep (30-50cm)',
  custom: 'Custom Depth',
  other: 'Other (Specify)',
};

// ==================== SOIL TEXTURE ====================
export const SOIL_TEXTURE_LABELS: Record<string, string> = {
  sand: 'Sand',
  loam: 'Loam',
  clay: 'Clay',
  sandy_loam: 'Sandy Loam',
  clay_loam: 'Clay Loam',
  silt: 'Silt',
  other: 'Other (Specify)',
};

// ==================== BURN HISTORY ====================
export const BURN_HISTORY_LABELS: Record<string, string> = {
  recent: 'Recent (within 1 year)',
  '1_2_years': '1-2 years ago',
  '2_5_years': '2-5 years ago',
  more_5_years: 'More than 5 years ago',
  never: 'Never/No evidence of burning',
  unknown: 'Unknown',
};

// ==================== BIODIVERSITY TYPE ====================
export const BIO_TYPE_LABELS: Record<string, string> = {
  tree: 'Tree/Shrub',
  herb: 'Herb/Forb',
  grass: 'Grass',
  fern: 'Fern',
  animal_sign: 'Animal Sign',
  invasive: 'Invasive Species',
  other: 'Other (Specify)',
};

// ==================== TRANSECT ID ====================
export const TRANSECT_ID_LABELS: Record<string, string> = {
  t1: 'Transect 1 (NE-SW)',
  t2: 'Transect 2 (NW-SE)',
  other: 'Other (Specify)',
};

// ==================== PHOTO TYPE ====================
export const PHOTO_TYPE_LABELS: Record<string, string> = {
  whole_plant: 'Whole Plant/Organism',
  leaf_detail: 'Leaf/Stem Detail',
  flower_fruit: 'Flower/Fruit/Seed',
  bark_trunk: 'Bark/Trunk Texture',
  habitat: 'Habitat Context',
  close_up: 'Diagnostic Close-up',
  scale: 'Scale/Reference Object',
  other: 'Other (Specify)',
};

// ==================== SDGs ====================
export const SDG_LABELS: Record<string, string> = {
  sdg13: 'SDG 13: Climate Action',
  sdg15: 'SDG 15: Life on Land',
  sdg1: 'SDG 1: No Poverty',
  sdg8: 'SDG 8: Decent Work',
  sdg12: 'SDG 12: Responsible Consumption',
  other: 'Other (Specify)',
};

// ==================== WATER DISTANCE (micro-habitat) ====================
export const WATER_DISTANCE_MICRO_LABELS: Record<string, string> = {
  less_100m: 'Less than 100m',
  '100_200m': '100-200m',
  '200_500m': '200-500m',
  greater_500m: 'Greater than 500m',
  no_water: 'No permanent water nearby',
  other: 'Other (Specify)',
};

// ==================== SOIL POINT ID ====================
export const SOIL_POINT_LABELS: Record<string, string> = {
  p1: 'Point 1 (Center)',
  p2: 'Point 2 (North)',
  p3: 'Point 3 (East)',
  p4: 'Point 4 (South)',
  p5: 'Point 5 (West)',
  other: 'Other (Specify)',
};

// ==================== SPECIES (Trees) ====================
export const SPECIES_LABELS: Record<string, string> = {
  acacia_karroo: 'Acacia karroo (Soetdoring)',
  acacia_mearnsii: 'Acacia mearnsii (Black Wattle)',
  afrocarpus_falcatus: 'Afrocarpus falcatus (Outeniqua Yellowwood)',
  brabejum: 'Brabejum stellatifolium (Wild Almond)',
  celtis_africana: 'Celtis africana (White Stinkwood)',
  euphorbia: 'Euphorbia spp.',
  ficus: 'Ficus spp. (Wild Fig)',
  ilex_mitis: 'Ilex mitis (African Holly)',
  olea_capensis: 'Olea capensis (Ironwood)',
  podocarpus: 'Podocarpus latifolius (Real Yellowwood)',
  prunus_africana: 'Prunus africana (Red Stinkwood)',
  virgilia: 'Virgilia oroboides (Blossom Tree)',
  invasive_wattle: 'Invasive Acacia spp.',
  eucalyptus: 'Eucalyptus spp.',
  pine: 'Pinus spp.',
  other: 'Other (Specify)',
  loteropsis_semialata: 'Loteropsis semialata',
  andropogon_eucomis: 'Andropogon eucomis',
  bewsia_biflora: 'Bewsia biflora',
  brachiaria_serrata: 'Brachiaria serrata',
  cymbopogon_nardus: 'Cymbopogon nardus',
  cynodon_transvaalensis: 'Cynodon transvaalensis',
  ehrharta_calycina: 'Ehrharta calycina',
  elionurus_muticus: 'Elionurus muticus',
  festuca_scabra: 'Festuca scabra',
  heteropogon_contortus: 'Heteropogon contortus',
  hyparrhenia_hirta: 'Hyparrhenia hirta',
  imperata_cylindrica: 'Imperata cylindrica',
  megathyrsus_maximus: 'Megathyrsus maximus',
  themeda_triandra: 'Themeda triandra',
  digitaria_sanguinalis: 'Digitaria sanguinalis',
  cymbopogon_pospichilii: 'Cymbopogon pospichilii',
  eragrostis_curvula: 'Eragrostis curvula',
  aristida_junciformis: 'Aristida junciformis',
  sporobolus_africanus: 'Sporobolus africanus',
  pennisetum_clandestinum: 'Pennisetum clandestinum',
};

// ==================== PHOTO REQUIREMENTS SUMMARY ====================
export interface PhotoRequirement {
  field: string;
  label: string;
  hint: string;
  maxPixels: number;
  section: string;
}

export const PHOTO_REQUIREMENTS: PhotoRequirement[] = [
  {
    field: 'photo_north',
    label: 'PHOTO 1: NORTH',
    hint: 'Face magnetic North (0). Capture north boundary marker and vegetation.',
    maxPixels: 1024,
    section: 'Plot Documentation',
  },
  {
    field: 'photo_east',
    label: 'PHOTO 2: EAST',
    hint: 'Face East (90). Capture east boundary and understory.',
    maxPixels: 1024,
    section: 'Plot Documentation',
  },
  {
    field: 'photo_south',
    label: 'PHOTO 3: SOUTH',
    hint: 'Face South (180). Capture south boundary and canopy.',
    maxPixels: 1024,
    section: 'Plot Documentation',
  },
  {
    field: 'photo_west',
    label: 'PHOTO 4: WEST',
    hint: 'Face West (270). Capture west boundary and topography.',
    maxPixels: 1024,
    section: 'Plot Documentation',
  },
  {
    field: 'tree_photo_1',
    label: 'Photo 1: Tree Tag/ID',
    hint: 'Close-up of numbered tag - must be readable',
    maxPixels: 1024,
    section: 'Tree Photography',
  },
  {
    field: 'tree_photo_2',
    label: 'Photo 2: DBH Measurement',
    hint: 'Show DBH tape at exactly 1.3m height',
    maxPixels: 1024,
    section: 'Tree Photography',
  },
  {
    field: 'tree_photo_3',
    label: 'Photo 3: Crown/Canopy',
    hint: 'Full crown from ground level',
    maxPixels: 1024,
    section: 'Tree Photography',
  },
  {
    field: 'tree_photo_4',
    label: 'Photo 4: Context View',
    hint: 'Tree within plot context (3-5m back)',
    maxPixels: 1024,
    section: 'Tree Photography',
  },
  {
    field: 'tree_photo_5',
    label: 'Photo 5: Additional (Optional)',
    hint: 'Damage, disease, or unique features',
    maxPixels: 1024,
    section: 'Tree Photography',
  },
  {
    field: 'species_photo',
    label: 'Species Photo',
    hint: 'Take 2+ photos per species: whole plant, diagnostic features (leaf/flower/bark), habitat context',
    maxPixels: 1024,
    section: 'Biodiversity Photos',
  },
  {
    field: 'soil_profile',
    label: 'Soil Profile Photo',
    hint: 'Show soil horizons',
    maxPixels: 1024,
    section: 'Soil Sampling',
  },
  {
    field: 'sample_bag',
    label: 'Labeled Sample Bag',
    hint: 'Label must include Plot ID and Point ID',
    maxPixels: 1024,
    section: 'Soil Sampling',
  },
  {
    field: 'land_doc',
    label: 'Land Tenure Documentation',
    hint: 'Photo of agreement or deed',
    maxPixels: 1024,
    section: 'Standards & Compliance',
  },
  {
    field: 'plot_overview',
    label: 'Plot Overview Photo',
    hint: 'Wide angle showing entire plot context',
    maxPixels: 1024,
    section: 'Standards & Compliance',
  },
];

// ==================== SAMPLE PROTOCOLS ====================
export const SAMPLE_PROTOCOLS = {
  plot_size: '50 x 50m (0.25 ha)',
  plot_radius: 25,
  transect_length: 71, // diagonal of 50x50m plot
  soil_samples_per_plot: 5,
  soil_layout: 'Center + 4 cardinal directions at 12.5m from center',
  tree_dbh_threshold: 5, // cm
  dbh_height: 1.3, // m
  cardinal_directions: ['North (0)', 'East (90)', 'South (180)', 'West (270)'],
  grass_biomass_method: 'Clip and weigh 1m quadrat, dry weight estimate per square meter',
  photo_max_pixels: 1024,
  min_gps_accuracy: 10, // meters for VCS compliance
};

// ==================== GPS WAYPOINT ====================
export interface WaypointDisplay {
  number: number;
  label: string;
  type: string;
}

// Format a GPS waypoint number badge
export function waypointBadge(number: number): string {
  return `WP-${String(number).padStart(3, '0')}`;
}
