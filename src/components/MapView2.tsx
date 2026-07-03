import { useState, useCallback, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Search, Globe, Navigation, Crosshair, ZoomIn, ZoomOut } from 'lucide-react';
import type { Plot } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, PROVINCE_CENTERS } from '@/lib/constants';
import { searchPlots } from '@/lib/data';
import PlotDetailPanel from './PlotDetailPanel';
import ForestLegend from './ForestLegend';
import 'leaflet/dist/leaflet.css';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapViewProps {
  plots: Plot[];
  isMobile: boolean;
}

// Province overlay for auto-centering
const PROVINCE_KEYS = Object.keys(PROVINCE_CENTERS);

// Custom divIcon for plot markers
function createPlotIcon(type: string, isSelected: boolean, isVisible: boolean) {
  const style = FOREST_TYPE_STYLES[type] || FOREST_TYPE_STYLES.grassland;
  const size = isSelected ? 32 : 26;
  const opacity = isVisible ? 1 : 0.15;

  return L.divIcon({
    className: '',
    html: `
      <div style="
        width: ${size}px; height: ${size}px; border-radius: 50%;
        background: ${style.color}; border: 3px solid ${style.color}99;
        opacity: ${opacity}; display: flex; align-items: center; justify-content: center;
        box-shadow: ${isSelected ? `0 0 16px ${style.color}50` : 'none'};
        transition: all 0.2s ease; cursor: pointer; position: relative;
      ">
        <div style="width: 6px; height: 6px; border-radius: 50%; background: white;"></div>
        ${isSelected ? `<div style="position: absolute; inset: -6px; border-radius: 50%; border: 2px solid ${style.color}60; animation: pulse-ring 2s ease-in-out infinite;"></div>` : ''}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

// GPS location marker icon
function createGpsIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div style="position: relative; width: 20px; height: 20px;">
        <div style="position: absolute; inset: -4px; border-radius: 50%; border: 2px solid #7a9e6e40; animation: pulse-ring 2s ease-in-out infinite;"></div>
        <div style="width: 12px; height: 12px; border-radius: 50%; background: #7a9e6e; border: 2px solid white; position: absolute; top: 4px; left: 4px;"></div>
      </div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

// ===== Map Controllers =====

function MapController({ selectedPlot }: { selectedPlot: Plot | null }) {
  const map = useMap();
  const hasFlown = useRef(false);

  useEffect(() => {
    if (selectedPlot && hasFlown.current) {
      map.flyTo([selectedPlot.latitude, selectedPlot.longitude], 14, {
        duration: 1.0,
        easeLinearity: 0.25,
      });
    }
    hasFlown.current = true;
  }, [selectedPlot, map]);

  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick: () => void }) {
  useMapEvents({ click: () => onMapClick() });
  return null;
}

function CustomZoomControl() {
  const map = useMap();
  return (
    <div className="leaflet-bottom leaflet-right" style={{ bottom: 140, right: 12 }}>
      <div className="leaflet-control leaflet-bar rounded-lg overflow-hidden" style={{ border: `1px solid ${COLORS.borderMedium}` }}>
        <button onClick={() => map.zoomIn()} className="flex items-center justify-center w-9 h-9 transition-colors" style={{ backgroundColor: COLORS.bgEarth, color: COLORS.textSecondary }} title="Zoom in">
          <ZoomIn size={18} />
        </button>
        <button onClick={() => map.zoomOut()} className="flex items-center justify-center w-9 h-9 transition-colors border-t" style={{ backgroundColor: COLORS.bgEarth, color: COLORS.textSecondary, borderColor: COLORS.borderSubtle }} title="Zoom out">
          <ZoomOut size={18} />
        </button>
      </div>
    </div>
  );
}

function AutoGpsTracker({ enabled, onPosition }: { enabled: boolean; onPosition: (pos: { lat: number; lng: number; acc: number }) => void }) {
  const map = useMap();
  const watchId = useRef<number | null>(null);
  const [lastPos, setLastPos] = useState<{ lat: number; lng: number; acc: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      return;
    }

    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy };
        setLastPos(p);
        onPosition(p);
        map.panTo([p.lat, p.lng], { animate: true, duration: 0.5 });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 }
    );

    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, [enabled, map, onPosition]);

  return lastPos ? <Marker position={[lastPos.lat, lastPos.lng]} icon={createGpsIcon()} /> : null;
}

export default function MapView({ plots, isMobile }: MapViewProps) {
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [currentGps, setCurrentGps] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [activeProvince, setActiveProvince] = useState<string>('eastern_cape');
  const [mapLayer, setMapLayer] = useState<'osm' | 'satellite'>('osm');
  const mapRef = useRef<L.Map | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const searchResults = searchQuery.length > 0 ? searchPlots(searchQuery) : [];

  const handleMarkerClick = useCallback((plot: Plot) => { setSelectedPlot(plot); }, []);
  const handleMapClick = useCallback(() => { setSelectedPlot(null); }, []);

  const handleSearchSelect = useCallback((plot: Plot) => {
    setSelectedPlot(plot);
    setSearchQuery('');
    setShowResults(false);
  }, []);

  const toggleForestType = useCallback((type: string) => {
    setHiddenTypes(prev => { const n = new Set(prev); if (n.has(type)) n.delete(type); else n.add(type); return n; });
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowResults(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const visiblePlots = plots.filter(p => !hiddenTypes.has(p.forest_type));

  // Stats
  const avgCanopy = plots.length > 0 ? Math.round(plots.reduce((s, p) => s + p.canopy_cover, 0) / plots.length) : 0;
  const avgDbh = (() => { const all = plots.flatMap(p => p.trees); return all.length > 0 ? Math.round(all.reduce((s, t) => s + t.dbh, 0) / all.length * 10) / 10 : 0; })();

  // Get nearest plot to GPS
  const nearestPlot = (() => {
    if (!currentGps || !visiblePlots.length) return null;
    let nearest: Plot | null = null;
    let minDist = Infinity;
    for (const p of visiblePlots) {
      const d = Math.sqrt(Math.pow(p.latitude - currentGps.lat, 2) + Math.pow(p.longitude - currentGps.lng, 2));
      if (d < minDist) { minDist = d; nearest = p; }
    }
    return nearest;
  })();

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ backgroundColor: COLORS.bgCanopy, minHeight: '100vh' }}>
      <MapContainer
        center={PROVINCE_CENTERS[activeProvince] || [-32.0, 27.0]}
        zoom={8}
        minZoom={5}
        maxZoom={18}
        zoomControl={false}
        attributionControl={true}
        className="w-full h-full"
        style={{ 
          background: COLORS.bgCanopy, 
          height: '100%',
          width: '100%',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0
        }}
        ref={(m) => { if (m) mapRef.current = m; }}
      >
        {mapLayer === 'osm' ? (
          <TileLayer 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' 
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" 
            maxZoom={18} 
          />
        ) : (
          <TileLayer 
            attribution='&copy; Esri' 
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" 
            maxZoom={18} 
          />
        )}

        {visiblePlots.map(plot => (
          <Marker
            key={plot.id}
            position={[plot.latitude, plot.longitude]}
            icon={createPlotIcon(plot.forest_type, selectedPlot?.id === plot.id, !hiddenTypes.has(plot.forest_type))}
            eventHandlers={{ click: () => handleMarkerClick(plot) }}
          >
            <Popup closeButton={false} className="custom-popup" offset={[0, -14]}>
              <div className="px-3 py-2 rounded-lg" style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderMedium}`, color: COLORS.textPrimary, fontSize: 13, minWidth: 160 }}>
                <div className="font-semibold">{plot.site_name}</div>
                <div className="font-mono text-xs mt-0.5" style={{ color: COLORS.accentGold }}>{plot.id}</div>
                <div className="text-xs mt-1" style={{ color: COLORS.textSecondary }}>{FOREST_TYPE_STYLES[plot.forest_type]?.label || plot.forest_type}</div>
                {currentGps && (
                  <div className="text-[11px] mt-1" style={{ color: COLORS.accentOlive }}>
                    {Math.round(
                      Math.sqrt(Math.pow((plot.latitude - currentGps.lat) * 111000, 2) + Math.pow((plot.longitude - currentGps.lng) * 111000 * Math.cos(plot.latitude * Math.PI / 180), 2))
                    )}m away
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {nearestPlot && currentGps && (
          <Marker
            position={[(nearestPlot.latitude + currentGps.lat) / 2, (nearestPlot.longitude + currentGps.lng) / 2]}
            icon={L.divIcon({ className: '', html: `<div style="border: 2px dashed #7a9e6e60; border-radius: 50%; width: 40px; height: 40px; animation: pulse-ring 3s ease-in-out infinite;"></div>`, iconSize: [40, 40], iconAnchor: [20, 20] })}
          />
        )}

        <MapController selectedPlot={selectedPlot} />
        <MapClickHandler onMapClick={handleMapClick} />
        <CustomZoomControl />
        <AutoGpsTracker enabled={gpsEnabled} onPosition={setCurrentGps} />
      </MapContainer>

      {/* Search Bar */}
      <div ref={searchRef} className="absolute top-4 left-1/2 -translate-x-1/2 z-[500] w-[90%] max-w-md">
        <div className="flex items-center rounded-full px-4 h-11" style={{ backgroundColor: `${COLORS.bgEarth}f2`, backdropFilter: 'blur(10px)', border: `1px solid ${COLORS.borderMedium}` }}>
          <Search size={18} color={COLORS.textMuted} />
          <input type="text" value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setShowResults(e.target.value.length > 0); }} onFocus={() => searchQuery.length > 0 && setShowResults(true)} placeholder="Search plots by name or ID..." className="flex-1 bg-transparent border-none outline-none ml-3 text-sm" style={{ color: COLORS.textPrimary }} />
        </div>
        {showResults && searchResults.length > 0 && (
          <div className="mt-2 rounded-xl overflow-hidden max-h-60 overflow-y-auto" style={{ backgroundColor: `${COLORS.bgEarth}f5`, backdropFilter: 'blur(10px)', border: `1px solid ${COLORS.borderMedium}` }}>
            {searchResults.map(plot => (
              <button key={plot.id} onClick={() => handleSearchSelect(plot)} className="flex items-center gap-3 w-full px-4 py-2.5 text-left transition-colors hover:bg-[#1a2e1a]">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: FOREST_TYPE_STYLES[plot.forest_type]?.color || '#8a9a84' }} />
                <div>
                  <div className="text-sm" style={{ color: COLORS.textPrimary }}>{plot.site_name}</div>
                  <div className="text-xs font-mono" style={{ color: COLORS.textMuted }}>{plot.id}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Province Selector */}
      <div className="absolute top-16 right-3 z-[500] hidden lg:block">
        <select
          value={activeProvince}
          onChange={e => setActiveProvince(e.target.value)}
          className="px-3 py-1.5 rounded-lg text-xs outline-none cursor-pointer"
          style={{ backgroundColor: `${COLORS.bgEarth}f0`, color: COLORS.textSecondary, border: `1px solid ${COLORS.borderMedium}` }}
        >
          {PROVINCE_KEYS.map(pk => (
            <option key={pk} value={pk}>{PROVINCE_CENTERS[pk] ? pk.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : pk}</option>
          ))}
        </select>
      </div>

      {/* Plot Summary Overlay */}
      {!isMobile && (
        <div className="absolute top-4 left-4 z-[500] w-64 rounded-2xl p-4 hidden lg:block" style={{ backgroundColor: `${COLORS.bgEarth}eb`, backdropFilter: 'blur(12px)', border: `1px solid ${COLORS.borderSubtle}` }}>
          <h3 className="text-base font-semibold mb-3" style={{ color: COLORS.textPrimary, fontFamily: "'Inter', sans-serif" }}>Survey Overview</h3>
          <div className="space-y-3">
            {[
              { label: 'Total Plots', value: plots.length, color: COLORS.textPrimary },
              { label: 'Avg Canopy Cover', value: `${avgCanopy}%`, color: COLORS.accentSage },
              { label: 'Avg DBH', value: `${avgDbh}cm`, color: COLORS.accentOlive },
              { label: 'Total Waypoints', value: plots.reduce((s, p) => s + (p.total_waypoints || 0), 0), color: COLORS.accentTerracotta },
            ].map((stat, i) => (
              <div key={i} className="flex items-center justify-between py-1" style={{ borderBottom: i < 3 ? `1px solid ${COLORS.borderSubtle}` : 'none' }}>
                <span className="text-[11px] uppercase tracking-wider" style={{ color: COLORS.textMuted }}>{stat.label}</span>
                <span className="text-2xl font-light" style={{ color: stat.color, fontFamily: "'Cormorant Garamond', Georgia, serif" }}>{stat.value}</span>
              </div>
            ))}
          </div>
          {currentGps && (
            <div className="mt-3 pt-2 border-t" style={{ borderColor: COLORS.borderSubtle }}>
              <div className="flex items-center gap-1.5 mb-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS.accentOlive }} />
                <span className="text-[11px]" style={{ color: COLORS.accentOlive }}>GPS Active</span>
              </div>
              <div className="font-mono text-[11px]" style={{ color: COLORS.textMuted }}>
                {Math.abs(currentGps.lat).toFixed(4)}S, {Math.abs(currentGps.lng).toFixed(4)}E ({Math.round(currentGps.acc)}m)
              </div>
              {nearestPlot && (
                <div className="text-[11px] mt-1" style={{ color: COLORS.accentGold }}>
                  Nearest: {nearestPlot.id} ({Math.round(Math.sqrt(Math.pow((nearestPlot.latitude - currentGps.lat) * 111000, 2) + Math.pow((nearestPlot.longitude - currentGps.lng) * 111000 * Math.cos(nearestPlot.latitude * Math.PI / 180), 2)))}m)
                </div>
              )}
            </div>
          )}
          <div className="mt-2 pt-2 text-[11px]" style={{ color: COLORS.textMuted, borderTop: `1px solid ${COLORS.borderSubtle}` }}>
            Last updated: 2024-05-15
          </div>
        </div>
      )}

      {/* Forest Legend */}
      <div className={`absolute z-[500] ${isMobile ? 'bottom-20 left-3' : 'bottom-16 left-4'}`}>
        <ForestLegend hiddenTypes={hiddenTypes} onToggle={toggleForestType} />
      </div>

      {/* Map Controls */}
      <div className="absolute bottom-16 right-4 z-[500] flex flex-col gap-2">
        {/* GPS Toggle */}
        <button
          onClick={() => setGpsEnabled(e => !e)}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
          style={{
            backgroundColor: gpsEnabled ? `${COLORS.accentOlive}25` : COLORS.bgEarth,
            border: `1px solid ${gpsEnabled ? COLORS.accentOlive : COLORS.borderMedium}`,
            color: gpsEnabled ? COLORS.accentOlive : COLORS.textSecondary,
          }}
          title={gpsEnabled ? 'Disable GPS tracking' : 'Enable GPS tracking'}
        >
          <Navigation size={18} className={gpsEnabled ? 'animate-pulse' : ''} />
        </button>
        {/* Layer Toggle */}
        <button
          onClick={() => setMapLayer(l => l === 'osm' ? 'satellite' : 'osm')}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
          style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderMedium}`, color: COLORS.textSecondary }}
          title="Toggle layer"
        >
          <Globe size={16} />
        </button>
        {/* Reset View */}
        <button
          onClick={() => { if (mapRef.current) mapRef.current.flyTo(PROVINCE_CENTERS[activeProvince] || [-32, 27], 8, { duration: 1 }); }}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
          style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderMedium}`, color: COLORS.textSecondary }}
          title="Reset view"
        >
          <Crosshair size={16} />
        </button>
      </div>

      {/* Plot Detail Panel */}
      {selectedPlot && <PlotDetailPanel plot={selectedPlot} onClose={() => setSelectedPlot(null)} isMobile={isMobile} />}
    </div>
  );
}