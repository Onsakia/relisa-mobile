import { useState } from 'react';
import { X, Copy, TreePine, MapPin, Layers, ChevronDown, ChevronUp } from 'lucide-react';
import type { Plot } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, FOREST_TYPE_IMAGES, SPECIES_LABELS, DEPTH_CLASS_LABELS, SOIL_TEXTURE_LABELS, WATER_DIST_LABELS, SETTLEMENT_DIST_LABELS, CARBON_STANDARD_LABELS, LAND_TENURE_LABELS, PROVINCE_LABELS, BIO_TYPE_LABELS, waypointBadge } from '@/lib/constants';
import { estimateCarbon } from '@/lib/data';

interface PlotDetailPanelProps {
  plot: Plot | null;
  onClose: () => void;
  isMobile: boolean;
}

function CollapsibleSection({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b" style={{ borderColor: COLORS.borderSubtle }}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full py-3 text-sm font-semibold transition-colors"
        style={{ color: COLORS.textSecondary }}
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="pb-3">{children}</div>}
    </div>
  );
}

export default function PlotDetailPanel({ plot, onClose, isMobile }: PlotDetailPanelProps) {
  const [copied, setCopied] = useState(false);

  if (!plot) return null;

  const forestStyle = FOREST_TYPE_STYLES[plot.forest_type] || FOREST_TYPE_STYLES.grassland;
  const forestImage = FOREST_TYPE_IMAGES[plot.forest_type] || FOREST_TYPE_IMAGES.grassland;

  const handleCopyCoords = () => {
    const text = `${Math.abs(plot.latitude).toFixed(4)}°S, ${Math.abs(plot.longitude).toFixed(4)}°E`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const coordText = `${Math.abs(plot.latitude).toFixed(4)}°S, ${Math.abs(plot.longitude).toFixed(4)}°E`;

  return (
    <div
      className={`flex flex-col overflow-hidden animate-fade-in ${
        isMobile
          ? 'fixed bottom-[60px] left-0 right-0 rounded-t-2xl z-40'
          : 'absolute top-0 right-0 bottom-0 w-[380px] z-[1000]'
      }`}
      style={{
        backgroundColor: COLORS.bgEarth,
        borderLeft: isMobile ? 'none' : `1px solid ${COLORS.borderSubtle}`,
        maxHeight: isMobile ? '60vh' : 'none',
      }}
    >
      {/* Header Image */}
      <div className="relative h-36 shrink-0 overflow-hidden">
        <img
          src={forestImage}
          alt={forestStyle.label}
          className="w-full h-full object-cover"
          style={{ filter: 'brightness(0.6)' }}
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, transparent 30%, #121a12 100%)' }}
        />
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
          style={{ backgroundColor: 'rgba(10,14,10,0.7)' }}
        >
          <X size={16} color={COLORS.textPrimary} />
        </button>
        <div className="absolute bottom-3 left-4 right-4">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="px-2.5 py-0.5 rounded-md text-xs font-medium font-mono"
              style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentGold }}
            >
              {plot.id}
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{
                backgroundColor: forestStyle.bg,
                color: forestStyle.color,
              }}
            >
              {forestStyle.label}
            </span>
          </div>
          <h2
            className="text-lg font-semibold leading-tight"
            style={{ color: COLORS.textPrimary, fontFamily: "'Inter', system-ui, sans-serif" }}
          >
            {plot.site_name}
          </h2>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {/* Coordinates & Waypoint */}
        <div className="flex items-center gap-2 py-2">
          <span
            className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium shrink-0"
            style={{ backgroundColor: `${COLORS.accentOlive}20`, color: COLORS.accentOlive }}
          >
            {waypointBadge(plot.gps_point_number || 1)} (Plot Center)
          </span>
          <span className="text-xs font-mono" style={{ color: COLORS.textSecondary }}>
            {coordText}
          </span>
          <button
            onClick={handleCopyCoords}
            className="p-1 rounded transition-colors"
            style={{ color: copied ? COLORS.accentOlive : COLORS.textMuted }}
          >
            <Copy size={12} />
          </button>
          {copied && (
            <span className="text-[10px]" style={{ color: COLORS.accentOlive }}>
              Copied
            </span>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div
            className="rounded-xl p-3 text-center"
            style={{ backgroundColor: COLORS.bgMoss }}
          >
            <div className="flex items-center justify-center mb-1">
              <TreePine size={16} color={COLORS.accentOlive} />
            </div>
            <div
              className="text-xl font-light"
              style={{
                color: COLORS.textPrimary,
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {plot.total_trees}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: COLORS.textMuted }}>
              Trees
            </div>
          </div>
          <div
            className="rounded-xl p-3 text-center"
            style={{ backgroundColor: COLORS.bgMoss }}
          >
            <div className="flex items-center justify-center mb-1">
              <MapPin size={16} color={COLORS.accentTerracotta} />
            </div>
            <div
              className="text-xl font-light"
              style={{
                color: COLORS.textPrimary,
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {plot.total_waypoints || plot.total_trees + plot.samples_collected}
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: COLORS.textMuted }}>
              Waypoints
            </div>
          </div>
          <div
            className="rounded-xl p-3 text-center"
            style={{ backgroundColor: COLORS.bgMoss }}
          >
            <div className="flex items-center justify-center mb-1">
              <Layers size={16} color={COLORS.accentSage} />
            </div>
            <div
              className="text-xl font-light"
              style={{
                color: COLORS.textPrimary,
                fontFamily: "'Cormorant Garamond', Georgia, serif",
              }}
            >
              {plot.canopy_cover}%
            </div>
            <div className="text-[10px] uppercase tracking-wider" style={{ color: COLORS.textMuted }}>
              Canopy
            </div>
          </div>
        </div>

        {/* Data Sections */}
        <CollapsibleSection title={`Biomass Data (${plot.total_trees} trees)`} defaultOpen={true}>
          <div className="space-y-2">
            {plot.trees.map(tree => (
              <div
                key={tree.tree_id}
                className="rounded-lg p-2.5 text-xs"
                style={{ backgroundColor: COLORS.bgMoss }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium" style={{ color: COLORS.accentGold }}>
                      {tree.tree_id}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium"
                      style={{ backgroundColor: `${COLORS.accentTerracotta}20`, color: COLORS.accentTerracotta }}
                    >
                      {waypointBadge(tree.gps_waypoint_number || 0)}
                    </span>
                  </div>
                  <span style={{ color: COLORS.textMuted }}>
                    {tree.status === 'live' ? 'Live' : tree.status === 'live_damaged' ? 'Damaged' : tree.status === 'dead_standing' ? 'Dead Standing' : 'Dead Down'}
                  </span>
                </div>
                <div className="font-medium mb-1" style={{ color: COLORS.textPrimary }}>
                  {SPECIES_LABELS[tree.species] || tree.species}
                </div>
                <div className="grid grid-cols-3 gap-2" style={{ color: COLORS.textSecondary }}>
                  <span>DBH: <strong style={{ color: COLORS.textPrimary }}>{tree.dbh}cm</strong></span>
                  <span>H: <strong style={{ color: COLORS.textPrimary }}>{tree.height}m</strong></span>
                  <span>C: <strong style={{ color: COLORS.textPrimary }}>{estimateCarbon(tree)}t</strong></span>
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection title={`Biodiversity (${plot.num_transects} transects)`}>
          <div className="space-y-2">
            {plot.transects.map((transect, ti) => (
              <div key={ti} className="rounded-lg p-2.5" style={{ backgroundColor: COLORS.bgMoss }}>
                <div className="text-xs font-medium mb-1.5" style={{ color: COLORS.accentSage }}>
                  Transect {transect.transect_num} ({transect.transect_id === 't1' ? 'NE-SW' : 'NW-SE'})
                </div>
                {transect.species_observations.length > 0 && (
                  <div className="mb-2">
                    <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: COLORS.textMuted }}>
                      Species Observed by Type
                    </div>
                    {transect.species_observations.map((obs, oi) => (
                      <div
                        key={oi}
                        className="flex items-center justify-between py-0.5 text-xs"
                        style={{ color: COLORS.textSecondary }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-1 py-0.5 rounded text-[9px] font-mono font-medium shrink-0"
                            style={{ backgroundColor: `${COLORS.accentTerracotta}18`, color: COLORS.accentTerracotta }}
                          >
                            {waypointBadge(obs.gps_waypoint_number || 0)}
                          </span>
                          <span>{SPECIES_LABELS[obs.species] || obs.species}</span>
                          <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full" style={{ backgroundColor: COLORS.bgEarth, color: COLORS.textMuted }}>
                            {BIO_TYPE_LABELS[obs.bio_type] || obs.bio_type}
                          </span>
                        </div>
                        <span style={{ color: COLORS.textMuted }}>n={obs.abundance}</span>
                      </div>
                    ))}
                  </div>
                )}
                {transect.grass_samples.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: COLORS.textMuted }}>
                      Grass Samples ({transect.grass_samples.length})
                    </div>
                    {transect.grass_samples.map((gs, gi) => (
                      <div key={gi} className="flex items-center justify-between py-0.5 text-xs" style={{ color: COLORS.textSecondary }}>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-1 py-0.5 rounded text-[9px] font-mono font-medium shrink-0"
                            style={{ backgroundColor: `${COLORS.accentTerracotta}18`, color: COLORS.accentTerracotta }}
                          >
                            {waypointBadge(gs.gps_waypoint_number || 0)}
                          </span>
                          <span>{SPECIES_LABELS[gs.species] || gs.species}</span>
                        </div>
                        <span style={{ color: COLORS.textMuted }}>{gs.weight} kg/m²</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection title={`Soil Samples (${plot.samples_collected}/5)`}>
          <div className="space-y-2">
            {plot.soil_samples.map(sample => (
              <div
                key={sample.point_id}
                className="rounded-lg p-2.5 text-xs"
                style={{ backgroundColor: COLORS.bgMoss }}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium" style={{ color: COLORS.accentTerracotta }}>
                      {DEPTH_CLASS_LABELS[sample.depth_class] || sample.depth_class}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium"
                      style={{ backgroundColor: `${COLORS.accentTerracotta}20`, color: COLORS.accentTerracotta }}
                    >
                      {waypointBadge(sample.gps_waypoint_number || 0)}
                    </span>
                  </div>
                  <span style={{ color: COLORS.textMuted }}>
                    {sample.point_id.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2" style={{ color: COLORS.textSecondary }}>
                  <span>Depth: <strong style={{ color: COLORS.textPrimary }}>{sample.depth_cm}cm</strong></span>
                  <span>Texture: <strong style={{ color: COLORS.textPrimary }}>{SOIL_TEXTURE_LABELS[sample.texture] || sample.texture}</strong></span>
                  <span>pH: <strong style={{ color: COLORS.textPrimary }}>{sample.ph}</strong></span>
                </div>
                {sample.bulk_density > 0 && (
                  <div className="mt-1" style={{ color: COLORS.textSecondary }}>
                    Bulk density: <strong style={{ color: COLORS.textPrimary }}>{sample.bulk_density} g/cm³</strong>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CollapsibleSection>

        {/* Water & Hydrology */}
        {plot.water_assessment && (
          <CollapsibleSection title="Water & Hydrology">
            <div className="space-y-2 text-xs">
              <div className="rounded-lg p-2.5" style={{ backgroundColor: COLORS.bgMoss }}>
                <div className="grid grid-cols-2 gap-2" style={{ color: COLORS.textSecondary }}>
                  <div>Source: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.water_source_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Flow: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.flow_regime.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Availability: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.seasonal_availability.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Quality: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.water_quality_category?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'N/A'}</strong></div>
                  {plot.water_assessment.water_ph && <div>pH: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.water_ph}</strong></div>}
                  {plot.water_assessment.water_temperature && <div>Temp: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.water_temperature}°C</strong></div>}
                  {plot.water_assessment.electrical_conductivity && <div>EC: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.electrical_conductivity} μS/cm</strong></div>}
                </div>
                <div className="mt-1.5 pt-1.5 border-t" style={{ borderColor: COLORS.borderSubtle, color: COLORS.textSecondary }}>
                  Riparian: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.riparian_veg_condition.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
                  {' | '}Bank Erosion: <strong style={{ color: plot.water_assessment.stream_bank_erosion === 'none' ? COLORS.accentOlive : COLORS.accentGold }}>{plot.water_assessment.stream_bank_erosion.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
                </div>
                {plot.water_assessment.wetland_type && plot.water_assessment.wetland_type !== 'none' && (
                  <div className="mt-1" style={{ color: COLORS.textSecondary }}>
                    Wetland: <strong style={{ color: COLORS.textPrimary }}>{plot.water_assessment.wetland_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong> ({plot.water_assessment.wetland_width_m}m buffer)
                  </div>
                )}
                {plot.water_assessment.water_extraction_uses.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {plot.water_assessment.water_extraction_uses.map(u => (
                      <span key={u} className="px-1.5 py-0.5 rounded-full text-[9px]" style={{ backgroundColor: `${COLORS.accentOlive}15`, color: COLORS.accentOlive }}>{u.replace(/_/g, ' ')}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* Socio-Economic */}
        {plot.socioeconomic && (
          <CollapsibleSection title="Socio-Economic & Community">
            <div className="space-y-2 text-xs">
              <div className="rounded-lg p-2.5" style={{ backgroundColor: COLORS.bgMoss }}>
                <div className="grid grid-cols-2 gap-2 mb-2" style={{ color: COLORS.textSecondary }}>
                  <div>Community: <strong style={{ color: COLORS.textPrimary }}>{plot.socioeconomic.community_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Households: <strong style={{ color: COLORS.textPrimary }}>{plot.socioeconomic.households_nearby}</strong></div>
                  <div>Tenure: <strong style={{ color: COLORS.textPrimary }}>{plot.socioeconomic.tenure_security.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Land Use: <strong style={{ color: COLORS.textPrimary }}>{plot.socioeconomic.land_use_current.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                  <div>Income: <strong style={{ color: COLORS.textPrimary }}>{plot.socioeconomic.household_income_level?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'N/A'}</strong></div>
                  <div>Fire Risk: <strong style={{ color: plot.socioeconomic.fire_risk_level === 'low' ? COLORS.accentOlive : COLORS.accentGold }}>{plot.socioeconomic.fire_risk_level.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong></div>
                </div>
                <div className="pt-1.5 border-t mb-1.5" style={{ borderColor: COLORS.borderSubtle }}>
                  <span style={{ color: COLORS.textMuted }}>Awareness: </span>
                  <strong style={{ color: plot.socioeconomic.community_restoration_awareness === 'very_aware' ? COLORS.accentOlive : plot.socioeconomic.community_restoration_awareness === 'not_aware' ? COLORS.accentGold : COLORS.textPrimary }}>{plot.socioeconomic.community_restoration_awareness.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
                  {' | '}
                  <span style={{ color: COLORS.textMuted }}>Support: </span>
                  <strong style={{ color: plot.socioeconomic.restoration_support.startsWith('very_supportive') || plot.socioeconomic.restoration_support === 'supportive' ? COLORS.accentOlive : COLORS.accentGold }}>{plot.socioeconomic.restoration_support.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</strong>
                  {' | '}
                  <span style={{ color: COLORS.textMuted }}>Participate: </span>
                  <strong style={{ color: plot.socioeconomic.willingness_to_participate === 'yes' ? COLORS.accentOlive : plot.socioeconomic.willingness_to_participate === 'unsure' ? COLORS.accentGold : '#d44' }}>{plot.socioeconomic.willingness_to_participate.toUpperCase()}</strong>
                </div>
                {plot.socioeconomic.expected_restoration_benefits.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {plot.socioeconomic.expected_restoration_benefits.map(b => (
                      <span key={b} className="px-1.5 py-0.5 rounded-full text-[9px]" style={{ backgroundColor: `${COLORS.accentSage}15`, color: COLORS.accentSage }}>{b.replace(/_/g, ' ')}</span>
                    ))}
                  </div>
                )}
                {plot.socioeconomic.restoration_challenges.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <span style={{ color: COLORS.textMuted }}>Challenges:</span>
                    {plot.socioeconomic.restoration_challenges.map(c => (
                      <span key={c} className="px-1.5 py-0.5 rounded-full text-[9px]" style={{ backgroundColor: `${COLORS.accentGold}15`, color: COLORS.accentGold }}>{c.replace(/_/g, ' ')}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* Metadata Footer */}
        <div className="mt-4 pt-3 border-t space-y-1" style={{ borderColor: COLORS.borderSubtle }}>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Collected: <span style={{ color: COLORS.textSecondary }}>{plot.date}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Enumerator: <span style={{ color: COLORS.textSecondary }}>{plot.enumerator}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            GPS Accuracy: <span style={{ color: COLORS.textSecondary }}>{plot.gps_accuracy}m</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Altitude: <span style={{ color: COLORS.textSecondary }}>{plot.altitude}m</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Province: <span style={{ color: COLORS.textSecondary }}>{PROVINCE_LABELS[plot.province] || plot.province}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Water: <span style={{ color: COLORS.textSecondary }}>{WATER_DIST_LABELS[plot.dist_water_point] || plot.dist_water_point}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Settlement: <span style={{ color: COLORS.textSecondary }}>{SETTLEMENT_DIST_LABELS[plot.dist_settlement] || plot.dist_settlement}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Standard: <span style={{ color: COLORS.textSecondary }}>{CARBON_STANDARD_LABELS[plot.carbon_standard] || plot.carbon_standard}</span>
          </div>
          <div className="text-xs" style={{ color: COLORS.textMuted }}>
            Tenure: <span style={{ color: COLORS.textSecondary }}>{LAND_TENURE_LABELS[plot.land_tenure] || plot.land_tenure}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
