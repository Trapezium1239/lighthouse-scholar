'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { GameEngineProvider } from '@/components/typing-game/GameEngine';
import { TargetQueueProvider } from '@/components/typing-game/TelemetryEngine';
import { AudioManagerProvider } from '@/components/typing-game/AudioManager';
import { CyberHUD } from '@/components/typing-game/CyberHUD';
import { SolarMomentumGauge } from '@/components/typing-game/SolarMomentumGauge';
import { GlitchECompanion } from '@/components/typing-game/GlitchECompanion';
import { ZoneTransition } from '@/components/typing-game/ZoneTransition';

const Zone1MouseAcademy = dynamic(() => import('@/components/typing-game/zones/Zone1MouseAcademy').then(mod => ({ default: mod.Zone1MouseAcademy })), { ssr: false, loading: () => null });
const Zone2AlphaAsteroid = dynamic(() => import('@/components/typing-game/zones/Zone2AlphaAsteroid').then(mod => ({ default: mod.Zone2AlphaAsteroid })), { ssr: false, loading: () => null });
const Zone3ZeroGSpacewalk = dynamic(() => import('@/components/typing-game/zones/Zone3ZeroGSpacewalk').then(mod => ({ default: mod.Zone3ZeroGSpacewalk })), { ssr: false, loading: () => null });
const Zone4NumericTrench = dynamic(() => import('@/components/typing-game/zones/Zone4NumericTrench').then(mod => ({ default: mod.Zone4NumericTrench })), { ssr: false, loading: () => null });
const Zone5BossGrid = dynamic(() => import('@/components/typing-game/zones/Zone5BossGrid').then(mod => ({ default: mod.Zone5BossGrid })), { ssr: false, loading: () => null });

export default function TypingGamePage() {
  const [showTransition, setShowTransition] = useState(false);
  const [transitionComplete, setTransitionComplete] = useState(false);
  
  useEffect(() => {
    // Check for zone transition trigger
    // This would be connected to GameEngine context in practice
  }, []);
  
  return (
    <GameEngineProvider initialStudentId={getCurrentStudentId()}>
      <TargetQueueProvider>
        <AudioManagerProvider>
          <div style={styles.gameContainer}>
            <ZoneRouter />
            
            <CyberHUD />
            <SolarMomentumGauge />
            <GlitchECompanion />
            
            {showTransition && (
              <ZoneTransition onComplete={() => { setShowTransition(false); setTransitionComplete(true); }} />
            )}
          </div>
        </AudioManagerProvider>
      </TargetQueueProvider>
    </GameEngineProvider>
  );
}

function ZoneRouter() {
  // In practice, this would use useGameEngine() to get currentZone
  // For now, render all zones conditionally based on a mock state
  // The actual implementation would read from GameEngine context
  return (
    <>
      <Zone1MouseAcademy />
      <Zone2AlphaAsteroid />
      <Zone3ZeroGSpacewalk />
      <Zone4NumericTrench />
      <Zone5BossGrid />
    </>
  );
}

function getCurrentStudentId(): string | undefined {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('cc_current_student') || undefined;
  }
  return undefined;
}

const styles: Record<string, React.CSSProperties> = {
  gameContainer: {
    position: 'relative',
    width: '100vw',
    height: '100vh',
    overflow: 'hidden',
    background: '#000',
  },
};