'use client';

import { useState, useMemo } from 'react';
import { KEY_LAYOUT, getKeysForFinger } from '@/lib/typing-game/key-map';
import type { FingerEfficiency, FingerId } from '@/lib/typing-game/types';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

interface FingerEfficiencyMatrixProps {
  fingerEfficiency: FingerEfficiency[];
  onFingerClick?: (finger: FingerId) => void;
}

const FINGER_ORDER: FingerId[] = ['L5', 'L4', 'L3', 'L2', 'L1', 'R1', 'R2', 'R3', 'R4', 'R5'];
const FINGER_LABELS: Record<FingerId, string> = {
  'L5': 'L. Pinky', 'L4': 'L. Ring', 'L3': 'L. Middle', 'L2': 'L. Index', 'L1': 'L. Thumb',
  'R1': 'R. Thumb', 'R2': 'R. Index', 'R3': 'R. Middle', 'R4': 'R. Ring', 'R5': 'R. Pinky',
};

export function FingerEfficiencyMatrix({ fingerEfficiency, onFingerClick }: FingerEfficiencyMatrixProps) {
  const [selectedFinger, setSelectedFinger] = useState<FingerId | null>(null);
  
  const effMap = useMemo(() => {
    const map: Record<FingerId, FingerEfficiency> = {} as any;
    for (const f of fingerEfficiency) {
      map[f.finger] = f;
    }
    return map;
  }, [fingerEfficiency]);
  
  const maxKeystrokes = Math.max(...fingerEfficiency.map(f => f.totalKeystrokes), 1);
  
  return (
    <div style={styles.container}>
      <div style={styles.handDiagram}>
        <svg viewBox="0 0 400 300" style={styles.handSvg}>
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          <path 
            d="M100,280 Q80,250 70,200 Q60,150 80,100 Q100,50 150,50 Q200,50 250,100 Q270,150 260,200 Q250,250 230,280 Z"
            fill="rgba(30,30,50,0.8)"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="2"
          />
          
          {FINGER_ORDER.map(finger => {
            const eff = effMap[finger];
            if (!eff) return null;
            const color = GAME_CONSTANTS.FINGER_COLORS[finger];
            const intensity = Math.min(1, eff.loadPercentage / 0.2);
            const hasWeakness = eff.weaknessFlags.length > 0;
            const isSelected = selectedFinger === finger;
            
            const positions: Record<FingerId, { x: number; y: number; tipX: number; tipY: number }> = {
              'L5': { x: 85, y: 200, tipX: 70, tipY: 180 },
              'L4': { x: 100, y: 180, tipX: 90, tipY: 150 },
              'L3': { x: 120, y: 170, tipX: 115, tipY: 130 },
              'L2': { x: 145, y: 165, tipX: 145, tipY: 120 },
              'L1': { x: 170, y: 200, tipX: 170, tipY: 180 },
              'R1': { x: 230, y: 200, tipX: 230, tipY: 180 },
              'R2': { x: 255, y: 165, tipX: 255, tipY: 120 },
              'R3': { x: 280, y: 170, tipX: 285, tipY: 130 },
              'R4': { x: 300, y: 180, tipX: 310, tipY: 150 },
              'R5': { x: 315, y: 200, tipX: 330, tipY: 180 },
            };
            
            const pos = positions[finger];
            
            return (
              <g key={finger} onClick={() => { setSelectedFinger(finger); onFingerClick?.(finger); }} style={{ cursor: 'pointer' }}>
                <path
                  d={`M${pos.x},${pos.y} Q${(pos.x + pos.tipX)/2},${(pos.y + pos.tipY)/2 - 20} ${pos.tipX},${pos.tipY}`}
                  stroke={color}
                  strokeWidth={isSelected ? 6 : hasWeakness ? 4 : 3}
                  fill="none"
                  strokeLinecap="round"
                  filter={hasWeakness ? 'url(#glow)' : 'none'}
                  opacity={0.7 + intensity * 0.3}
                />
                <circle
                  cx={pos.tipX}
                  cy={pos.tipY}
                  r={isSelected ? 10 : hasWeakness ? 8 : 6}
                  fill={color}
                  filter={hasWeakness ? 'url(#glow)' : 'none'}
                />
              </g>
            );
          })}
          
          <circle cx={200} cy={150} r={50} fill="rgba(30,30,50,0.6)" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
        </svg>
      </div>
      
      <div style={styles.barsContainer}>
        {FINGER_ORDER.map(finger => {
          const eff = effMap[finger];
          if (!eff) return null;
          
          const color = GAME_CONSTANTS.FINGER_COLORS[finger];
          const loadPct = Math.round(eff.loadPercentage * 100);
          const accPct = Math.round(eff.accuracy * 100);
          const fatiguePct = Math.round(eff.fatigueScore * 100);
          const hasWeakness = eff.weaknessFlags.length > 0;
          const isSelected = selectedFinger === finger;
          
          return (
            <div key={finger} style={{ ...styles.barRow, borderLeft: isSelected ? `4px solid ${color}` : 'none' }} onClick={() => { setSelectedFinger(finger); onFingerClick?.(finger); }}>
              <div style={{ ...styles.fingerLabel, color, background: isSelected ? `${color}20` : 'transparent' }}>
                {FINGER_LABELS[finger]}
                {hasWeakness && <span style={styles.warningBadge}>⚠</span>}
              </div>
              <div style={styles.barWrapper}>
                <div style={{ 
                  ...styles.bar, 
                  width: `${Math.min(100, loadPct * 2)}%`,
                  background: `linear-gradient(90deg, ${color}, ${color}80)`,
                }} />
              </div>
              <div style={styles.barStats}>
                <span>{loadPct}% load</span>
                <span>{accPct}% acc</span>
                <span>{eff.avgLatencyMs.toFixed(0)}ms</span>
                {fatiguePct > 50 && <span style={{ color: '#EF4444' }}>{fatiguePct}% fatigue</span>}
              </div>
            </div>
          );
        })}
      </div>
      
      {selectedFinger && effMap[selectedFinger] && (
        <div style={styles.detailPanel}>
          <div style={styles.detailTitle}>Finger Details — {FINGER_LABELS[selectedFinger]}</div>
          <div style={styles.detailGrid}>
            <DetailRow label="Assigned Keys" value={effMap[selectedFinger].assignedKeys.map(k => KEY_LAYOUT.find(k2 => k2.code === k)?.display).join(', ')} />
            <DetailRow label="Total Keystrokes" value={effMap[selectedFinger].totalKeystrokes.toLocaleString()} />
            <DetailRow label="Correct" value={effMap[selectedFinger].correctKeystrokes.toLocaleString()} />
            <DetailRow label="Accuracy" value={`${Math.round(effMap[selectedFinger].accuracy * 100)}%`} />
            <DetailRow label="Avg Latency" value={`${effMap[selectedFinger].avgLatencyMs.toFixed(0)}ms`} />
            <DetailRow label="Load Share" value={`${Math.round(effMap[selectedFinger].loadPercentage * 100)}%`} />
            <DetailRow label="Fatigue Index" value={`${Math.round(effMap[selectedFinger].fatigueScore * 100)}%`} />
            <DetailRow label="Weakness Flags" value={effMap[selectedFinger].weaknessFlags.join(', ') || 'None'} />
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.detailRow}>
      <span style={styles.detailLabel}>{label}</span>
      <span style={styles.detailValue}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 24, fontFamily: 'system-ui, sans-serif' },
  handDiagram: { height: 300, background: 'rgba(0,0,0,0.3)', borderRadius: 16, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  handSvg: { width: '100%', height: '100%' },
  barsContainer: { display: 'flex', flexDirection: 'column', gap: 12 },
  barRow: { 
    display: 'flex', 
    alignItems: 'center', 
    gap: 16, 
    padding: '12px 16px', 
    background: 'rgba(0,0,0,0.3)', 
    borderRadius: 12,
    transition: 'background 0.2s',
  },
  fingerLabel: { 
    width: 90, 
    fontWeight: 600, 
    fontSize: 13,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  warningBadge: { fontSize: 10, background: '#EF4444', color: '#fff', padding: '2px 6px', borderRadius: 10 },
  barWrapper: { flex: 1, height: 12, background: 'rgba(255,255,255,0.1)', borderRadius: 6, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 6, transition: 'width 0.3s ease' },
  barStats: { display: 'flex', gap: 16, fontSize: 11, color: '#999', minWidth: 280 },
  detailPanel: { 
    background: 'rgba(11, 25, 44, 0.8)', 
    border: '1px solid rgba(201, 162, 39, 0.3)', 
    borderRadius: 16, 
    padding: 24 
  },
  detailTitle: { fontSize: 16, fontWeight: 700, color: '#FFD700', marginBottom: 16 },
  detailGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 },
  detailRow: { 
    display: 'flex', 
    flexDirection: 'column', 
    gap: 4, 
    background: 'rgba(0,0,0,0.3)', 
    padding: 12, 
    borderRadius: 8 
  },
  detailLabel: { fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' },
  detailValue: { fontSize: 13, color: '#fff', fontWeight: 500, fontFamily: 'monospace' },
};