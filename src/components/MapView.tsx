import { useState, useCallback, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Search, Globe, Navigation, Crosshair, ZoomIn, ZoomOut, Upload, X, Layers, FileText, CheckSquare, Square } from 'lucide-react';
import type { Plot } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, PROVINCE_CENTERS } from '@/lib/constants';
import { searchPlots } from '@/lib/data';
import PlotDetailPanel from './PlotDetailPanel';
import ForestLegend from './ForestLegend';
import 'leaflet/dist/leaflet.css';

// NEW: Use existing api.ts for layer operations
import { 
  fetchLayers, 
  uploadLayer, 
  updateLayer, 
  deleteLayer,
  type ApiLayer,
  type LayerUploadPayload 
} from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

// @ts-ignore
import shp from 'shpjs';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ═══════════════════════════════════════════════════════════════
//  INTERFACES
// ═══════════════════════════════════════════════════════════════

interface MapViewProps {
  plots: Plot[];
  isMobile: boolean;
}

interface UploadedLayer {
  id: string | number;
  dbId?: number;
  name: string;
  type: 'geojson' | 'shapefile' | 'gpx' | 'kml' | 'csv';
  geojson: GeoJSON.FeatureCollection;
  visible: boolean;
  color: string;
  uploadedAt: number;
  isPersisted: boolean;
}

interface UploadStatus {
  loading: boolean;
  error: string | null;
  success: string | null;
}

const PROVINCE_KEYS = Object.keys(PROVINCE_CENTERS);

// ═══════════════════════════════════════════════════════════════
//  EXISTING FUNCTIONS (PRESERVED - DO NOT MODIFY)
// ═══════════════════════════════════════════════════════════════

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

// ═══════════════════════════════════════════════════════════════
//  FILE PARSING FUNCTIONS (PRESERVED)
// ═══════════════════════════════════════════════════════════════

async function validateShapefileZip(file: File): Promise<string[]> {
  try {
    const JSZip = await import('jszip');
    const zip = await JSZip.default.loadAsync(file);
    const files = Object.keys(zip.files);
    const hasShp = files.some(f => f.endsWith('.shp'));
    const hasDbf = files.some(f => f.endsWith('.dbf'));
    const hasShx = files.some(f => f.endsWith('.shx'));
    const hasPrj = files.some(f => f.endsWith('.prj'));
    const missing = [];
    if (!hasShp) missing.push('.shp (geometry)');
    if (!hasDbf) missing.push('.dbf (attributes)');
    if (!hasShx) missing.push('.shx (index)');
    if (!hasPrj) missing.push('.prj (projection - optional but recommended)');
    return missing;
  } catch {
    return ['Could not read ZIP file']; 
  }
}

