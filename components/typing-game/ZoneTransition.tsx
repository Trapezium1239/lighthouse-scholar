'use client';

import { useEffect, useState } from 'react';
import { useGameEngine } from './GameEngine';
import { getZoneConfig } from '@/lib/typing-game/zone-config';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

interface ZoneTransitionProps {
  onComplete: () => void;
}

export function ZoneTransition({ onComplete }: ZoneTransitionProps) {
  const { state } = useGameEngine();
  const [phase, setPhase] = useState<'stats' | 'preview' | 'loading'>('stats');
  const [progress, setProgress] = useState(0);
  
  const prevZone = (state.currentZone === 1 ? 1 : state.currentZone - 1) as 1 | 2 | 3 | 4 | 5;
  const prevZoneConfig = getZoneConfig(prevZone);
  const nextZoneConfig = getZoneConfig(state.currentZone);
  const prevZoneProgress = state.studentRecord?.zones.find(z => z.zone === prevZone);
  
  const prefersReducedMotion = typeof window !== 'undefined'
    ? window.matchMedia(GAME_CONSTANTS.REDUCED_MOTION_MEDIA_QUERY).matches
    : false;
  
  useEffect(() => {
    if (prefersReducedMotion) {
      setPhase('loading');
      return;
    }
    
    // Phase 1: Stats (3s)
    const timer1 = setTimeout(() => {
      setPhase('preview');
      setProgress(0);
    }, 3000);
    
    // Phase 2: Preview (wait for user click)
    // Phase 3: Loading (simulated)
    
    return () => clearTimeout(timer1);
  }, [prefersReducedMotion]);
  
  useEffect(() => {
    if (phase !== 'loading') return;
    
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          clearInterval(interval);
          onComplete();
          return 100;
        }
        return p + Math.random() * 15;
      });
    }, 100);
    
    return () => clearInterval(interval);
  }, [phase, onComplete]);
  
  if (!state.isInitialized) return null;
  
  const stars = prevZoneProgress?.stars || 0;
  const starDisplay = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  
  return (
    <div style={styles.overlay}>
      <div style={styles.panel}>
        {phase === 'stats' && (
          <StatsView 
            zoneName={prevZoneConfig.name}
            stars={starDisplay}
            stats={{
              wpm: prevZoneProgress?.bestWpm || 0,
              accuracy: Math.round((prevZoneProgress?.bestAccuracy || 0) * 100),
              fluency: Math.round((prevZoneProgress?.bestFluency || 0) * 100),
              playTime: Math.round((prevZoneProgress?.totalPlayTimeMs || 0) / 60000),
            }}
            unlocks={prevZoneConfig.unlocks.cosmetic}
          />
        )}
        
        {phase === 'preview' && (
          <PreviewView 
            zoneName={nextZoneConfig.name}
            description={nextZoneConfig.description}
            color={nextZoneConfig.color}
            onLaunch={() => setPhase('loading')}
          />
        )}
        
        {phase === 'loading' && (
          <LoadingView progress={progress} zoneName={nextZoneConfig.name} color={nextZoneConfig.color} />
        )}
      </div>
      
      {!prefersReducedMotion && (
        <div style={styles.particles} aria-hidden="true">
          {Array.from({ length: 30 }).map((_, i) => (
            <Particle key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatsView({ zoneName, stars, stats, unlocks }: any) {
  return (
    <div style={styles.statsView}>
      <div style={styles.zoneTitle}>{zoneName} Complete</div>
      <div style={styles.stars}>{stars}</div>
      <div style={styles.statsGrid}>
        <StatCard label="WPM" value={stats.wpm} />
        <StatCard label="Accuracy" value={`${stats.accuracy}%`} />
        <StatCard label="Fluency" value={`${stats.fluency}%`} />
        <StatCard label="Time" value={`${stats.playTime}m`} />
      </div>
      {unlocks.length > 0 && (
        <div style={styles.unlocks}>
          <div style={styles.unlockLabel}>UNLOCKED</div>
          <div style={styles.unlockList}>
            {unlocks.map((u: string, i: number) => (
              <span key={i} style={styles.unlockItem}>{formatUnlock(u)}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewView({ zoneName, description, color, onLaunch }: any) {
  return (
    <div style={styles.previewView}>
      <div style={{ ...styles.zoneBadge, background: color }}>{zoneName}</div>
      <div style={styles.description}>{description}</div>
      <button style={{ ...styles.launchBtn, background: color }} onClick={onLaunch}>
        LAUNCH MISSION
      </button>
    </div>
  );
}

function LoadingView({ progress, zoneName, color }: any) {
  return (
    <div style={styles.loadingView}>
      <div style={styles.loadingTitle}>INITIALIZING {zoneName.toUpperCase()}</div>
      <div style={styles.loadingBar}>
        <div style={{ ...styles.loadingFill, background: color, width: `${Math.min(100, progress)}%` }} />
      </div>
      <div style={styles.loadingPercent}>{Math.floor(progress)}%</div>
    </div>
  );
}

function StatCard({ label, value }: any) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statValue}>{value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );
}

function Particle({}: any) {
  const [x, setX] = useState(Math.random() * 100);
  const [y, setY] = useState(Math.random() * 100);
  const [size, setSize] = useState(Math.random() * 3 + 1);
  const [opacity, setOpacity] = useState(Math.random() * 0.5 + 0.2);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setY(y => y > 0 ? y - (Math.random() * 0.5 + 0.1) : 100);
      setOpacity(o => o > 0.1 ? o - 0.01 : Math.random() * 0.5 + 0.2);
      if (Math.random() < 0.01) setX(Math.random() * 100);
    }, 50);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div style={{
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      width: size,
      height: size,
      background: 'rgba(0,212,255,0.6)',
      borderRadius: '50%',
      pointerEvents: 'none',
      opacity,
    }} />
  );
}

function formatUnlock(u: string): string {
  return u.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.95)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 200,
    fontFamily: 'system-ui, sans-serif',
    overflow: 'hidden',
  },
  particles: { position: 'absolute', inset: 0, pointerEvents: 'none' },
  panel: {
    background: 'rgba(11, 25, 44, 0.98)',
    border: '1px solid rgba(201, 162, 39, 0.3)',
    borderRadius: 24,
    padding: 48,
    maxWidth: 500,
    width: '90%',
    boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
    backdropFilter: 'blur(20px)',
    textAlign: 'center',
  },
  statsView: { display: 'flex', flexDirection: 'column', gap: 24 },
  previewView: { display: 'flex', flexDirection: 'column', gap: 24 },
  loadingView: { display: 'flex', flexDirection: 'column', gap: 24 },
  zoneTitle: { fontSize: 28, fontWeight: 800, color: '#fff', marginBottom: 8 },
  stars: { fontSize: 36, color: '#FFD700', letterSpacing: 8 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 },
  statCard: { background: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 24 },
  statValue: { fontSize: 36, fontWeight: 800, color: '#00D4FF', lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#888', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 8 },
  unlocks: { marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' },
  unlockLabel: { fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: 12 },
  unlockList: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  unlockItem: { 
    background: 'rgba(201, 162, 39, 0.2)', 
    border: '1px solid rgba(201, 162, 39, 0.4)', 
    borderRadius: 20, 
    padding: '6px 14px', 
    fontSize: 12, 
    color: '#FFD700' 
  },
  zoneBadge: { fontSize: 24, fontWeight: 800, color: '#0B192C', padding: '16px 32px', borderRadius: 12, display: 'inline-block' },
  description: { fontSize: 16, color: '#ccc', lineHeight: 1.6, maxWidth: 400 },
  launchBtn: { 
    border: 'none', 
    color: '#0B192C', 
    fontSize: 16, 
    fontWeight: 800, 
    padding: '16px 48px', 
    borderRadius: 12, 
    cursor: 'pointer',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    transition: 'transform 0.2s, box-shadow 0.2s',
    boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
  },
  loadingTitle: { fontSize: 20, fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.2em' },
  loadingBar: { height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, overflow: 'hidden', width: '100%', maxWidth: 300 },
  loadingFill: { height: '100%', transition: 'width 0.3s ease', borderRadius: 3 },
  loadingPercent: { fontSize: 18, fontWeight: 700, color: '#00D4FF', fontFamily: 'monospace' },
};