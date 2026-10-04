'use client';

import { useGameEngine } from './GameEngine';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function SolarMomentumGauge() {
  const { state, toggleHeatmap } = useGameEngine();
  
  if (!state.isInitialized || !state.isPlaying) return null;
  
  const ddaSnapshot = state.ddaSnapshot;
  const stats = state.stats;
  const zoneConfig = getZoneConfig(state.currentZone);
  const sessionProgress = state.sessionStartTime > 0 
    ? Math.min(1, (performance.now() - state.sessionStartTime) / zoneConfig.durationMs)
    : 0;
  
  const grooveActive = ddaSnapshot.grooveActive;
  const grooveIntensity = ddaSnapshot.grooveIntensity;
  const coolDownActive = ddaSnapshot.coolDownActive;
  
  return (
    <div style={styles.gaugeContainer} onClick={toggleHeatmap} title="Click for detailed heatmap">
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

function getZoneConfig(zone: 1|2|3|4|5) {
  const configs = {
    1: { durationMs: 120000 },
    2: { durationMs: 180000 },
    3: { durationMs: 240000 },
    4: { durationMs: 180000 },
    5: { durationMs: 300000 },
  };
  return configs[zone];
}

const styles: Record<string, React.CSSProperties> = {
  gaugeContainer: { cursor: 'pointer', transition: 'transform 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 },
  gaugeWrapper: { position: 'relative', width: 160, height: 160 },
  gaugeSvg: { width: '100%', height: '100%', transform: 'rotate(-90deg)' },
  progressCircle: { transition: 'stroke-dashoffset 0.3s ease, stroke 0.5s ease' },
  grooveRing: { filter: 'dropShadow(0 0 8px #FFD700)' },
  gaugeCenter: { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' },
  wpm: { fontSize: 32, fontWeight: 800, color: '#fff', lineHeight: 1, textShadow: '0 0 16px rgba(0,212,255,0.5)' },
  wpmLabel: { fontSize: 10, color: '#999', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 2 },
  accuracy: { fontSize: 16, fontWeight: 700, color: '#FFD700', marginTop: 4 },
  accuracyLabel: { fontSize: 9, color: '#666', textTransform: 'uppercase', letterSpacing: '0.1em' },
  ddaInfo: { display: 'flex', gap: 12, justifyContent: 'center', fontSize: 10, color: '#888' },
};