'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameEngine, useTargetQueue } from '../GameEngine';
import { useAudioManager } from '../AudioManager';
import { getZoneConfig, getPrimaryKeysForZone } from '@/lib/typing-game/zone-config';
import type { Target } from '@/lib/typing-game/types';
import { v4 as uuidv4 } from 'uuid';
import { KEY_LAYOUT } from '@/lib/typing-game/key-map';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function Zone2AlphaAsteroid() {
  const { state, dispatch } = useGameEngine();
  const { registerTarget, unregisterTarget } = useTargetQueue();
  const { playSfx, playKeySound, startZoneMusic, updateStemMix } = useAudioManager();
  const zoneConfig = getZoneConfig(2);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const targetsRef = useRef<Target[]>([]);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const screenShakeRef = useRef(0);
  const comboRef = useRef(0);
  
  const primaryKeys = getPrimaryKeysForZone(2);
  
  useEffect(() => {
    if (state.currentZone === 2 && state.isPlaying) {
      startZoneMusic(zoneConfig.musicStems);
    }
  }, [state.currentZone, state.isPlaying, startZoneMusic, zoneConfig.musicStems]);
  
  useEffect(() => {
    if (state.currentZone === 2 && state.isPlaying) {
      updateStemMix(state.ddaSnapshot);
    }
  }, [state.currentZone, state.isPlaying, state.ddaSnapshot, updateStemMix]);
  
  const spawnAsteroid = useCallback(() => {
    if (state.currentZone !== 2 || !state.isPlaying || state.isPaused) return;
    if (targetsRef.current.length >= zoneConfig.maxTargets) return;
    
    const code = primaryKeys[Math.floor(Math.random() * primaryKeys.length)];
    const keyPos = KEY_LAYOUT.find(k => k.code === code);
    if (!keyPos) return;
    
    const x = 0.1 + Math.random() * 0.8;
    const target: Target = {
      id: uuidv4().slice(0, 12),
      code,
      x,
      y: -0.1,
      vx: (Math.random() - 0.5) * 0.001 * state.ddaSnapshot.speedMultiplier,
      vy: (0.003 + Math.random() * 0.002) * state.ddaSnapshot.speedMultiplier,
      spawnTime: performance.now(),
      mustHitBy: performance.now() + (3000 / state.ddaSnapshot.speedMultiplier),
      isModifierCombo: false,
      progress: 0,
      zone: 2,
      type: 'key',
    };
    
    targetsRef.current.push(target);
    registerTarget(target.id, code, target.spawnTime);
    dispatch({ type: 'SPAWN_TARGETS', payload: [target] });
    playSfx('target-spawn');
  }, [primaryKeys, zoneConfig.maxTargets, state.isPlaying, state.isPaused, state.ddaSnapshot.speedMultiplier, registerTarget, dispatch, playSfx]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    
    const spawnInterval = setInterval(() => {
      const targetCount = targetsRef.current.length;
      const desiredCount = Math.min(
        zoneConfig.initialTargets + Math.floor(state.ddaSnapshot.level * 0.5),
        zoneConfig.maxTargets
      );
      
      if (targetCount < desiredCount) {
        spawnAsteroid();
      }
    }, 1000 / Math.max(1, state.ddaSnapshot.spawnRateMultiplier));
    
    return () => clearInterval(spawnInterval);
  }, [state.isPlaying, state.isPaused, state.ddaSnapshot, zoneConfig.initialTargets, zoneConfig.maxTargets, spawnAsteroid]);
  
  useEffect(() => {
    const checkInterval = setInterval(() => {
      const now = performance.now();
      const recentEvents = state.sessionEvents.slice(-10);
      
      for (const event of recentEvents) {
        if (event.type !== 'keydown' || !event.code) continue;
        if (event.timestamp < now - 100) continue;
        
        const targetIndex = targetsRef.current.findIndex(t => 
          t.code === event.code && t.type === 'key'
        );
        
        if (targetIndex !== -1) {
          const target = targetsRef.current[targetIndex];
          
          if (event.correct) {
            playSfx('target-destroy');
            const keyPos = KEY_LAYOUT.find(k => k.code === event.code);
            playKeySound(event.code, 'bass', keyPos?.musicalNote || 'C3');
            
            for (let i = 0; i < 8; i++) {
              const angle = Math.random() * Math.PI * 2;
              const speed = 2 + Math.random() * 3;
              particlesRef.current.push({
                x: target.x, y: target.y,
                vx: Math.cos(angle) * speed / 100,
                vy: Math.sin(angle) * speed / 100,
                life: 1.0,
                color: `hsl(${Math.random() * 60 + 30}, 100%, 60%)`,
              });
            }
            
            screenShakeRef.current = 5;
            comboRef.current++;
            if (comboRef.current > state.stats.maxCombo) {
              dispatch({ type: 'UPDATE_STATS', payload: { maxCombo: comboRef.current } });
            }
            if (comboRef.current % 10 === 0) playSfx('combo-up');
            
            unregisterTarget(target.id);
            dispatch({ type: 'REMOVE_TARGET', payload: target.id });
            targetsRef.current.splice(targetIndex, 1);
            
            if (comboRef.current >= 15 && !state.ddaSnapshot.grooveActive) {
              playSfx('groove-enter');
            }
          } else {
            playSfx('target-miss');
            comboRef.current = 0;
            playSfx('combo-break');
            screenShakeRef.current = 10;
          }
        }
      }
    }, 50);
    
    return () => clearInterval(checkInterval);
  }, [state.sessionEvents, state.stats.maxCombo, state.ddaSnapshot.grooveActive, dispatch, unregisterTarget, playSfx, playKeySound]);
  
  useEffect(() => {
    const updateInterval = setInterval(() => {
      const now = performance.now();
      
      for (const target of targetsRef.current) {
        target.x += target.vx * GAME_CONSTANTS.PHYSICS_STEP_MS;
        target.y += target.vy * GAME_CONSTANTS.PHYSICS_STEP_MS;
        
        if (target.y > 1.1) {
          playSfx('target-miss');
          comboRef.current = 0;
          playSfx('combo-break');
          screenShakeRef.current = 8;
          
          unregisterTarget(target.id);
          dispatch({ type: 'REMOVE_TARGET', payload: target.id });
          targetsRef.current = targetsRef.current.filter(t => t.id !== target.id);
        }
        
        target.progress = Math.min(1, target.y / 1.1);
      }
      
      particlesRef.current = particlesRef.current
        .map(p => ({
          ...p,
          x: p.x + p.vx * GAME_CONSTANTS.PHYSICS_STEP_MS,
          y: p.y + p.vy * GAME_CONSTANTS.PHYSICS_STEP_MS,
          life: p.life - GAME_CONSTANTS.PHYSICS_STEP_MS / 1000,
        }))
        .filter(p => p.life > 0);
      
      screenShakeRef.current = Math.max(0, screenShakeRef.current - 1);
    }, GAME_CONSTANTS.PHYSICS_STEP_MS);
    
    return () => clearInterval(updateInterval);
  }, [dispatch, unregisterTarget, playSfx]);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    
    const render = (time: number) => {
      ctx.save();
      
      if (screenShakeRef.current > 0) {
        const shakeX = (Math.random() - 0.5) * screenShakeRef.current * 2;
        const shakeY = (Math.random() - 0.5) * screenShakeRef.current * 2;
        ctx.translate(shakeX, shakeY);
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      drawStarfield(ctx, canvas.width, canvas.height, time);
      
      for (const target of targetsRef.current) {
        const keyPos = KEY_LAYOUT.find(k => k.code === target.code);
        if (!keyPos) continue;
        
        const px = target.x * canvas.width;
        const py = target.y * canvas.height;
        const size = 50 + Math.sin(time * 0.005 + target.spawnTime) * 5;
        const now = performance.now();
        
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, size);
        gradient.addColorStop(0, '#4a4a4a');
        gradient.addColorStop(0.5, '#2a2a2a');
        gradient.addColorStop(1, '#1a1a1a');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        const vertices = 8;
        for (let i = 0; i < vertices; i++) {
          const angle = (i / vertices) * Math.PI * 2 + target.spawnTime * 0.001;
          const radius = size * (0.8 + Math.sin(angle * 3 + target.spawnTime) * 0.2);
          const vx = px + Math.cos(angle) * radius;
          const vy = py + Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 24px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(keyPos.display, px, py);
        
        if (target.mustHitBy) {
          const timeLeft = (target.mustHitBy - now) / 1000;
          const progress = 1 - timeLeft / 3;
          if (progress > 0) {
            ctx.strokeStyle = timeLeft < 1 ? '#EF4444' : '#F59E0B';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(px, py, size + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
            ctx.stroke();
          }
        }
      }
      
      for (const p of particlesRef.current) {
        const px = p.x * canvas.width;
        const py = p.y * canvas.height;
        const alpha = p.life;
        ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla');
        ctx.beginPath();
        ctx.arc(px, py, 3 * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      
      if (state.ddaSnapshot.grooveActive) {
        drawGrooveParticles(ctx, canvas.width, canvas.height, time, state.ddaSnapshot.grooveIntensity);
      }
      
      ctx.restore();
      
      animationFrameRef.current = requestAnimationFrame(render);
    };
    
    animationFrameRef.current = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameRef.current!);
    };
  }, [state.isPlaying, state.currentZone, state.ddaSnapshot.grooveActive, state.ddaSnapshot.grooveIntensity]);
  
  if (state.currentZone !== 2 || !state.isPlaying) return null;
  
  return (
    <canvas 
      ref={canvasRef} 
      style={{ 
        width: '100%', 
        height: '100%', 
        display: 'block',
        background: zoneConfig.bgColor,
      }} 
    />
  );
}

function drawStarfield(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 100; i++) {
    const x = (Math.sin(i * 123.456 + time * 0.0001) * 0.5 + 0.5) * width;
    const y = (Math.cos(i * 789.012 + time * 0.00005) * 0.5 + 0.5) * height;
    const size = (Math.sin(i * 456.789) * 0.5 + 0.5) * 2 + 0.5;
    const alpha = (Math.sin(time * 0.002 + i) * 0.5 + 0.5) * 0.8;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGrooveParticles(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, intensity: number) {
  const count = Math.floor(20 * intensity);
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(time * 0.001 + i * 0.5) * 0.5 + 0.5) * width;
    const y = (Math.cos(time * 0.001 + i * 0.7) * 0.5 + 0.5) * height;
    const size = (2 + Math.random() * 4) * intensity;
    const hue = 30 + Math.random() * 60;
    ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${0.5 * intensity})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}