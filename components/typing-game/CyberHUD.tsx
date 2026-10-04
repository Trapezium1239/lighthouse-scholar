'use client';

import { useGameEngine } from './GameEngine';
import { getZoneConfig } from '@/lib/typing-game/zone-config';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function CyberHUD() {
  const { state, pause, toggleGhost, toggleHUD, toggleHeatmap } = useGameEngine();
  
  if (!state.isInitialized || !state.isPlaying) return null;
  
  const zoneConfig = getZoneConfig(state.currentZone);
  const sessionProgress = state.sessionStartTime > 0 
    ? Math.min(1, (performance.now() - state.sessionStartTime) / zoneConfig.durationMs)
    : 0;
  
  return (
    <div style={styles.container}>
      <div style={styles.left}>
        <div style={styles.zoneBadge}>
          <span style={{ ...styles.zoneIcon, background: zoneConfig.color }}>{zoneConfig.shortName}</span>
          <span style={styles.zoneName}>{zoneConfig.name}</span>
        </div>
        <div style={styles.progressBar}>
          <div style={{ ...styles.progressFill, background: zoneConfig.color, width: `${sessionProgress * 100}%` }} />
        </div>
      </div>
      
      <div style={styles.center}>
        <SolarMomentumGauge 
          ddaSnapshot={state.ddaSnapshot}
          stats={state.stats}
          sessionProgress={sessionProgress}
          onClick={toggleHeatmap}
        />
      </div>
      
      <div style={styles.right}>
        <div style={styles.combo}>
          <span style={styles.comboLabel}>COMBO</span>
          <span style={{ ...styles.comboValue, color: state.stats.combo > 10 ? '#FFD700' : '#fff' }}>
            {state.stats.combo}
            {state.ddaSnapshot.grooveActive && <span style={styles.grooveIndicator} />}
          </span>
          {state.stats.maxCombo > 0 && (
            <span style={styles.maxCombo}>Best: {state.stats.maxCombo}</span>
          )}
        </div>
        <div style={styles.controls}>
          <button style={styles.controlBtn} onClick={toggleGhost} title="Toggle Ghost Racer">
            {state.showGhost ? '👻' : '👻̸'}
          </button>
          <button style={styles.controlBtn} onClick={toggleHeatmap} title="Toggle Heatmap">
            🔥
          </button>
          <button style={styles.controlBtn} onClick={pause} title="Pause">
            ⏸
          </button>
        </div>
        {state.ddaSnapshot.coolDownActive && (
          <div style={styles.cooldownWarning}>
            ⚠ SYSTEMS OVERHEATED - COOL DOWN ACTIVE
          </div>
        )}
      </div>
    </div>
  );
}

