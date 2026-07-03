import { useState, useEffect, useCallback } from 'react';
import type { ViewType } from '@/types';
import { AuthProvider } from '@/contexts/AuthContext';
import { usePlots, useStats } from '@/lib/dataApi';
import { initOnlineListeners, startAutoSync } from '@/lib/sync';
import Navbar from '@/components/Navbar';
import MobileNav from '@/components/MobileNav';
import MapView from '@/components/MapView';
import StatisticsView from '@/components/StatisticsView';
import TableView from '@/components/TableView';
import SurveyCollect from '@/components/survey/SurveyCollect';
import LoginModal from '@/components/LoginModal';
import SyncStatusBar from '@/components/SyncStatusBar';
import { COLORS } from '@/lib/constants';

import { SplashScreen } from '@capacitor/splash-screen';




function AppContent() {
  const [activeView, setActiveView] = useState<ViewType>('map');
  const [isMobile, setIsMobile] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [onlineState, setOnlineState] = useState(true);

  // ═══ SINGLE SOURCE OF TRUTH: Fetch all data at App level ═══
  const {
    plots,
    loading: plotsLoading,
    refetch: refetchPlots,
    source: plotsSource,
  } = usePlots();

  const {
    stats,
    loading: statsLoading,
    refetch: refetchStats,
    source: statsSource,
  } = useStats();

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // In your App component or main entry:
  useEffect(() => {
    // Hide splash when app is fully mounted
    SplashScreen.hide({ fadeOutDuration: 500 });
  }, []);

  // Initialize online listeners and auto-sync
  useEffect(() => {
    const cleanupOnline = initOnlineListeners((online) => {
      setOnlineState(online);
      if (online) {
        // Refresh data when coming back online
        refetchPlots();
        refetchStats();
      }
    });
    const cleanupSync = startAutoSync(30000, () => {
      refetchPlots();
      refetchStats();
    });
    return () => {
      cleanupOnline();
      cleanupSync();
    };
  }, [refetchPlots, refetchStats]);

  const handleViewChange = useCallback((view: ViewType) => {
    setActiveView(view);
  }, []);

  const handleLoginClick = useCallback(() => {
    setLoginOpen(true);
  }, []);

  return (
    <div
      className="flex flex-col h-screen w-screen overflow-hidden"
      style={{ backgroundColor: COLORS.bgVoid }}
    >
      {/* Navigation */}
      <Navbar
        activeView={activeView}
        onViewChange={handleViewChange}
        plotCount={plots.length}
        onLoginClick={handleLoginClick}
      />

      {/* Sync Status Bar */}
      <SyncStatusBar />

      {/* Main Content - Per-view scrolling */}
      <main className="flex-1 relative overflow-hidden">
        {plotsLoading && activeView !== 'collect' ? (
          <div className="flex items-center justify-center h-full" style={{ color: COLORS.textMuted }}>
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 rounded-full animate-spin" style={{ borderColor: `${COLORS.accentOlive}40`, borderTopColor: COLORS.accentOlive }} />
              <span className="text-sm">Loading data from {plotsSource === 'api' ? 'server' : 'local storage'}...</span>
            </div>
          </div>
        ) : (
          <>
            {/* MapView: Non-scrolling (has its own pan/zoom) */}
            {activeView === 'map' && (
              <div className="h-full w-full overflow-hidden">
                <MapView plots={plots} isMobile={isMobile} />
              </div>
            )}

            {/* StatisticsView: Scrollable */}
            {activeView === 'statistics' && (
              <div className="h-full w-full overflow-auto">
                <StatisticsView
                  plots={plots}
                  stats={stats}
                  loading={statsLoading}
                  source={statsSource}
                />
              </div>
            )}

            {/* TableView: Scrollable */}
            {activeView === 'table' && (
              <div className="h-full w-full overflow-auto">
                <TableView plots={plots} />
              </div>
            )}

            {/* SurveyCollect: Scrollable */}
            {activeView === 'collect' && (
              <div className="h-full w-full overflow-auto">
                <SurveyCollect />
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer (desktop only) */}
      {!isMobile && (
        <footer
          className="shrink-0 flex items-center justify-between px-6"
          style={{ height: 36, backgroundColor: COLORS.bgVoid, borderTop: `1px solid ${COLORS.borderSubtle}` }}
        >
          <span className="text-[11px]" style={{ color: COLORS.textMuted }}>
            Eastern Cape Carbon &amp; Biodiversity Survey 2024
          </span>
          <div className="flex items-center gap-3">
            <span className="text-[11px]" style={{ color: COLORS.textMuted }}>
              {plotsSource === 'api' ? 'Connected to API' : 'Local data mode'} | {onlineState ? 'Online' : 'Offline'}
            </span>
            <span className="text-[11px]" style={{ color: COLORS.textMuted }}>
              Powered by Leaflet | OpenStreetMap
            </span>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Navigation */}
      <MobileNav activeView={activeView} onViewChange={handleViewChange} />

      {/* Login Modal */}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}