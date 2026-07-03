import { MapPin, BarChart3, Table2, TreePine, ClipboardList, LogIn, LogOut, User } from 'lucide-react';
import type { ViewType } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS } from '@/lib/constants';

interface NavbarProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
  plotCount: number;
  onLoginClick: () => void;
}

export default function Navbar({ activeView, onViewChange, plotCount, onLoginClick }: NavbarProps) {
  const { user, isLoggedIn, logout } = useAuth();

  const navItems: { key: ViewType; label: string; icon: React.ReactNode }[] = [
    { key: 'map', label: 'Map', icon: <MapPin size={18} /> },
    { key: 'statistics', label: 'Statistics', icon: <BarChart3 size={18} /> },
    { key: 'table', label: 'Data', icon: <Table2 size={18} /> },
    { key: 'collect', label: 'Collect', icon: <ClipboardList size={18} /> },
  ];

  return (
    <nav
      className="flex items-center justify-between px-4 md:px-6 shrink-0"
      style={{
        height: 64,
        backgroundColor: COLORS.bgEarth,
        borderBottom: `1px solid ${COLORS.borderSubtle}`,
      }}
    >
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center justify-center rounded-lg"
          style={{ width: 32, height: 32, backgroundColor: COLORS.bgMoss }}
        >
          <TreePine size={20} color={COLORS.accentOlive} />
        </div>
        <div className="hidden sm:block">
          <h1
            className="text-lg leading-tight"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 600,
              color: COLORS.textPrimary,
            }}
          >
            EC Carbon Survey
          </h1>
        </div>
      </div>

      {/* Desktop Nav Links */}
      <div className="hidden md:flex items-center gap-1">
        {navItems.map(item => {
          const isActive = activeView === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onViewChange(item.key)}
              className="relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
              style={{
                color: isActive ? COLORS.accentOlive : COLORS.textSecondary,
                backgroundColor: isActive ? COLORS.bgMoss : 'transparent',
                letterSpacing: '0.05em',
              }}
            >
              {item.icon}
              {item.label}
              {isActive && (
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 rounded-full"
                  style={{ width: '60%', backgroundColor: COLORS.accentOlive }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <span className="hidden lg:inline text-xs" style={{ color: COLORS.textMuted }}>
          {plotCount} plots
        </span>

        {/* Auth */}
        {isLoggedIn ? (
          <div className="flex items-center gap-2">
            <span className="hidden md:flex items-center gap-1 text-xs" style={{ color: COLORS.textSecondary }}>
              <User size={12} />
              {user?.username}
            </span>
            <button
              onClick={logout}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-colors"
              style={{ color: COLORS.textMuted, backgroundColor: COLORS.bgMoss }}
              title="Sign Out"
            >
              <LogOut size={12} />
            </button>
          </div>
        ) : (
          <button
            onClick={onLoginClick}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            style={{ backgroundColor: COLORS.bgMoss, color: COLORS.accentOlive }}
          >
            <LogIn size={12} />
            Sign In
          </button>
        )}

        <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: COLORS.accentOlive }} />
      </div>
    </nav>
  );
}
