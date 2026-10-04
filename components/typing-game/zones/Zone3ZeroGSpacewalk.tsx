'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameEngine, useTargetQueue } from '../GameEngine';
import { useAudioManager } from '../AudioManager';
import { getZoneConfig, getPrimaryKeysForZone } from '@/lib/typing-game/zone-config';
import type { Target, KeyCode } from '@/lib/typing-game/types';
import { v4 as uuidv4 } from 'uuid';
import { KEY_LAYOUT } from '@/lib/typing-game/key-map';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function Zone3ZeroGSpacewalk() {
  const { state, dispatch } = useGameEngine();
  const { registerTarget, unregisterTarget } = useTargetQueue();
  const { playSfx, playKeySound, startZoneMusic, updateStemMix } = useAudioManager();
  const zoneConfig = getZoneConfig(3);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const targetsRef = useRef<Target[]>([]);
  const panelsRef = useRef<Array<{ id: string; x: number; y: number; requiredKeys: KeyCode[]; label: string; progress: number; completed: boolean }>>([]);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const tetherAngleRef = useRef(0);
  const astronautPosRef = useRef({ x: 0.5, y: 0.5 });
  const currentPanelIndex = useRef(0);
  
  const primaryKeys = getPrimaryKeysForZone(3);
  const modifierKeys = zoneConfig.secondaryKeys;
  
  const PANEL_DEFINITIONS: Array<{ id: string; requiredKeys: KeyCode[]; label: string }> = [
    { id: 'panel-airlock', requiredKeys: ['ShiftLeft', 'KeyA'] as KeyCode[], label: 'AIRLOCK' },
    { id: 'panel-life-support', requiredKeys: ['ControlLeft', 'KeyL'] as KeyCode[], label: 'LIFE' },
    { id: 'panel-comms', requiredKeys: ['AltLeft', 'KeyC'] as KeyCode[], label: 'COMMS' },
    { id: 'panel-power', requiredKeys: ['ShiftRight', 'KeyP'] as KeyCode[], label: 'POWER' },
    { id: 'panel-nav', requiredKeys: ['ControlRight', 'KeyN'] as KeyCode[], label: 'NAV' },
    { id: 'panel-shields', requiredKeys: ['MetaLeft', 'KeyS'] as KeyCode[], label: 'SHIELD' },
    { id: 'panel-cooling', requiredKeys: ['AltRight', 'KeyC'] as KeyCode[], label: 'COOL' },
    { id: 'panel-science', requiredKeys: ['Tab', 'KeyS'] as KeyCode[], label: 'SCI' },
    { id: 'panel-backup', requiredKeys: ['Backslash', 'KeyB'] as KeyCode[], label: 'BACKUP' },
    { id: 'panel-emergency', requiredKeys: ['Backquote', 'KeyE'] as KeyCode[], label: 'SOS' },
  ];
  
  useEffect(() => {
    if (state.currentZone === 3 && state.isPlaying) {
      startZoneMusic(zoneConfig.musicStems);
    }
  }, [state.currentZone, state.isPlaying, startZoneMusic, zoneConfig.musicStems]);
  
  useEffect(() => {
    if (state.currentZone === 3 && state.isPlaying) {
      updateStemMix(state.ddaSnapshot);
    }
  }, [state.currentZone, state.isPlaying, state.ddaSnapshot, updateStemMix]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    
    panelsRef.current = PANEL_DEFINITIONS.map((def, i) => ({
      ...def,
      x: 0.15 + (i % 5) * 0.17,
      y: 0.2 + Math.floor(i / 5) * 0.5,
      progress: 0,
      completed: false,
    }));
    
    currentPanelIndex.current = 0;
    spawnPanelTargets();
  }, [state.isPlaying, state.isPaused]);
  
  const spawnPanelTargets = useCallback(() => {
    targetsRef.current = [];
    
    if (currentPanelIndex.current >= panelsRef.current.length) {
      dispatch({ type: 'END_SESSION', payload: { completed: true } });
      return;
    }
    
    const panel = panelsRef.current[currentPanelIndex.current];
    if (panel.completed) {
      currentPanelIndex.current++;
      spawnPanelTargets();
      return;
    }
    
    for (const code of panel.requiredKeys) {
      const keyPos = KEY_LAYOUT.find(k => k.code === code);
      if (!keyPos) continue;
      
      const keyCode = code as KeyCode;
      
      const target: Target = {
        id: uuidv4().slice(0, 12),
        code: keyCode,
        x: panel.x, y: panel.y,
        vx: 0, vy: 0,
        spawnTime: performance.now(),
        mustHitBy: performance.now() + 8000,
        isModifierCombo: true,
        modifierKeys: panel.requiredKeys as KeyCode[],
        progress: 0,
        zone: 3,
        type: 'key',
      };
      targetsRef.current.push(target);
      registerTarget(target.id, keyCode, target.spawnTime);
    }
    
    dispatch({ type: 'SPAWN_TARGETS', payload: targetsRef.current });
  }, [registerTarget, dispatch]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    
    const checkInterval = setInterval(() => {
      const now = performance.now();
      const activeMods = new Set<KeyCode>();
      
      for (const event of state.sessionEvents.slice(-20)) {
        if (event.type === 'keydown' && event.code && modifierKeys.includes(event.code)) {
          activeMods.add(event.code);
        }
        if (event.type === 'keyup' && event.code && modifierKeys.includes(event.code)) {
          activeMods.delete(event.code);
        }
      }
      
      const currentPanel = panelsRef.current[currentPanelIndex.current];
      if (currentPanel && !currentPanel.completed) {
        const required = new Set(currentPanel.requiredKeys);
        let heldCount = 0;
        for (const mod of Array.from(activeMods)) {
          if (required.has(mod)) heldCount++;
        }
        
        const primaryKeyCode = currentPanel.requiredKeys.find(k => !modifierKeys.includes(k))!;
        const primaryPressed = state.sessionEvents.some(e => 
          e.type === 'keydown' && e.code === primaryKeyCode && e.timestamp > now - 200
        );
        
        if (heldCount === required.size - 1 && primaryPressed) {
          currentPanel.completed = true;
          currentPanel.progress = 1;
          
          playSfx('target-destroy');
          playKeySound(primaryKeyCode!, 'lead', KEY_LAYOUT.find(k => k.code === primaryKeyCode)?.musicalNote || 'C4');
          
          for (let i = 0; i < 15; i++) {
            particlesRef.current.push({
              x: currentPanel.x, y: currentPanel.y,
              vx: (Math.random() - 0.5) * 0.02,
              vy: (Math.random() - 0.5) * 0.02,
              life: 1.0,
              color: `hsl(${Math.random() * 60 + 30}, 100%, 60%)`,
            });
          }
          
          screenShakeRef.current = 8;
          
          unregisterTarget(targetsRef.current[0]?.id || '');
          dispatch({ type: 'REMOVE_TARGET', payload: targetsRef.current[0]?.id || '' });
          targetsRef.current = [];
          
          setTimeout(() => {
            currentPanelIndex.current++;
            spawnPanelTargets();
          }, 500);
        }
      }
    }, 50);
    
    return () => clearInterval(checkInterval);
  }, [state.isPlaying, state.isPaused, state.sessionEvents, modifierKeys, dispatch, unregisterTarget, playSfx, playKeySound]);
  
  const screenShakeRef = useRef(0);
  
  useEffect(() => {
    const updateInterval = setInterval(() => {
      particlesRef.current = particlesRef.current
        .map(p => ({
          ...p,
          x: p.x + p.vx * GAME_CONSTANTS.PHYSICS_STEP_MS,
          y: p.y + p.vy * GAME_CONSTANTS.PHYSICS_STEP_MS,
          life: p.life - GAME_CONSTANTS.PHYSICS_STEP_MS / 1000,
        }))
        .filter(p => p.life > 0);
      
      screenShakeRef.current = Math.max(0, screenShakeRef.current - 1);
      
      tetherAngleRef.current += 0.0002;
      astronautPosRef.current = {
        x: 0.5 + Math.sin(tetherAngleRef.current) * 0.02,
        y: 0.5 + Math.cos(tetherAngleRef.current * 0.7) * 0.03,
      };
    }, GAME_CONSTANTS.PHYSICS_STEP_MS);
    
    return () => clearInterval(updateInterval);
  }, []);
  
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
      
      drawSpaceBackground(ctx, canvas.width, canvas.height, time);
      
      drawTether(ctx, canvas.width, canvas.height, astronautPosRef.current);
      
      drawAstronaut(ctx, canvas.width, canvas.height, astronautPosRef.current, time);
      
      for (const panel of panelsRef.current) {
        drawPanel(ctx, canvas.width, canvas.height, panel, time);
      }
      
      for (const target of targetsRef.current) {
        const keyPos = KEY_LAYOUT.find(k => k.code === target.code);
        if (!keyPos) continue;
        
        const px = target.x * canvas.width;
        const py = target.y * canvas.height;
        
        ctx.fillStyle = 'rgba(255, 107, 53, 0.3)';
        ctx.beginPath();
        ctx.arc(px, py, 40, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#FF6B35';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 35, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(keyPos.display, px, py);
        
        if (target.modifierKeys) {
          ctx.font = '12px system-ui';
          ctx.fillStyle = '#FFD700';
          const modText = target.modifierKeys.map(k => {
            const kp = KEY_LAYOUT.find(k2 => k2.code === k);
            return kp?.display || k;
          }).join(' + ');
          ctx.fillText(modText, px, py + 30);
        }
      }
      
      for (const p of particlesRef.current) {
        const px = p.x * canvas.width;
        const py = p.y * canvas.height;
        const alpha = p.life;
        ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla');
        ctx.beginPath();
        ctx.arc(px, py, 4 * p.life, 0, Math.PI * 2);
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
  
  if (state.currentZone !== 3 || !state.isPlaying) return null;
  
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

function drawSpaceBackground(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  const gradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, Math.max(width, height));
  gradient.addColorStop(0, '#0a0508');
  gradient.addColorStop(0.5, '#1a0a05');
  gradient.addColorStop(1, '#0a0204');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 150; i++) {
    const x = (Math.sin(i * 123.456 + time * 0.00005) * 0.5 + 0.5) * width;
    const y = (Math.cos(i * 789.012 + time * 0.00003) * 0.5 + 0.5) * height;
    const size = (Math.sin(i * 456.789) * 0.5 + 0.5) * 1.5 + 0.5;
    const alpha = (Math.sin(time * 0.001 + i) * 0.5 + 0.5) * 0.6;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  
  const earthX = width * 0.85;
  const earthY = height * 0.2;
  const earthR = Math.min(width, height) * 0.15;
  const earthGradient = ctx.createRadialGradient(earthX - earthR*0.3, earthY - earthR*0.3, 0, earthX, earthY, earthR);
  earthGradient.addColorStop(0, '#4da6ff');
  earthGradient.addColorStop(0.5, '#1a5fb4');
  earthGradient.addColorStop(1, '#0a2a4a');
  ctx.fillStyle = earthGradient;
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
  ctx.fill();
}

function drawTether(ctx: CanvasRenderingContext2D, width: number, height: number, astronautPos: { x: number; y: number }) {
  const shipX = width * 0.5;
  const shipY = height * 0.05;
  const astroX = astronautPos.x * width;
  const astroY = astronautPos.y * height;
  
  ctx.strokeStyle = 'rgba(0, 212, 255, 0.3)';
  ctx.lineWidth = 2;
  ctx.setLineDash([20, 10]);
  ctx.beginPath();
  ctx.moveTo(shipX, shipY);
  ctx.quadraticCurveTo(
    (shipX + astroX) / 2 + Math.sin(Date.now() * 0.001) * 30,
    (shipY + astroY) / 2,
    astroX, astroY
  );
  ctx.stroke();
  ctx.setLineDash([]);
  
  ctx.fillStyle = 'rgba(0, 212, 255, 0.2)';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawAstronaut(ctx: CanvasRenderingContext2D, width: number, height: number, pos: { x: number; y: number }, time: number) {
  const x = pos.x * width;
  const y = pos.y * height;
  const floatY = Math.sin(time * 0.002) * 5;
  
  ctx.fillStyle = 'rgba(200, 200, 220, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y + floatY, 18, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = 'rgba(100, 150, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(x, y + floatY - 8, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPanel(ctx: CanvasRenderingContext2D, width: number, height: number, panel: any, time: number) {
  const px = panel.x * width;
  const py = panel.y * height;
  const completed = panel.completed;
  const pulse = Math.sin(time * 0.005 + panel.x * 100) * 0.1 + 0.9;
  
  ctx.fillStyle = completed ? 'rgba(5, 150, 105, 0.4)' : `rgba(255, 107, 53, ${0.3 * pulse})`;
  ctx.strokeStyle = completed ? '#059669' : '#FF6B35';
  ctx.lineWidth = completed ? 3 : 2;
  
  const radius = 35;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  
  if (!completed) {
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, py, radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * panel.progress);
    ctx.stroke();
  }
  
  ctx.fillStyle = completed ? '#059669' : '#fff';
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(panel.label, px, py);
  
  ctx.font = '9px system-ui';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  const keysText = panel.requiredKeys.map((k: string) => {
    const kp = KEY_LAYOUT.find(k2 => k2.code === k);
    return kp?.display || k;
  }).join(' + ');
  ctx.fillText(keysText, px, py + 18);
}

function drawGrooveParticles(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, intensity: number) {
  const count = Math.floor(25 * intensity);
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(time * 0.001 + i * 0.4) * 0.5 + 0.5) * width;
    const y = (Math.cos(time * 0.001 + i * 0.6) * 0.5 + 0.5) * height;
    const size = (2 + Math.random() * 4) * intensity;
    const hue = 30 + Math.random() * 60;
    ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${0.5 * intensity})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}