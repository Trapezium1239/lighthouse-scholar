'use client';

import { useEffect, useState, useCallback } from 'react';
import { useGameEngine } from './GameEngine';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';
import type { FingerEfficiency } from '@/lib/typing-game/types';

const MESSAGES = {
  idle: [
    "Systems nominal. Ready for launch.",
    "Awaiting input... neural link stable.",
    "Courier systems online. Cargo secured.",
  ],
  groove: [
    "Flow state detected! Rhythm locked.",
    "Groove engaged. Efficiency: MAXIMUM.",
    "Neural sync at 100%. Beautiful.",
    "You're in the zone, courier.",
  ],
  concerned: [
    "Error rate climbing. Check your form.",
    "Left pinky fatigue detected. Adjust.",
    "Fringe keys neglected. Don't forget \\ and ~",
    "Accuracy dip. Breathe. Reset.",
  ],
  cooldown: [
    "Systems overheated. Cool-down initiated.",
    "Thermal throttle active. Wait for reset.",
    "Take a breath. Hydration recommended.",
  ],
  levelUp: [
    "Difficulty increased. Adapt and overcome.",
    "New sector unlocked. Challenge accepted.",
  ],
  zoneComplete: [
    "Zone secured. Transmission received.",
    "Outstanding performance. Next sector awaits.",
    "Cargo delivered. Courier ranking updated.",
  ],
  lowAccuracy: [
    "Precision slipping. Focus on home row.",
    "Slow down. Accuracy over speed.",
  ],
  avoidance: [
    "Boundary keys untouched. Practice \\ [ ] ~ `",
    "Modifiers gathering dust. Shift, Ctrl, Alt needed.",
  ],
};

function getMessageCategory(state: any): keyof typeof MESSAGES {
  if (state.ddaSnapshot.coolDownActive) return 'cooldown';
  if (state.ddaSnapshot.grooveActive) return 'groove';
  if (state.stats.accuracy < 0.7) return 'lowAccuracy';
  
  const fingerEff = state.studentRecord?.globalFingerEfficiency || [];
  const hasAvoidance = fingerEff.some((f: FingerEfficiency) => f.weaknessFlags.includes('avoidance'));
  if (hasAvoidance) return 'avoidance';
  
  return 'idle';
}

export function GlitchECompanion() {
  const { state } = useGameEngine();
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(true);
  const [glitchIntensity, setGlitchIntensity] = useState(0);
  
  const prefersReducedMotion = typeof window !== 'undefined' 
    ? window.matchMedia(GAME_CONSTANTS.REDUCED_MOTION_MEDIA_QUERY).matches 
    : false;
  
  useEffect(() => {
    if (!state.isInitialized || !state.isPlaying || prefersReducedMotion) return;
    
    const category = getMessageCategory(state);
    const messages = MESSAGES[category] || MESSAGES.idle;
    const newMessage = messages[Math.floor(Math.random() * messages.length)];
    
    setMessage(newMessage);
    setVisible(true);
    setGlitchIntensity(category === 'groove' ? 1 : category === 'concerned' || category === 'cooldown' ? 0.5 : 0);
    
    const timer = setTimeout(() => {
      setVisible(false);
    }, 4000);
    
    return () => clearTimeout(timer);
  }, [state.ddaSnapshot.grooveActive, state.ddaSnapshot.coolDownActive, state.stats.accuracy, state.studentRecord?.globalFingerEfficiency, prefersReducedMotion, state.isInitialized, state.isPlaying]);
  
  if (!state.isInitialized || !state.isPlaying) return null;
  if (!visible || !message) return null;
  
  return (
    <div style={{ ...styles.container, ...(prefersReducedMotion ? {} : { animation: 'slideIn 0.3s ease-out' }) }}>
      <div style={styles.avatar}>
        <svg viewBox="0 0 64 64" style={styles.avatarSvg}>
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation={3} result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          <circle cx="32" cy="32" r="28" fill="rgba(0,212,255,0.1)" stroke="#00D4FF" strokeWidth="2" />
          <circle cx="32" cy="24" r="4" fill="#00D4FF" />
          <circle cx="44" cy="24" r="4" fill="#00D4FF" />
          <path d="M20 40 Q32 48 44 40" stroke="#00D4FF" strokeWidth="2" fill="none" strokeLinecap="round" />
          {state.ddaSnapshot.grooveActive && (
            <circle cx="32" cy="32" r="30" fill="none" stroke="#FFD700" strokeWidth="1.5" strokeDasharray="4 4" style={{ animation: 'rotate 2s linear infinite' }} />
          )}
          {state.ddaSnapshot.coolDownActive && (
            <path d="M32 20 L32 44 M20 32 L44 32" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </div>
      <div style={styles.bubble}>
        <span style={styles.message}>{message}</span>
        {!prefersReducedMotion && glitchIntensity > 0 && (
          <span style={{ ...styles.glitch, opacity: glitchIntensity }}>▓░▒▓░▒</span>
        )}
      </div>
      <button style={styles.dismissBtn} onClick={() => setVisible(false)} aria-label="Dismiss">×</button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    bottom: 100,
    right: 24,
    display: 'flex',
    alignItems: 'flex-end',
    gap: 12,
    zIndex: 99,
    pointerEvents: 'none',
    fontFamily: 'system-ui, sans-serif',
  },
  avatar: {
    width: 64,
    height: 64,
    flexShrink: 0,
    pointerEvents: 'auto',
    filter: 'drop-shadow(0 4px 16px rgba(0,212,255,0.3))',
  },
  avatarSvg: { width: '100%', height: '100%' },
  bubble: {
    background: 'rgba(11, 25, 44, 0.95)',
    border: '1px solid rgba(201, 162, 39, 0.4)',
    borderRadius: 16,
    padding: '12px 16px',
    maxWidth: 280,
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    backdropFilter: 'blur(10px)',
    position: 'relative',
  },
  message: { color: '#fff', fontSize: 13, lineHeight: 1.5, fontWeight: 500 },
  glitch: { position: 'absolute', bottom: -8, right: 8, color: '#FFD700', fontSize: 10, fontFamily: 'monospace', pointerEvents: 'none' },
  dismissBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: 'rgba(239,68,68,0.8)',
    border: 'none',
    color: '#fff',
    fontSize: 14,
    cursor: 'pointer',
    pointerEvents: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};