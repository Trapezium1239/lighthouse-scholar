'use client';

import { useState, useMemo } from 'react';
import { KEY_LAYOUT } from '@/lib/typing-game/key-map';
import type { KeyHeatmap, KeyCode } from '@/lib/typing-game/types';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

interface HeatmapKeyboardProps {
  heatmap: KeyHeatmap;
  selectedZone?: 1|2|3|4|5;
  onKeyClick?: (code: KeyCode) => void;
  colorBlindMode?: boolean;
}

export function HeatmapKeyboard({ heatmap, selectedZone, onKeyClick, colorBlindMode = false }: HeatmapKeyboardProps) {
  const [hoveredKey, setHoveredKey] = useState<KeyCode | null>(null);
  
  const zoneKeys = useMemo(() => {
    if (!selectedZone) return KEY_LAYOUT;
    return KEY_LAYOUT.filter(k => k.zone === selectedZone);
  }, [selectedZone]);
  
  const getKeyColor = (code: KeyCode) => {
    const entry = heatmap[code];
    if (!entry) return '#333';
    
    const baseColor = GAME_CONSTANTS.HEATMAP_COLORS[entry.masteryLevel] || '#333';
    
    if (colorBlindMode) {
      const patterns: Record<string, string> = {
        mastered: 'repeating-linear-gradient(45deg, #059669, #059669 4px, #047857 4px, #047857 8px)',
        developing: 'repeating-linear-gradient(45deg, #F59E0B, #F59E0B 4px, #D97706 4px, #D97706 8px)',
        needs_focus: 'repeating-linear-gradient(45deg, #EF4444, #EF4444 4px, #DC2626 4px, #DC2626 8px)',
      };
      return patterns[entry.masteryLevel] || baseColor;
    }
    
    return baseColor;
  };
  
  const getKeyPattern = (code: KeyCode) => {
    if (!colorBlindMode) return 'none';
    const entry = heatmap[code];
    if (!entry) return 'none';
    
    switch (entry.masteryLevel) {
      case 'mastered': return 'diagonal-stripes';
      case 'developing': return 'dots';
      case 'needs_focus': return 'crosshatch';
      default: return 'none';
    }
  };
  
  return (
    <div style={styles.container}>
      <div style={styles.legend}>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: GAME_CONSTANTS.HEATMAP_COLORS.mastered }} />
          <span>Mastered</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: GAME_CONSTANTS.HEATMAP_COLORS.developing }} />
          <span>Developing</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, background: GAME_CONSTANTS.HEATMAP_COLORS.needs_focus }} />
          <span>Needs Focus</span>
        </div>
      </div>
      
      <svg 
        viewBox="0 0 1200 500" 
        style={styles.svg}
        onMouseLeave={() => setHoveredKey(null)}
      >
        <defs>
          <pattern id="diagonal-stripes" patternUnits="userSpaceOnUse" width="8" height="8">
            <line x1="0" y1="8" x2="8" y2="0" stroke="white" strokeWidth="1.5" opacity="0.4" />
          </pattern>
          <pattern id="dots" patternUnits="userSpaceOnUse" width="8" height="8">
            <circle cx="4" cy="4" r="2" fill="white" opacity="0.4" />
          </pattern>
          <pattern id="crosshatch" patternUnits="userSpaceOnUse" width="8" height="8">
            <line x1="0" y1="8" x2="8" y2="0" stroke="white" strokeWidth="1" opacity="0.4" />
            <line x1="0" y1="0" x2="8" y2="8" stroke="white" strokeWidth="1" opacity="0.4" />
          </pattern>
        </defs>
        
        {zoneKeys.map(key => {
          const entry = heatmap[key.code];
          const isHovered = hoveredKey === key.code;
          const color = getKeyColor(key.code);
          const mastery = entry?.masteryLevel || 'needs_focus';
          
          return (
            <g 
              key={key.code}
              onMouseEnter={() => setHoveredKey(key.code)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onKeyClick?.(key.code)}
              style={{ cursor: onKeyClick ? 'pointer' : 'default', transition: 'transform 0.1s' }}
              transform={isHovered ? 'scale(1.05)' : undefined}
            >
              <rect
                x={key.x * 10}
                y={key.y * 10}
                width={key.width * 10}
                height={key.height * 10}
                rx={2}
                fill={color}
                stroke={isHovered ? '#FFD700' : 'rgba(255,255,255,0.2)'}
                strokeWidth={isHovered ? 2 : 1}
                style={colorBlindMode && mastery !== 'needs_focus' ? { fill: `url(#${getKeyPattern(key.code)})`, fillOpacity: 0.3 } : {}}
              />
              
              {key.width >= 1 && key.height >= 1 && (
                <text
                  x={key.x * 10 + key.width * 5}
                  y={key.y * 10 + key.height * 5 + 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={Math.min(12, key.width * 8)}
                  fill="#fff"
                  fontWeight="bold"
                  pointerEvents="none"
                >
                  {key.display}
                </text>
              )}
              
              {isHovered && entry && (
                <rect
                  x={key.x * 10}
                  y={key.y * 10 - 30}
                  width={Math.max(key.width * 10, 120)}
                  height={28}
                  rx={4}
                  fill="rgba(0,0,0,0.9)"
                  stroke="#FFD700"
                  strokeWidth={1}
                />
              )}
            </g>
          );
        })}
      </svg>
      
      {hoveredKey && heatmap[hoveredKey] && (
        <div style={styles.tooltip}>
          <div style={styles.tooltipTitle}>{hoveredKey} — {KEY_LAYOUT.find(k => k.code === hoveredKey)?.display}</div>
          <div style={styles.tooltipRow}><span>Hits:</span> <span>{heatmap[hoveredKey].totalHits}</span></div>
          <div style={styles.tooltipRow}><span>Misses:</span> <span>{heatmap[hoveredKey].totalMisses}</span></div>
          <div style={styles.tooltipRow}><span>Avg Latency:</span> <span>{Math.round(heatmap[hoveredKey].avgLatencyMs)}ms</span></div>
          <div style={styles.tooltipRow}><span>Mastery:</span> <span style={{ color: GAME_CONSTANTS.HEATMAP_COLORS[heatmap[hoveredKey].masteryLevel] }}>{heatmap[hoveredKey].masteryLevel}</span></div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { width: '100%', maxWidth: '1200px', margin: '0 auto', fontFamily: 'system-ui, sans-serif' },
  legend: { display: 'flex', gap: 24, justifyContent: 'center', marginBottom: 16, flexWrap: 'wrap' },
  legendItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#ccc' },
  legendColor: { width: 20, height: 20, borderRadius: 4, border: '1px solid rgba(255,255,255,0.2)' },
  svg: { width: '100%', height: 'auto', display: 'block', background: 'rgba(0,0,0,0.2)', borderRadius: 8 },
  tooltip: { 
    position: 'fixed', 
    background: 'rgba(11, 25, 44, 0.98)', 
    border: '1px solid rgba(201, 162, 39, 0.4)', 
    borderRadius: 8, 
    padding: 16, 
    pointerEvents: 'none',
    zIndex: 100,
    fontSize: 13,
    minWidth: 180,
  },
  tooltipTitle: { fontWeight: 700, color: '#FFD700', marginBottom: 8, fontFamily: 'monospace' },
  tooltipRow: { display: 'flex', justifyContent: 'space-between', gap: 16, marginBottom: 4, color: '#ccc' },
};