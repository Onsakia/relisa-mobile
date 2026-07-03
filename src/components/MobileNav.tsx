import { MapPin, BarChart3, Table2, ClipboardList } from 'lucide-react';
import type { ViewType } from '@/types';
import { COLORS } from '@/lib/constants';

interface MobileNavProps {
  activeView: ViewType;
  onViewChange: (view: ViewType) => void;
}

export default function MobileNav({ activeView, onViewChange }: MobileNavProps) {
  const tabs: { key: ViewType; label: string; icon: React.ReactNode }[] = [
    { key: 'map', label: 'Map', icon: <MapPin size={22} /> },
    { key: 'statistics', label: 'Stats', icon: <BarChart3 size={22} /> },
    { key: 'table', label: 'Data', icon: <Table2 size={22} /> },
    { key: 'collect', label: 'Collect', icon: <ClipboardList size={22} /> },
  ];

  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-[1000] flex items-center justify-around"
      style={{
        height: 60,
        backgroundColor: `${COLORS.bgEarth}f5`,
        backdropFilter: 'blur(12px)',
        borderTop: `1px solid ${COLORS.borderSubtle}`,
      }}
    >
      {tabs.map(tab => {
        const isActive = activeView === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onViewChange(tab.key)}
            className="flex flex-col items-center justify-center gap-1 px-3 py-2 transition-colors duration-200"
          >
            <span style={{ color: isActive ? COLORS.accentOlive : COLORS.textMuted }}>
              {tab.icon}
            </span>
            <span
              className="text-[10px] font-medium"
              style={{ color: isActive ? COLORS.accentOlive : COLORS.textMuted }}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