async function parseFileToGeoJSON(file: File): Promise<GeoJSON.FeatureCollection> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'shp' || ext === 'zip') {
    try {
      if (ext === 'zip') {
        const missing = await validateShapefileZip(file);
        const criticalMissing = missing.filter(m => !m.includes('optional'));
        if (criticalMissing.length > 0) {
          throw new Error(`Invalid shapefile archive. Missing: ${criticalMissing.join(', ')}`);
        }
      }
      const arrayBuffer = await file.arrayBuffer();
      let geojson: any = null;
      try {
        geojson = await shp(arrayBuffer);
      } catch (shpErr: any) {
        console.error('shpjs parse error:', shpErr);
        const errMsg = shpErr.message || '';
        if (errMsg.includes('but-unzip') || errMsg.includes('unzip')) {
          throw new Error('ZIP decompression failed. The archive may be corrupt or password-protected.');
        }
        throw new Error(`Shapefile parse failed: ${errMsg || 'Invalid or corrupt shapefile'}`);
      }
      if (!geojson) {
        throw new Error('Shapefile parsing returned empty result. Ensure .zip contains valid .shp, .dbf, and .shx files.');
      }
      if (Array.isArray(geojson)) {
        const allFeatures: GeoJSON.Feature[] = [];
        geojson.forEach((g: any, idx: number) => {
          if (g && g.features && Array.isArray(g.features)) {
            g.features.forEach((f: GeoJSON.Feature) => {
              f.properties = { ...f.properties, _sourceFile: g.fileName || `shapefile-${idx}` };
              allFeatures.push(f);
            });
          }
        });
        if (allFeatures.length === 0) {
          throw new Error('No valid features found in shapefile archive');
        }
        return { type: 'FeatureCollection', features: allFeatures };
      }
      if (geojson.type === 'FeatureCollection' && Array.isArray(geojson.features)) {
        return geojson as GeoJSON.FeatureCollection;
      }
      throw new Error('Invalid shapefile structure: expected FeatureCollection');
    } catch (err: any) {
      console.error('Shapefile processing error:', err);
      throw new Error(`Failed to parse shapefile: ${err.message || 'Unknown error'}. Ensure .zip contains .shp, .dbf, .shx files.`);
    }
  }
  const text = await file.text();
  if (ext === 'json' || ext === 'geojson') {
    const data = JSON.parse(text);
    if (data.type === 'FeatureCollection') return data;
    if (data.type === 'Feature') return { type: 'FeatureCollection', features: [data] };
    if (Array.isArray(data)) {
      return {
        type: 'FeatureCollection',
        features: data.map((item, i) => ({
          type: 'Feature',
          geometry: item.geometry || { type: 'Point', coordinates: [item.longitude || item.lng || 0, item.latitude || item.lat || 0] },
          properties: item.properties || item,
          id: item.id || `feature-${i}`,
        })),
      };
    }
    throw new Error('Invalid GeoJSON format');
  }
  if (ext === 'gpx') return parseGPX(text);
  if (ext === 'kml') return parseKML(text);
  if (ext === 'csv') return parseCSV(text);
  throw new Error(`Unsupported format: .${ext}`);
}

function parseGPX(gpxText: string): GeoJSON.FeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(gpxText, 'text/xml');
  const features: GeoJSON.Feature[] = [];
  doc.querySelectorAll('wpt').forEach((wpt, i) => {
    const lat = parseFloat(wpt.getAttribute('lat') || '0');
    const lon = parseFloat(wpt.getAttribute('lon') || '0');
    const name = wpt.querySelector('name')?.textContent || `Waypoint ${i + 1}`;
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: { name, type: 'waypoint' },
      id: `wpt-${i}`,
    });
  });
  doc.querySelectorAll('trk').forEach((trk, i) => {
    const name = trk.querySelector('name')?.textContent || `Track ${i + 1}`;
    const points: number[][] = [];
    trk.querySelectorAll('trkpt').forEach(pt => {
      points.push([
        parseFloat(pt.getAttribute('lon') || '0'),
        parseFloat(pt.getAttribute('lat') || '0'),
      ]);
    });
    if (points.length > 0) {
      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: points },
        properties: { name, type: 'track' },
        id: `trk-${i}`,
      });
    }
  });
  return { type: 'FeatureCollection', features };
}

function parseKML(kmlText: string): GeoJSON.FeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(kmlText, 'text/xml');
  const features: GeoJSON.Feature[] = [];
  doc.querySelectorAll('Placemark').forEach((pm, i) => {
    const name = pm.querySelector('name')?.textContent || `Placemark ${i + 1}`;
    const coordsText = pm.querySelector('coordinates')?.textContent || '';
    const coords = coordsText.trim().split(/\s+/).map(c => {
      const [lon, lat] = c.split(',').map(Number);
      return [lon, lat];
    }).filter(c => !isNaN(c[0]) && !isNaN(c[1]));
    if (coords.length === 1) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: coords[0] },
        properties: { name },
        id: `kml-${i}`,
      });
    } else if (coords.length > 1) {
      const isPolygon = pm.querySelector('Polygon') !== null;
      features.push({
        type: 'Feature',
        geometry: {
          type: isPolygon ? 'Polygon' : 'LineString',
          coordinates: isPolygon ? [coords] : coords,
        },
        properties: { name },
        id: `kml-${i}`,
      });
    }
  });
  return { type: 'FeatureCollection', features };
}