function SolarMomentumGauge({ ddaSnapshot, stats, sessionProgress, onClick }: {
  ddaSnapshot: any;
  stats: any;
  sessionProgress: number;
  onClick: () => void;
}) {
  const grooveActive = ddaSnapshot.grooveActive;
  const grooveIntensity = ddaSnapshot.grooveIntensity;
  const coolDownActive = ddaSnapshot.coolDownActive;
  
  return (
    <div style={styles.gaugeContainer} onClick={onClick} title="Click for detailed heatmap">
      <div style={styles.gaugeWrapper}>
        <svg viewBox="0 0 200 200" style={styles.gaugeSvg}>
          <defs>
            <linearGradient id="grooveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00D4FF" />
              <stop offset="50%" stopColor="#FFD700" />
              <stop offset="100%" stopColor="#FF6B35" />
            </linearGradient>
          </defs>
          
          <circle 
            cx="100" cy="100" r="85" 
            fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12"
          />
          
          <circle 
            cx="100" cy="100" r="85" 
            fill="none" 
            stroke={coolDownActive ? '#EF4444' : grooveActive ? 'url(#grooveGradient)' : '#00D4FF'}
            strokeWidth="12"
            strokeDasharray={`${Math.max(0, Math.min(1, sessionProgress)) * 534} 534`}
            strokeLinecap="round"
            style={styles.progressCircle}
          />
          
          {grooveActive && (
            <circle 
              cx="100" cy="100" r="85" 
              fill="none" 
              stroke="#FFD700" 
              strokeWidth="8"
              strokeDasharray={`${grooveIntensity * 534} 534`}
              strokeLinecap="round"
              style={{ ...styles.grooveRing, animation: 'pulse 1s ease-in-out infinite' }}
            />
          )}
        </svg>
        
        <div style={styles.gaugeCenter}>
          <div style={styles.wpm}>{Math.round(stats.wpm || 0)}</div>
          <div style={styles.wpmLabel}>WPM</div>
          <div style={styles.accuracy}>{Math.round((stats.accuracy || 0) * 100)}%</div>
          <div style={styles.accuracyLabel}>ACCURACY</div>
        </div>
      </div>
      
      <div style={styles.ddaInfo}>
        <span>DDA: {ddaSnapshot.level}/10</span>
        <span>Streak: {ddaSnapshot.streak}</span>
        <span>Err: {(ddaSnapshot.errorRate30s * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 24px',
    background: 'rgba(11, 25, 44, 0.95)',
    borderBottom: '1px solid rgba(201, 162, 39, 0.3)',
    backdropFilter: 'blur(10px)',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    fontFamily: 'system-ui, sans-serif',
  },
  left: { display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 200 },
  zoneBadge: { display: 'flex', alignItems: 'center', gap: '8px' },
  zoneIcon: { width: 28, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: '#0B192C' },
  zoneName: { color: '#fff', fontWeight: 600, fontSize: 14, textShadow: '0 0 8px currentColor' },
  progressBar: { height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden', width: 200 },
  progressFill: { height: '100%', transition: 'width 0.3s ease' },
  center: { flex: 1, display: 'flex', justifyContent: 'center' },
  gaugeContainer: { cursor: 'pointer', transition: 'transform 0.2s' },
  gaugeWrapper: { position: 'relative', width: 180, height: 180 },
  gaugeSvg: { width: '100%', height: '100%', transform: 'rotate(-90deg)' },
  progressCircle: { transition: 'stroke-dashoffset 0.3s ease, stroke 0.5s ease' },
  grooveRing: { filter: 'dropShadow(0 0 8px #FFD700)' },
  gaugeCenter: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' },
  wpm: { fontSize: 36, fontWeight: 800, color: '#fff', lineHeight: 1, textShadow: '0 0 16px rgba(0,212,255,0.5)' },
  wpmLabel: { fontSize: 10, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 2 },
  accuracy: { fontSize: 18, fontWeight: 700, color: '#FFD700', marginTop: 4 },
  accuracyLabel: { fontSize: 9, color: '#666', textTransform: 'uppercase', letterSpacing: '0.1em' },
  ddaInfo: { display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8, fontSize: 11, color: '#888' },
  right: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, minWidth: 200 },
  combo: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 },
  comboLabel: { fontSize: 10, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em' },
  comboValue: { fontSize: 28, fontWeight: 800, fontFamily: 'monospace', lineHeight: 1 },
  grooveIndicator: { display: 'inline-block', width: 8, height: 8, background: '#FFD700', borderRadius: '50%', marginLeft: 6, animation: 'pulse 0.5s ease-in-out infinite' },
  maxCombo: { fontSize: 10, color: '#666' },
  controls: { display: 'flex', gap: 8 },
  controlBtn: { 
    background: 'rgba(255,255,255,0.1)', 
    border: '1px solid rgba(255,255,255,0.2)', 
    borderRadius: 8, 
    padding: '8px 12px', 
    fontSize: 16, 
    cursor: 'pointer',
    transition: 'all 0.2s',
    color: '#fff',
  },
  cooldownWarning: { 
    color: '#EF4444', 
    fontSize: 11, 
    fontWeight: 700, 
    textAlign: 'right',
    animation: 'pulse 0.5s ease-in-out infinite',
    textShadow: '0 0 8px #EF4444',
  },
};