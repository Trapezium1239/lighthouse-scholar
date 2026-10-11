'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { GameEngineProvider } from '@/components/typing-game/GameEngine';
import { TargetQueueProvider } from '@/components/typing-game/TelemetryEngine';
import { AudioManagerProvider } from '@/components/typing-game/AudioManager';
import { CyberHUD } from '@/components/typing-game/CyberHUD';
import { SolarMomentumGauge } from '@/components/typing-game/SolarMomentumGauge';
import { GlitchECompanion } from '@/components/typing-game/GlitchECompanion';
import { StartHub } from '@/components/typing-game/StartHub';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

const Zone1MouseAcademy = dynamic(() => import('@/components/typing-game/zones/Zone1MouseAcademy').then(mod => ({ default: mod.Zone1MouseAcademy })), { ssr: false, loading: () => null });
const Zone2AlphaAsteroid = dynamic(() => import('@/components/typing-game/zones/Zone2AlphaAsteroid').then(mod => ({ default: mod.Zone2AlphaAsteroid })), { ssr: false, loading: () => null });
const Zone3ZeroGSpacewalk = dynamic(() => import('@/components/typing-game/zones/Zone3ZeroGSpacewalk').then(mod => ({ default: mod.Zone3ZeroGSpacewalk })), { ssr: false, loading: () => null });
const Zone4NumericTrench = dynamic(() => import('@/components/typing-game/zones/Zone4NumericTrench').then(mod => ({ default: mod.Zone4NumericTrench })), { ssr: false, loading: () => null });
const Zone5BossGrid = dynamic(() => import('@/components/typing-game/zones/Zone5BossGrid').then(mod => ({ default: mod.Zone5BossGrid })), { ssr: false, loading: () => null });

export default function TypingGamePage() {
  const [studentId] = useState<string | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    const existing = localStorage.getItem(GAME_CONSTANTS.STORAGE_KEYS.CURRENT_STUDENT);
    if (existing) return existing;
    const guestId = `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      localStorage.setItem(GAME_CONSTANTS.STORAGE_KEYS.CURRENT_STUDENT, guestId);
    } catch (err) {
      console.warn('Could not persist guest student id:', err);
    }
    return guestId;
  });

  return (
    <GameEngineProvider initialStudentId={studentId}>
      <TargetQueueProvider>
        <AudioManagerProvider>
          <div style={styles.gameContainer}>
            {/* Each zone is mounted and self-gates its own canvas/audio/loop
                on the active game state (state.currentZone + state.isPlaying). */}
            <Zone1MouseAcademy />
            <Zone2AlphaAsteroid />
            <Zone3ZeroGSpacewalk />
            <Zone4NumericTrench />
            <Zone5BossGrid />

            <StartHub />

            <CyberHUD />
            <SolarMomentumGauge />
            <GlitchECompanion />
          </div>
        </AudioManagerProvider>
      </TargetQueueProvider>
    </GameEngineProvider>
  );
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