function parseCSV(csvText: string): GeoJSON.FeatureCollection {
  const lines = csvText.split('\n').filter(l => l.trim());
  if (lines.length < 2) throw new Error('CSV is empty');
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const latIdx = headers.findIndex(h => h.includes('lat') || h === 'y');
  const lngIdx = headers.findIndex(h => h.includes('lon') || h.includes('lng') || h === 'x');
  const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('site'));
  if (latIdx === -1 || lngIdx === -1) {
    throw new Error('CSV must contain latitude and longitude columns');
  }
  const features: GeoJSON.Feature[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const lat = parseFloat(cols[latIdx]);
    const lng = parseFloat(cols[lngIdx]);
    if (!isNaN(lat) && !isNaN(lng)) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: {
          name: nameIdx >= 0 ? cols[nameIdx] : `Point ${i}`,
          ...Object.fromEntries(headers.map((h, idx) => [h, cols[idx]])),
        },
        id: `csv-${i}`,
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

// ═══════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export default function MapView({ plots, isMobile }: MapViewProps) {
  // ═══ EXISTING STATE (PRESERVED) ═══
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

  // ═══ MODIFIED: UPLOAD STATE with persistence tracking ═══
  const [uploadedLayers, setUploadedLayers] = useState<UploadedLayer[]>([]);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({ loading: false, error: null, success: null });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // NEW: Auth context for conditional persistence
  const { isLoggedIn } = useAuth();

  // NEW: Load persisted layers from database on mount
  useEffect(() => {
    if (!isLoggedIn) return;
    
    const loadPersistedLayers = async () => {
      try {
        const response = await fetchLayers();
        const apiLayers = response.results || [];
        const converted: UploadedLayer[] = apiLayers.map((l: ApiLayer) => ({
          id: `db-layer-${l.id}`,
          dbId: l.id,
          name: l.name,
          type: l.layer_type as any,
          geojson: l.geojson || l.geojson_data,
          visible: l.visible,
          color: l.color,
          uploadedAt: new Date(l.uploaded_at).getTime(),
          isPersisted: true,
        }));
        setUploadedLayers(prev => {
          // Merge with any local-only layers, avoiding duplicates
          const localOnly = prev.filter(p => !p.isPersisted);
          return [...localOnly, ...converted];
        });
      } catch (err) {
        console.error('Failed to load persisted layers:', err);
      }
    };
    loadPersistedLayers();
  }, [isLoggedIn]);

  // ═══ EXISTING: SEARCH (PRESERVED) ═══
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

  // ═══ EXISTING: STATS (PRESERVED) ═══
  const avgCanopy = plots.length > 0 ? Math.round(plots.reduce((s, p) => s + p.canopy_cover, 0) / plots.length) : 0;
  const avgDbh = (() => { const all = plots.flatMap(p => p.trees); return all.length > 0 ? Math.round(all.reduce((s, t) => s + t.dbh, 0) / all.length * 10) / 10 : 0; })();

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

  // ═══════════════════════════════════════════════════════════════
  //  MODIFIED: FILE UPLOAD HANDLER with database persistence
  // ═══════════════════════════════════════════════════════════════

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadStatus({ loading: true, error: null, success: null });

    try {
      // Step 1: Parse file to GeoJSON (existing logic preserved)
      const geojson = await parseFileToGeoJSON(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'geojson';
      const type = ext === 'gpx' ? 'gpx' : ext === 'kml' ? 'kml' : ext === 'csv' ? 'csv' : ext === 'shp' || ext === 'zip' ? 'shapefile' : 'geojson';

      const colors = ['#c4a84a', '#7a9e6e', '#b87a5a', '#5B9BD5', '#B088C4', '#d44'];
      const color = colors[uploadedLayers.length % colors.length];

      // Step 2: Create local layer immediately for responsive UI
      const tempId = `layer-${Date.now()}`;
      const localLayer: UploadedLayer = {
        id: tempId,
        name: file.name.replace(/\.[^/.]+$/, ''),
        type: type as any,
        geojson,
        visible: true,
        color,
        uploadedAt: Date.now(),
        isPersisted: false,
      };
      setUploadedLayers(prev => [...prev, localLayer]);

      // Step 3: Persist to database via API (only if authenticated)
      if (isLoggedIn) {
        const payload: LayerUploadPayload = {
          name: localLayer.name,
          geojson,
          color,
          layer_type: type,
        };
        
        const savedLayer = await uploadLayer(payload);
        
        // Step 4: Update local layer with database ID and persisted status
        setUploadedLayers(prev => prev.map(l => 
          l.id === tempId 
            ? { ...l, id: `db-layer-${savedLayer.id}`, dbId: savedLayer.id, isPersisted: true }
            : l
        ));

        setUploadStatus({ loading: false, error: null, success: `Saved ${geojson.features.length} features to database` });
      } else {
        setUploadStatus({ loading: false, error: null, success: `Loaded ${geojson.features.length} features (login to persist)` });
      }

      // Step 5: Auto-zoom to layer bounds (existing logic preserved)
      if (geojson.features.length > 0 && mapRef.current) {
        const coords: [number, number][] = [];
        geojson.features.forEach(f => {
          if (f.geometry.type === 'Point') coords.push(f.geometry.coordinates as [number, number]);
          else if (f.geometry.type === 'LineString') coords.push(...f.geometry.coordinates as [number, number][]);
          else if (f.geometry.type === 'Polygon') (f.geometry.coordinates as [number, number][][])[0].forEach(c => coords.push(c));
        });
        if (coords.length > 0) {
          const lats = coords.map(c => c[1]);
          const lngs = coords.map(c => c[0]);
          const bounds = L.latLngBounds(
            [Math.min(...lats), Math.min(...lngs)],
            [Math.max(...lats), Math.max(...lngs)]
          );
          mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
        }
      }
    } catch (err) {
      setUploadStatus({ loading: false, error: err instanceof Error ? err.message : 'Failed to process file', success: null });
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [uploadedLayers, isLoggedIn]);

  // MODIFIED: Toggle visibility with API sync for persisted layers
  const toggleLayerVisibility = useCallback(async (layerId: string) => {
    const layer = uploadedLayers.find(l => l.id === layerId);
    if (!layer) return;

    const newVisible = !layer.visible;
    
    // Optimistic UI update
    setUploadedLayers(prev => prev.map(l => l.id === layerId ? { ...l, visible: newVisible } : l));

    // Sync with database if persisted and authenticated
    if (layer.isPersisted && layer.dbId && isLoggedIn) {
      try {
        await updateLayer(layer.dbId, { visible: newVisible });
      } catch (err) {
        console.error('Failed to sync visibility:', err);
        // Revert on error
        setUploadedLayers(prev => prev.map(l => l.id === layerId ? { ...l, visible: !newVisible } : l));
      }
    }
  }, [uploadedLayers, isLoggedIn]);

  // MODIFIED: Remove layer with API sync for persisted layers
  const removeLayer = useCallback(async (layerId: string) => {
    const layer = uploadedLayers.find(l => l.id === layerId);
    
    // Optimistic removal
    setUploadedLayers(prev => prev.filter(l => l.id !== layerId));

    // Sync with database if persisted and authenticated
    if (layer?.isPersisted && layer.dbId && isLoggedIn) {
      try {
        await deleteLayer(layer.dbId);
      } catch (err) {
        console.error('Failed to delete layer from database:', err);
        // Optionally restore on error
      }
    }
  }, [uploadedLayers, isLoggedIn]);

  // Clear status after 5 seconds (existing)
  useEffect(() => {
    if (uploadStatus.success || uploadStatus.error) {
      const timer = setTimeout(() => setUploadStatus({ loading: false, error: null, success: null }), 5000);
      return () => clearTimeout(timer);
    }
  }, [uploadStatus]);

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

        {/* ═══ EXISTING: SURVEYED PLOTS (PRESERVED) ═══ */}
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

        {/* ═══ EXISTING: NEAREST PLOT INDICATOR (PRESERVED) ═══ */}
        {nearestPlot && currentGps && (
          <Marker
            position={[(nearestPlot.latitude + currentGps.lat) / 2, (nearestPlot.longitude + currentGps.lng) / 2]}
            icon={L.divIcon({ className: '', html: `<div style="border: 2px dashed #7a9e6e60; border-radius: 50%; width: 40px; height: 40px; animation: pulse-ring 3s ease-in-out infinite;"></div>`, iconSize: [40, 40], iconAnchor: [20, 20] })}
          />
        )}

        {/* ═══ MODIFIED: UPLOADED LAYERS (from database or local) ═══ */}
        {uploadedLayers.filter(l => l.visible).map(layer => (
          <GeoJSON
            key={layer.id}
            data={layer.geojson}
            style={() => ({
              color: layer.color,
              weight: 2,
              opacity: 0.8,
              fillColor: layer.color,
              fillOpacity: 0.15,
              dashArray: '5, 5',
            })}
            pointToLayer={(feature, latlng) => {
              return L.circleMarker(latlng, {
                radius: 6,
                fillColor: layer.color,
                color: 'white',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.9,
              });
            }}
            onEachFeature={(feature, leafletLayer) => {
              const props = feature.properties || {};
              leafletLayer.bindPopup(`
                <div style="color: #0a0e0a; min-width: 160px; font-size: 12px;">
                  <div style="font-weight: 600; margin-bottom: 4px;">${props.name || 'Unnamed'}</div>
                  <div style="color: #5a6a54;">Type: ${feature.geometry.type}</div>
                  <div style="color: #5a6a54;">Layer: ${layer.name}</div>
                  ${Object.entries(props).filter(([k]) => k !== 'name').map(([k, v]) => `<div style="color: #5a6a54;">${k}: ${v}</div>`).join('')}
                </div>
              `);
            }}
          />
        ))}

        {/* ═══ EXISTING: MAP CONTROLLERS (PRESERVED) ═══ */}
        <MapController selectedPlot={selectedPlot} />
        <MapClickHandler onMapClick={handleMapClick} />
        <CustomZoomControl />
        <AutoGpsTracker enabled={gpsEnabled} onPosition={setCurrentGps} />
      </MapContainer>

      {/* ═══ EXISTING: SEARCH BAR (PRESERVED) ═══ */}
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

      {/* ═══ EXISTING: UPLOAD BUTTON (PRESERVED) ═══ */}
      <div className="absolute top-4 right-4 z-[500]">
        <button
          onClick={() => setShowUploadPanel(!showUploadPanel)}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
          style={{
            backgroundColor: showUploadPanel ? `${COLORS.accentTerracotta}25` : `${COLORS.bgEarth}f0`,
            border: `1px solid ${showUploadPanel ? COLORS.accentTerracotta : COLORS.borderMedium}`,
            color: showUploadPanel ? COLORS.accentTerracotta : COLORS.textSecondary,
            backdropFilter: 'blur(10px)',
          }}
          title="Upload layers"
        >
          <Upload size={18} />
        </button>
      </div>

      {/* ═══ MODIFIED: UPLOAD PANEL with check-enabled legend ═══ */}
      {showUploadPanel && (
        <div
          className="absolute top-16 right-4 w-80 rounded-xl p-4 z-[500]"
          style={{
            backgroundColor: `${COLORS.bgEarth}f5`,
            backdropFilter: 'blur(12px)',
            border: `1px solid ${COLORS.borderSubtle}`,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
              <Layers size={14} className="inline mr-1" />
              Upload Layers
            </h3>
            <button onClick={() => setShowUploadPanel(false)} style={{ color: COLORS.textMuted }}>
              <X size={16} />
            </button>
          </div>

          <p className="text-xs mb-3" style={{ color: COLORS.textSecondary }}>
            Upload GeoJSON, Shapefile (.shp/.zip), GPX, KML, or CSV.
            {!isLoggedIn && <span className="block mt-1" style={{ color: COLORS.accentTerracotta }}>Login required to save layers to database.</span>}
          </p>

          <input
            type="file"
            ref={fileInputRef}
            accept=".geojson,.json,.gpx,.kml,.csv,.shp,.zip"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadStatus.loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm mb-3 transition-all"
            style={{
              backgroundColor: uploadStatus.loading ? `${COLORS.bgMoss}50` : `${COLORS.accentTerracotta}20`,
              color: uploadStatus.loading ? COLORS.textMuted : COLORS.accentTerracotta,
              border: `1px dashed ${uploadStatus.loading ? COLORS.borderSubtle : COLORS.accentTerracotta}`,
              cursor: uploadStatus.loading ? 'not-allowed' : 'pointer',
            }}
          >
            {uploadStatus.loading ? (
              <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: `${COLORS.accentTerracotta}40`, borderTopColor: COLORS.accentTerracotta }} />
            ) : (
              <FileText size={16} />
            )}
            {uploadStatus.loading ? 'Uploading...' : 'Select File'}
          </button>

          {uploadStatus.error && (
            <div className="mb-3 p-2 rounded-lg text-xs" style={{ backgroundColor: 'rgba(212, 68, 68, 0.1)', color: '#d44', border: '1px solid rgba(212, 68, 68, 0.3)' }}>
              <div className="font-semibold mb-1">❌ Upload Failed</div>
              <div>{uploadStatus.error}</div>
              <div className="mt-1 text-[10px] opacity-75">
                Supported: .geojson, .json, .gpx, .kml, .csv, .shp, .zip
              </div>
            </div>
          )}
          {uploadStatus.success && (
            <div className="mb-3 p-2 rounded-lg text-xs" style={{ backgroundColor: `${COLORS.accentOlive}15`, color: COLORS.accentOlive, border: `1px solid ${COLORS.accentOlive}30` }}>
              ✅ {uploadStatus.success}
            </div>
          )}

          {/* NEW: Uploaded Layers Legend with CheckSquare/Square enabled items */}
          {uploadedLayers.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-medium mb-2" style={{ color: COLORS.textMuted }}>
                {uploadedLayers.length} layer{uploadedLayers.length !== 1 ? 's' : ''}
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {uploadedLayers.map(layer => (
                  <div
                    key={layer.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                    style={{ backgroundColor: `${layer.color}10`, border: `1px solid ${layer.color}30` }}
                  >
                    {/* NEW: CheckSquare/Square icon for enabled/disabled legend items */}
                    <button
                      onClick={() => toggleLayerVisibility(layer.id as string)}
                      className="flex items-center justify-center w-5 h-5 rounded transition-colors"
                      style={{
                        color: layer.visible ? layer.color : COLORS.textMuted,
                      }}
                      title={layer.visible ? 'Click to hide layer' : 'Click to show layer'}
                    >
                      {layer.visible ? (
                        <CheckSquare size={16} style={{ color: layer.color }} />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate" style={{ color: COLORS.textPrimary }}>{layer.name}</p>
                      <p className="text-[10px]" style={{ color: COLORS.textMuted }}>
                        {layer.geojson.features.length} features
                        {layer.isPersisted && <span className="ml-1 opacity-60">• DB</span>}
                      </p>
                    </div>
                    
                    <button
                      onClick={() => removeLayer(layer.id as string)}
                      className="p-1 rounded hover:bg-red-500/10 transition-colors"
                      style={{ color: '#d44' }}
                      title="Remove layer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ EXISTING: PROVINCE SELECTOR (PRESERVED) ═══ */}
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

      {/* ═══ EXISTING: PLOT SUMMARY OVERLAY (PRESERVED) ═══ */}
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

      {/* ═══ EXISTING: FOREST LEGEND (PRESERVED) ═══ */}
      <div className={`absolute z-[500] ${isMobile ? 'bottom-20 left-3' : 'bottom-16 left-4'}`}>
        <ForestLegend hiddenTypes={hiddenTypes} onToggle={toggleForestType} />
      </div>

      {/* ═══ EXISTING: MAP CONTROLS (PRESERVED) ═══ */}
      <div className="absolute bottom-16 right-4 z-[500] flex flex-col gap-2">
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
        <button
          onClick={() => setMapLayer(l => l === 'osm' ? 'satellite' : 'osm')}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
          style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderMedium}`, color: COLORS.textSecondary }}
          title="Toggle layer"
        >
          <Globe size={16} />
        </button>
        <button
          onClick={() => { if (mapRef.current) mapRef.current.flyTo(PROVINCE_CENTERS[activeProvince] || [-32, 27], 8, { duration: 1 }); }}
          className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
          style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderMedium}`, color: COLORS.textSecondary }}
          title="Reset view"
        >
          <Crosshair size={16} />
        </button>
      </div>

      {/* ═══ EXISTING: PLOT DETAIL PANEL (PRESERVED) ═══ */}
      {selectedPlot && <PlotDetailPanel plot={selectedPlot} onClose={() => setSelectedPlot(null)} isMobile={isMobile} />}
    </div>
  );
}