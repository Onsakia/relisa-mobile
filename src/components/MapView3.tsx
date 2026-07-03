import { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Rectangle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Upload, Plus, X, Navigation, Layers, Crosshair, Square } from 'lucide-react';
import type { Plot } from '@/types';
import { COLORS, FOREST_TYPE_STYLES, PROVINCE_CENTERS, SAMPLE_PROTOCOLS } from '@/lib/constants';

// Fix Leaflet default icon issue in webpack/vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Custom icons for different plot statuses
const createPlotIcon = (status: string, isPlanned: boolean) => {
  const color = isPlanned ? '#c4a84a' : status === 'completed' ? '#7a9e6e' : '#b87a5a';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      width: 28px; height: 28px; 
      background: ${color}; 
      border: 2px solid ${COLORS.textPrimary}; 
      border-radius: 50% 50% 50% 0; 
      transform: rotate(-45deg); 
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
    ">
      <span style="transform: rotate(45deg); color: white; font-size: 10px; font-weight: bold;">
        ${isPlanned ? 'P' : 'S'}
      </span>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
};

// Planned plot icon (gold diamond)
const plannedIcon = L.divIcon({
  className: 'planned-marker',
  html: `<div style="
    width: 24px; height: 24px; 
    background: ${COLORS.accentGold}; 
    border: 2px solid ${COLORS.textPrimary}; 
    border-radius: 4px; 
    transform: rotate(45deg); 
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  ">
    <span style="transform: rotate(-45deg); color: #0a0e0a; font-size: 10px; font-weight: bold;">P</span>
  </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface MapViewProps {
  plots: Plot[];
  isMobile: boolean;
}

interface PlannedPlot {
  id: string;
  latitude: number;
  longitude: number;
  site_name: string;
  forest_type: string;
  province: string;
  plot_size: string;
  plot_radius: number;
  status: 'planned';
}

// Map click handler component
function MapClickHandler({ onMapClick, isAdding }: { onMapClick: (lat: number, lng: number) => void; isAdding: boolean }) {
  useMapEvents({
    click(e) {
      if (isAdding) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

// Map controller for programmatic moves
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

// Calculate 50m x 50m square bounds from center point
function getSquareBounds(lat: number, lng: number, sizeMeters: number = 50): [[number, number], [number, number]] {
  // Approximate conversion: 1 degree latitude ≈ 111,320 meters
  // 1 degree longitude ≈ 111,320 * cos(latitude) meters
  const latDelta = (sizeMeters / 2) / 111320;
  const lngDelta = (sizeMeters / 2) / (111320 * Math.cos((lat * Math.PI) / 180));

  return [
    [lat - latDelta, lng - lngDelta],  // Southwest corner
    [lat + latDelta, lng + lngDelta],  // Northeast corner
  ];
}

// Calculate 25m radius circle bounds (for reference)
function getCircleBounds(lat: number, lng: number, radiusMeters: number = 25): [[number, number], [number, number]] {
  const latDelta = radiusMeters / 111320;
  const lngDelta = radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180));

  return [
    [lat - latDelta, lng - lngDelta],
    [lat + latDelta, lng + lngDelta],
  ];
}

export default function MapView({ plots, isMobile }: MapViewProps) {
  const [plannedPlots, setPlannedPlots] = useState<PlannedPlot[]>([]);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadData, setUploadData] = useState('');
  const [selectedPlot, setSelectedPlot] = useState<Plot | PlannedPlot | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(PROVINCE_CENTERS.eastern_cape);
  const [showPlanned, setShowPlanned] = useState(true);
  const [showSurveyed, setShowSurveyed] = useState(true);
  const [showSquares, setShowSquares] = useState(true);  // Toggle for 50x50m squares
  const [showCircles, setShowCircles] = useState(false); // Toggle for 25m radius circles
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load planned plots from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('ec_planned_plots');
    if (stored) {
      try {
        setPlannedPlots(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load planned plots:', e);
      }
    }
  }, []);

  // Save planned plots to localStorage
  useEffect(() => {
    localStorage.setItem('ec_planned_plots', JSON.stringify(plannedPlots));
  }, [plannedPlots]);

  // Handle map click for adding planned plot
  const handleMapClick = useCallback((lat: number, lng: number) => {
    const newPlot: PlannedPlot = {
      id: `PLANNED-${Date.now()}`,
      latitude: lat,
      longitude: lng,
      site_name: `Planned Plot ${plannedPlots.length + 1}`,
      forest_type: 'afrotemperate',
      province: 'eastern_cape',
      plot_size: SAMPLE_PROTOCOLS.plot_size,
      plot_radius: SAMPLE_PROTOCOLS.plot_radius,
      status: 'planned',
    };
    setPlannedPlots(prev => [...prev, newPlot]);
    setIsAddingMode(false);
    setSelectedPlot(newPlot);
  }, [plannedPlots.length]);

  // Handle file upload
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        setUploadData(content);
        parseUploadedData(content);
      } catch (err) {
        alert('Failed to read file: ' + (err instanceof Error ? err.message : 'Unknown error'));
      }
    };
    reader.readAsText(file);
  }, []);

  // Parse uploaded CSV/JSON data
  const parseUploadedData = useCallback((content: string) => {
    try {
      // Try JSON first
      const jsonData = JSON.parse(content);
      if (Array.isArray(jsonData)) {
        const newPlots: PlannedPlot[] = jsonData.map((item, idx) => ({
          id: item.id || `UPLOADED-${Date.now()}-${idx}`,
          latitude: parseFloat(item.latitude || item.lat || item.y),
          longitude: parseFloat(item.longitude || item.lon || item.lng || item.x),
          site_name: item.site_name || item.name || `Uploaded Plot ${idx + 1}`,
          forest_type: item.forest_type || 'afrotemperate',
          province: item.province || 'eastern_cape',
          plot_size: SAMPLE_PROTOCOLS.plot_size,
          plot_radius: SAMPLE_PROTOCOLS.plot_radius,
          status: 'planned' as const,
        })).filter(p => !isNaN(p.latitude) && !isNaN(p.longitude));

        setPlannedPlots(prev => [...prev, ...newPlots]);
        setShowUploadPanel(false);
        setUploadData('');
        alert(`Successfully uploaded ${newPlots.length} planned plots`);
        return;
      }
    } catch {
      // Not JSON, try CSV
    }

    // Parse CSV
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 2) {
      alert('File appears to be empty or invalid');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const latIdx = headers.findIndex(h => h.includes('lat') || h === 'y');
    const lngIdx = headers.findIndex(h => h.includes('lon') || h.includes('lng') || h === 'x');
    const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('site'));

    if (latIdx === -1 || lngIdx === -1) {
      alert('CSV must contain latitude and longitude columns');
      return;
    }

    const newPlots: PlannedPlot[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      const lat = parseFloat(cols[latIdx]);
      const lng = parseFloat(cols[lngIdx]);
      if (!isNaN(lat) && !isNaN(lng)) {
        newPlots.push({
          id: `UPLOADED-${Date.now()}-${i}`,
          latitude: lat,
          longitude: lng,
          site_name: nameIdx >= 0 ? cols[nameIdx] : `Uploaded Plot ${i}`,
          forest_type: 'afrotemperate',
          province: 'eastern_cape',
          plot_size: SAMPLE_PROTOCOLS.plot_size,
          plot_radius: SAMPLE_PROTOCOLS.plot_radius,
          status: 'planned',
        });
      }
    }

    setPlannedPlots(prev => [...prev, ...newPlots]);
    setShowUploadPanel(false);
    setUploadData('');
    alert(`Successfully uploaded ${newPlots.length} planned plots`);
  }, []);

  // Remove planned plot
  const removePlannedPlot = useCallback((id: string) => {
    setPlannedPlots(prev => prev.filter(p => p.id !== id));
    if (selectedPlot?.id === id) setSelectedPlot(null);
  }, [selectedPlot]);

  // Clear all planned plots
  const clearAllPlanned = useCallback(() => {
    if (confirm('Clear all planned plots?')) {
      setPlannedPlots([]);
      setSelectedPlot(null);
    }
  }, []);

  // Export planned plots
  const exportPlanned = useCallback(() => {
    const data = plannedPlots.map(p => ({
      id: p.id,
      site_name: p.site_name,
      latitude: p.latitude,
      longitude: p.longitude,
      forest_type: p.forest_type,
      province: p.province,
      plot_size: p.plot_size,
      plot_radius: p.plot_radius,
    }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planned-plots-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [plannedPlots]);

  // Get current location
  const goToCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          alert('Could not get location: ' + err.message);
        }
      );
    }
  }, []);

  // Combine surveyed and planned plots for display
  const allPlots = [
    ...(showSurveyed ? plots : []),
    ...(showPlanned ? plannedPlots : []),
  ];

  return (
    <div className="relative w-full h-full">
      {/* Leaflet Map */}
      <MapContainer
        center={mapCenter}
        zoom={8}
        style={{ width: '100%', height: '100%', background: COLORS.bgVoid }}
        zoomControl={!isMobile}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController center={mapCenter} />
        <MapClickHandler onMapClick={handleMapClick} isAdding={isAddingMode} />

        {/* Surveyed Plots */}
        {showSurveyed && plots.map((plot) => (
          <Marker
            key={plot.id}
            position={[plot.latitude, plot.longitude]}
            icon={createPlotIcon(plot.status, false)}
            eventHandlers={{
              click: () => setSelectedPlot(plot),
            }}
          >
            <Popup>
              <div style={{ color: COLORS.bgVoid, minWidth: 200 }}>
                <h3 style={{ fontWeight: 600, marginBottom: 4 }}>{plot.site_name}</h3>
                <p style={{ fontSize: 12, color: '#5a6a54' }}>ID: {plot.plot_id}</p>
                <p style={{ fontSize: 12 }}>Type: {FOREST_TYPE_STYLES[plot.forest_type]?.label || plot.forest_type}</p>
                <p style={{ fontSize: 12 }}>Status: <span style={{ textTransform: 'capitalize' }}>{plot.status}</span></p>
                <p style={{ fontSize: 12 }}>Trees: {plot.total_trees || 0}</p>
                <p style={{ fontSize: 12 }}>Date: {plot.date}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Planned Plots */}
        {showPlanned && plannedPlots.map((plot) => (
          <Marker
            key={plot.id}
            position={[plot.latitude, plot.longitude]}
            icon={plannedIcon}
            eventHandlers={{
              click: () => setSelectedPlot(plot),
            }}
          >
            <Popup>
              <div style={{ color: COLORS.bgVoid, minWidth: 200 }}>
                <h3 style={{ fontWeight: 600, marginBottom: 4, color: COLORS.accentGold }}>
                  ⬡ {plot.site_name}
                </h3>
                <p style={{ fontSize: 12, color: '#5a6a54' }}>ID: {plot.id}</p>
                <p style={{ fontSize: 12 }}>Type: {FOREST_TYPE_STYLES[plot.forest_type]?.label || plot.forest_type}</p>
                <p style={{ fontSize: 12 }}>Status: <span style={{ color: COLORS.accentGold, fontWeight: 600 }}>PLANNED</span></p>
                <p style={{ fontSize: 12 }}>Size: {plot.plot_size}</p>
                <p style={{ fontSize: 12 }}>Radius: {plot.plot_radius}m</p>
                <button
                  onClick={() => removePlannedPlot(plot.id)}
                  style={{
                    marginTop: 8,
                    padding: '4px 12px',
                    background: '#d44',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Remove
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* 50m x 50m Squares for Planned Plots */}
        {showPlanned && showSquares && plannedPlots.map((plot) => {
          const squareBounds = getSquareBounds(plot.latitude, plot.longitude, 50);
          return (
            <Rectangle
              key={`square-${plot.id}`}
              bounds={squareBounds}
              pathOptions={{
                color: COLORS.accentGold,
                fillColor: COLORS.accentGold,
                fillOpacity: 0.08,
                weight: 2,
                dashArray: '8, 4',
                lineCap: 'square',
              }}
            />
          );
        })}

        {/* 25m Radius Circles for Planned Plots (optional, for reference) */}
        {showPlanned && showCircles && plannedPlots.map((plot) => {
          const circleBounds = getCircleBounds(plot.latitude, plot.longitude, plot.plot_radius);
          return (
            <Rectangle
              key={`circle-${plot.id}`}
              bounds={circleBounds}
              pathOptions={{
                color: COLORS.accentGold,
                fillColor: 'transparent',
                fillOpacity: 0,
                weight: 1,
                dashArray: '4, 6',
                lineCap: 'round',
                opacity: 0.5,
              }}
            />
          );
        })}
      </MapContainer>

      {/* Map Controls Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
        {/* Layer Toggle */}
        <div
          className="rounded-xl p-2 flex flex-col gap-2"
          style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderSubtle}` }}
        >
          <button
            onClick={() => setShowSurveyed(!showSurveyed)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
            style={{
              backgroundColor: showSurveyed ? `${COLORS.accentOlive}20` : 'transparent',
              color: showSurveyed ? COLORS.accentOlive : COLORS.textMuted,
            }}
          >
            <Layers size={14} />
            <span>Surveyed</span>
            <div className="w-2 h-2 rounded-full ml-auto" style={{ background: COLORS.accentOlive }} />
          </button>
          <button
            onClick={() => setShowPlanned(!showPlanned)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
            style={{
              backgroundColor: showPlanned ? `${COLORS.accentGold}20` : 'transparent',
              color: showPlanned ? COLORS.accentGold : COLORS.textMuted,
            }}
          >
            <Crosshair size={14} />
            <span>Planned</span>
            <div className="w-2 h-2 rounded-full ml-auto" style={{ background: COLORS.accentGold }} />
          </button>

          {/* Square/Circle toggle - only visible when planned plots shown */}
          {showPlanned && (
            <>
              <div className="h-px mx-2" style={{ backgroundColor: COLORS.borderSubtle }} />
              <button
                onClick={() => setShowSquares(!showSquares)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                style={{
                  backgroundColor: showSquares ? `${COLORS.accentGold}15` : 'transparent',
                  color: showSquares ? COLORS.accentGold : COLORS.textMuted,
                }}
              >
                <Square size={14} />
                <span>50×50m Square</span>
                {showSquares && <Check size={12} className="ml-auto" />}
              </button>
              <button
                onClick={() => setShowCircles(!showCircles)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                style={{
                  backgroundColor: showCircles ? `${COLORS.accentGold}15` : 'transparent',
                  color: showCircles ? COLORS.accentGold : COLORS.textMuted,
                }}
              >
                <CircleIcon size={14} />
                <span>25m Radius</span>
                {showCircles && <Check size={12} className="ml-auto" />}
              </button>
            </>
          )}
        </div>

        {/* Add Plot Button */}
        <button
          onClick={() => setIsAddingMode(!isAddingMode)}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all"
          style={{
            backgroundColor: isAddingMode ? COLORS.accentGold : COLORS.bgEarth,
            color: isAddingMode ? COLORS.bgVoid : COLORS.textPrimary,
            border: `1px solid ${isAddingMode ? COLORS.accentGold : COLORS.borderSubtle}`,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          {isAddingMode ? <X size={16} /> : <Plus size={16} />}
          {isAddingMode ? 'Cancel' : 'Add Plot'}
        </button>

        {/* Upload Button */}
        <button
          onClick={() => setShowUploadPanel(!showUploadPanel)}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium"
          style={{
            backgroundColor: showUploadPanel ? `${COLORS.accentTerracotta}20` : COLORS.bgEarth,
            color: showUploadPanel ? COLORS.accentTerracotta : COLORS.textPrimary,
            border: `1px solid ${showUploadPanel ? COLORS.accentTerracotta : COLORS.borderSubtle}`,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          <Upload size={16} />
          Upload
        </button>

        {/* GPS Button */}
        <button
          onClick={goToCurrentLocation}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium"
          style={{
            backgroundColor: COLORS.bgEarth,
            color: COLORS.textPrimary,
            border: `1px solid ${COLORS.borderSubtle}`,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          <Navigation size={16} />
          GPS
        </button>
      </div>

      {/* Add Mode Indicator */}
      {isAddingMode && (
        <div
          className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl text-sm font-medium z-[1000]"
          style={{
            backgroundColor: COLORS.accentGold,
            color: COLORS.bgVoid,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          Click on map to add planned plot (50×50m)
        </div>
      )}

      {/* Upload Panel */}
      {showUploadPanel && (
        <div
          className="absolute top-20 right-4 w-80 rounded-xl p-4 z-[1000]"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
              Upload Planned Plots
            </h3>
            <button onClick={() => setShowUploadPanel(false)} style={{ color: COLORS.textMuted }}>
              <X size={16} />
            </button>
          </div>

          <p className="text-xs mb-3" style={{ color: COLORS.textSecondary }}>
            Upload CSV or JSON with plot coordinates. Each plot will be shown as a 50×50m square.
          </p>

          <input
            type="file"
            ref={fileInputRef}
            accept=".csv,.json,.geojson"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm mb-3"
            style={{
              backgroundColor: `${COLORS.accentTerracotta}20`,
              color: COLORS.accentTerracotta,
              border: `1px dashed ${COLORS.accentTerracotta}`,
            }}
          >
            <Upload size={16} />
            Select File (CSV/JSON)
          </button>

          {uploadData && (
            <div className="mt-2">
              <p className="text-xs" style={{ color: COLORS.textMuted }}>Preview:</p>
              <pre
                className="mt-1 p-2 rounded text-xs overflow-auto max-h-32"
                style={{ backgroundColor: COLORS.bgVoid, color: COLORS.textSecondary }}
              >
                {uploadData.substring(0, 500)}...
              </pre>
            </div>
          )}

          <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${COLORS.borderSubtle}` }}>
            <p className="text-xs mb-2" style={{ color: COLORS.textMuted }}>
              {plannedPlots.length} planned plot{plannedPlots.length !== 1 ? 's' : ''} ({plannedPlots.length * 0.25} ha total)
            </p>
            <div className="flex gap-2">
              <button
                onClick={exportPlanned}
                className="flex-1 px-3 py-2 rounded-lg text-xs"
                style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textPrimary }}
              >
                Export JSON
              </button>
              <button
                onClick={clearAllPlanned}
                className="px-3 py-2 rounded-lg text-xs"
                style={{ backgroundColor: '#d44', color: 'white' }}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Plot Info Panel */}
      {selectedPlot && (
        <div
          className="absolute bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-80 rounded-xl p-4 z-[1000]"
          style={{
            backgroundColor: COLORS.bgEarth,
            border: `1px solid ${COLORS.borderSubtle}`,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold" style={{ color: COLORS.textPrimary }}>
              {'status' in selectedPlot && selectedPlot.status === 'planned' ? (
                <span style={{ color: COLORS.accentGold }}>⬡ Planned Plot</span>
              ) : (
                'Surveyed Plot'
              )}
            </h3>
            <button onClick={() => setSelectedPlot(null)} style={{ color: COLORS.textMuted }}>
              <X size={16} />
            </button>
          </div>

          <div className="space-y-1 text-xs" style={{ color: COLORS.textSecondary }}>
            <p><strong style={{ color: COLORS.textPrimary }}>Name:</strong> {selectedPlot.site_name}</p>
            <p><strong style={{ color: COLORS.textPrimary }}>ID:</strong> {'plot_id' in selectedPlot ? selectedPlot.plot_id : selectedPlot.id}</p>
            <p><strong style={{ color: COLORS.textPrimary }}>Coords:</strong> {selectedPlot.latitude.toFixed(5)}, {selectedPlot.longitude.toFixed(5)}</p>
            {'status' in selectedPlot && selectedPlot.status === 'planned' && (
              <>
                <p><strong style={{ color: COLORS.textPrimary }}>Size:</strong> {selectedPlot.plot_size} (0.25 ha)</p>
                <p><strong style={{ color: COLORS.textPrimary }}>Radius:</strong> {selectedPlot.plot_radius}m</p>
                <p><strong style={{ color: COLORS.textPrimary }}>Type:</strong> {FOREST_TYPE_STYLES[selectedPlot.forest_type]?.label || selectedPlot.forest_type}</p>
              </>
            )}
            {'total_trees' in selectedPlot && (
              <>
                <p><strong style={{ color: COLORS.textPrimary }}>Trees:</strong> {selectedPlot.total_trees}</p>
                <p><strong style={{ color: COLORS.textPrimary }}>Date:</strong> {selectedPlot.date}</p>
                <p><strong style={{ color: COLORS.textPrimary }}>Enumerator:</strong> {selectedPlot.enumerator}</p>
              </>
            )}
          </div>

          {'status' in selectedPlot && selectedPlot.status === 'planned' && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  setMapCenter([selectedPlot.latitude, selectedPlot.longitude]);
                }}
                className="flex-1 px-3 py-2 rounded-lg text-xs"
                style={{ backgroundColor: COLORS.accentGold, color: COLORS.bgVoid }}
              >
                Center Map
              </button>
              <button
                onClick={() => removePlannedPlot(selectedPlot.id)}
                className="px-3 py-2 rounded-lg text-xs"
                style={{ backgroundColor: '#d44', color: 'white' }}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      <div
        className="absolute bottom-20 left-4 rounded-xl p-3 z-[1000] hidden md:block"
        style={{
          backgroundColor: COLORS.bgEarth,
          border: `1px solid ${COLORS.borderSubtle}`,
          boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
        }}
      >
        <p className="text-xs font-semibold mb-2" style={{ color: COLORS.textPrimary }}>Legend</p>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ background: COLORS.accentOlive }} />
            <span className="text-xs" style={{ color: COLORS.textSecondary }}>Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ background: COLORS.accentTerracotta }} />
            <span className="text-xs" style={{ color: COLORS.textSecondary }}>Pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm" style={{ background: COLORS.accentGold, transform: 'rotate(45deg)' }} />
            <span className="text-xs" style={{ color: COLORS.textSecondary }}>Planned</span>
          </div>
          <div className="h-px my-1" style={{ backgroundColor: COLORS.borderSubtle }} />
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border border-dashed" style={{ borderColor: COLORS.accentGold, background: `${COLORS.accentGold}15` }} />
            <span className="text-xs" style={{ color: COLORS.textSecondary }}>50×50m Plot</span>
          </div>
        </div>
      </div>

      {/* Planned plots count badge */}
      {plannedPlots.length > 0 && (
        <div
          className="absolute bottom-20 right-4 md:bottom-4 px-3 py-1.5 rounded-full text-xs font-medium z-[1000]"
          style={{
            backgroundColor: COLORS.accentGold,
            color: COLORS.bgVoid,
          }}
        >
          {plannedPlots.length} planned • {plannedPlots.length * 0.25} ha
        </div>
      )}
    </div>
  );
}

// Small circle icon component for the layer toggle
function CircleIcon({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size || 16}
      height={size || 16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
    </svg>
  );
}

function Check({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size || 16}
      height={size || 16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}