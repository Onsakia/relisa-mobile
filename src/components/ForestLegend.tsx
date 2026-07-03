import { useState } from 'react';
import { FOREST_TYPE_STYLES } from '@/lib/constants';

interface ForestLegendProps {
  hiddenTypes: Set<string>;
  onToggle: (type: string) => void;
}

export default function ForestLegend({ hiddenTypes, onToggle }: ForestLegendProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        backgroundColor: 'rgba(18, 26, 18, 0.92)',
        backdropFilter: 'blur(8px)',
        border: '1px solid #1f2f1f',
      }}
    >
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold uppercase tracking-wider"
        style={{ color: '#8a9a84' }}
      >
        <span>Forest Type</span>
        <span className="text-lg leading-none">{collapsed ? '+' : '−'}</span>
      </button>
      {!collapsed && (
        <div className="px-4 pb-3 space-y-1.5">
          {Object.entries(FOREST_TYPE_STYLES).map(([type, style]) => {
            const isHidden = hiddenTypes.has(type);
            return (
              <button
                key={type}
                onClick={() => onToggle(type)}
                className="flex items-center gap-2.5 w-full py-1 text-left transition-opacity duration-200"
                style={{ opacity: isHidden ? 0.4 : 1 }}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{
                    backgroundColor: style.color,
                    opacity: isHidden ? 0.3 : 1,
                  }}
                />
                <span
                  className="text-xs"
                  style={{
                    color: isHidden ? '#5a6a54' : '#8a9a84',
                    textDecoration: isHidden ? 'line-through' : 'none',
                  }}
                >
                  {style.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
