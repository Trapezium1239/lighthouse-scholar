'use client';

import { useEffect, useRef, useCallback, useMemo, ReactNode } from 'react';
import { Howl, Howler } from 'howler';
import { AUDIO_MANIFEST, GAME_CONSTANTS } from '@/lib/typing-game/constants';
import { useGameEngine } from './GameEngine';
import { DDASnapshot } from '@/lib/typing-game/types';

export function useAudioManager() {
  const { state } = useGameEngine();
  const soundsRef = useRef<Map<string, Howl>>(new Map());
  const stemsRef = useRef<Map<string, Howl>>(new Map());
  const keySamplesRef = useRef<Map<string, Howl>>(new Map());
  const initializedRef = useRef(false);
  const currentStemGains = useRef<Record<string, number>>({});
  
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    
    for (const [name, config] of Object.entries(AUDIO_MANIFEST.sfx)) {
      const variantCount = (config as any).variants || 1;
      const urls = variantCount > 1
        ? Array.from({ length: variantCount }, (_, i) => config.url.replace('.mp3', `-${i + 1}.mp3`))
        : [config.url];
      
      const howl = new Howl({
        src: urls,
        volume: config.volume * state.settings.sfxVolume * state.settings.masterVolume,
        preload: true,
        html5: false,
      });
      soundsRef.current.set(name, howl);
    }
    
    for (const [name, config] of Object.entries(AUDIO_MANIFEST.stems)) {
      const howl = new Howl({
        src: [config.url],
        loop: config.loop,
        volume: config.volume * state.settings.musicVolume * state.settings.masterVolume,
        preload: true,
        html5: false,
      });
      stemsRef.current.set(name, howl);
      currentStemGains.current[name] = config.volume;
    }
    
    const commonNotes = ['C3', 'D3', 'E3', 'G3', 'A3', 'C4'];
    for (const category of ['bass', 'hihat', 'lead', 'sfx'] as const) {
      for (const note of commonNotes) {
        const key = `${category}-${note}`;
        const howl = new Howl({
          src: [AUDIO_MANIFEST.keySamples[category].urls(note)],
          volume: 0.4 * state.settings.sfxVolume * state.settings.masterVolume,
          preload: false,
          html5: false,
        });
        keySamplesRef.current.set(key, howl);
      }
    }
    
    const handleVisibilityChange = () => {
      if (document.hidden) Howler.mute(true);
      else Howler.mute(false);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      soundsRef.current.forEach(howl => howl.unload());
      stemsRef.current.forEach(howl => howl.unload());
      keySamplesRef.current.forEach(howl => howl.unload());
    };
  }, []);
  
  useEffect(() => {
    Howler.volume(state.settings.masterVolume);
    soundsRef.current.forEach((howl, name) => {
      const config = AUDIO_MANIFEST.sfx[name as keyof typeof AUDIO_MANIFEST.sfx];
      howl.volume(config.volume * state.settings.sfxVolume * state.settings.masterVolume);
    });
    stemsRef.current.forEach((howl, name) => {
      const baseGain = currentStemGains.current[name] || 0.5;
      howl.volume(baseGain * state.settings.musicVolume * state.settings.masterVolume);
    });
    keySamplesRef.current.forEach(howl => {
      howl.volume(0.4 * state.settings.sfxVolume * state.settings.masterVolume);
    });
  }, [state.settings.masterVolume, state.settings.musicVolume, state.settings.sfxVolume]);
  
  const playSfx = useCallback((name: keyof typeof AUDIO_MANIFEST.sfx) => {
    const howl = soundsRef.current.get(name);
    if (howl) howl.play();
  }, []);
  
  const playKeySound = useCallback((code: string, category: 'bass' | 'hihat' | 'lead' | 'sfx', note: string) => {
    if (!state.settings.keySoundEnabled) return;
    const key = `${category}-${note}`;
    let howl = keySamplesRef.current.get(key);
    if (!howl) {
      howl = new Howl({
        src: [AUDIO_MANIFEST.keySamples[category].urls(note)],
        volume: 0.4 * state.settings.sfxVolume * state.settings.masterVolume,
        html5: false,
      });
      keySamplesRef.current.set(key, howl);
    }
    howl.play();
  }, [state.settings.keySoundEnabled, state.settings.sfxVolume, state.settings.masterVolume]);
  
  const startZoneMusic = useCallback((stemNames: string[]) => {
    stemsRef.current.forEach((howl, name) => {
      if (!stemNames.includes(name)) {
        howl.fade(howl.volume(), 0, GAME_CONSTANTS.AUDIO_FADE_MS);
        setTimeout(() => howl.stop(), GAME_CONSTANTS.AUDIO_FADE_MS);
      }
    });
    for (const name of stemNames) {
      const howl = stemsRef.current.get(name);
      if (howl) {
        const targetVolume = (currentStemGains.current[name] || 0.5) * state.settings.musicVolume * state.settings.masterVolume;
        if (howl.playing()) {
          howl.fade(howl.volume(), targetVolume, GAME_CONSTANTS.AUDIO_FADE_MS);
        } else {
          howl.volume(0);
          howl.play();
          howl.fade(0, targetVolume, GAME_CONSTANTS.AUDIO_FADE_MS);
        }
      }
    }
  }, [state.settings.musicVolume, state.settings.masterVolume]);
  
  const stopAllMusic = useCallback(() => {
    stemsRef.current.forEach(howl => {
      howl.fade(howl.volume(), 0, GAME_CONSTANTS.AUDIO_FADE_MS);
      setTimeout(() => howl.stop(), GAME_CONSTANTS.AUDIO_FADE_MS);
    });
  }, []);
  
  const updateStemMix = useCallback((ddaSnapshot: DDASnapshot) => {
    const { grooveActive, grooveIntensity, level, coolDownActive } = ddaSnapshot;
    
    const bassGain = 0.3 + (level / 10) * 0.4;
    stemsRef.current.get('bass')?.fade(stemsRef.current.get('bass')?.volume() || 0, bassGain * state.settings.musicVolume * state.settings.masterVolume, 1000);
    
    if (grooveActive) {
      const drumGain = 0.3 + grooveIntensity * 0.5;
      const hihatGain = 0.2 + grooveIntensity * 0.4;
      stemsRef.current.get('drums')?.fade(stemsRef.current.get('drums')?.volume() || 0, drumGain * state.settings.musicVolume * state.settings.masterVolume, 500);
      stemsRef.current.get('hihat')?.fade(stemsRef.current.get('hihat')?.volume() || 0, hihatGain * state.settings.musicVolume * state.settings.masterVolume, 500);
      stemsRef.current.get('lead')?.fade(stemsRef.current.get('lead')?.volume() || 0, (0.2 + grooveIntensity * 0.4) * state.settings.musicVolume * state.settings.masterVolume, 500);
    } else {
      stemsRef.current.get('drums')?.fade(stemsRef.current.get('drums')?.volume() || 0, 0.2 * state.settings.musicVolume * state.settings.masterVolume, 2000);
      stemsRef.current.get('hihat')?.fade(stemsRef.current.get('hihat')?.volume() || 0, 0.15 * state.settings.musicVolume * state.settings.masterVolume, 2000);
      stemsRef.current.get('lead')?.fade(stemsRef.current.get('lead')?.volume() || 0, 0.1 * state.settings.musicVolume * state.settings.masterVolume, 2000);
    }
    
    if (coolDownActive) {
      for (const name of ['bass', 'drums', 'hihat', 'lead']) {
        stemsRef.current.get(name)?.fade(stemsRef.current.get(name)?.volume() || 0, 0.05 * state.settings.musicVolume * state.settings.masterVolume, 1000);
      }
    }
  }, [state.settings.musicVolume, state.settings.masterVolume]);
  
  return useMemo(() => ({
    playSfx,
    playKeySound,
    startZoneMusic,
    stopAllMusic,
    updateStemMix,
    setMasterVolume: (v: number) => Howler.volume(v),
    mute: (m: boolean) => Howler.mute(m),
  }), [playSfx, playKeySound, startZoneMusic, stopAllMusic, updateStemMix]);
}

let audioManagerInstance: ReturnType<typeof useAudioManager> | null = null;

export function AudioManagerProvider({ children }: { children: ReactNode }) {
  const manager = useAudioManager();
  audioManagerInstance = manager;
  return <>{children}</>;
}

export function getAudioManager() {
  return audioManagerInstance;
}