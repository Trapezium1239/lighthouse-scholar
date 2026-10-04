'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useGameEngine, useTargetQueue } from '../GameEngine';
import { useAudioManager } from '../AudioManager';
import { getZoneConfig } from '@/lib/typing-game/zone-config';
import type { Target, KeyCode } from '@/lib/typing-game/types';
import { v4 as uuidv4 } from 'uuid';
import { KEY_LAYOUT } from '@/lib/typing-game/key-map';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

const BOSS_PHASES = [
  { name: 'Component Mount', duration: 180000, tasks: 8 },
  { name: 'Cable Routing', duration: 60000, tasks: 4 },
  { name: 'BIOS Config', duration: 30000, tasks: 1 },
  { name: 'Boot Sequence', duration: 60000, tasks: -1 }, // survival
];

const COMPONENTS: Array<{ id: string; label: string; keys: string; dragFrom: { x: number; y: number }; dragTo: { x: number; y: number } }> = [
  { id: 'cpu', label: 'CPU', keys: 'KeyC,KeyP,KeyU', dragFrom: { x: 0.1, y: 0.5 }, dragTo: { x: 0.5, y: 0.3 } },
  { id: 'gpu', label: 'GPU', keys: 'KeyG,KeyP,KeyU', dragFrom: { x: 0.1, y: 0.6 }, dragTo: { x: 0.5, y: 0.45 } },
  { id: 'ram', label: 'RAM', keys: 'KeyR,KeyA,KeyM', dragFrom: { x: 0.9, y: 0.5 }, dragTo: { x: 0.5, y: 0.6 } },
  { id: 'ssd', label: 'SSD', keys: 'KeyS,KeyS,KeyD', dragFrom: { x: 0.9, y: 0.4 }, dragTo: { x: 0.3, y: 0.7 } },
  { id: 'psu', label: 'PSU', keys: 'KeyP,KeyS,KeyU', dragFrom: { x: 0.1, y: 0.3 }, dragTo: { x: 0.7, y: 0.7 } },
  { id: 'cooler', label: 'COOLER', keys: 'KeyC,KeyO,KeyO,KeyL', dragFrom: { x: 0.9, y: 0.3 }, dragTo: { x: 0.5, y: 0.2 } },
  { id: 'mobo', label: 'MOBO', keys: 'KeyM,KeyO,KeyB,KeyO', dragFrom: { x: 0.5, y: 0.1 }, dragTo: { x: 0.5, y: 0.5 } },
  { id: 'case', label: 'CASE', keys: 'KeyC,KeyA,KeyS,KeyE', dragFrom: { x: 0.5, y: 0.9 }, dragTo: { x: 0.5, y: 0.5 } },
];

const BIOS_STRINGS = [
  'BOOT_ORDER=SSD,HDD,USB,NETWORK',
  'XMP_PROFILE=ENABLED',
  'SECURE_BOOT=DISABLED',
  'VT_D=ENABLED',
  'FAN_CURVE=PERFORMANCE',
];

export function Zone5BossGrid() {
  const { state, dispatch } = useGameEngine();
  const { registerTarget, unregisterTarget } = useTargetQueue();
  const { playSfx, playKeySound, startZoneMusic, updateStemMix } = useAudioManager();
  const zoneConfig = getZoneConfig(5);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const targetsRef = useRef<Target[]>([]);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const screenShakeRef = useRef(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseStartTime, setPhaseStartTime] = useState(performance.now());
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [currentComponentIndex, setCurrentComponentIndex] = useState(0);
  const [currentBiosIndex, setCurrentBiosIndex] = useState(0);
  const [biosProgress, setBiosProgress] = useState(0);
  const [bootSequenceActive, setBootSequenceActive] = useState(false);
  const [bootSurvivalTime, setBootSurvivalTime] = useState(0);
  const dragStateRef = useRef<{ active: boolean; componentId: string | null; startPos: { x: number; y: number } }>({
    active: false, componentId: null, startPos: { x: 0, y: 0 },
  });
  
  useEffect(() => {
    if (state.currentZone === 5 && state.isPlaying) {
      startZoneMusic(zoneConfig.musicStems);
      setPhaseStartTime(performance.now());
    }
  }, [state.currentZone, state.isPlaying, startZoneMusic, zoneConfig.musicStems]);
  
  useEffect(() => {
    if (state.currentZone === 5 && state.isPlaying) {
      updateStemMix(state.ddaSnapshot);
    }
  }, [state.currentZone, state.isPlaying, state.ddaSnapshot, updateStemMix]);
  
  const currentPhase = BOSS_PHASES[phaseIndex];
  const phaseElapsed = performance.now() - phaseStartTime;
  const phaseProgressNormalized = Math.min(1, phaseElapsed / currentPhase.duration);
  
  useEffect(() => {
    if (phaseProgressNormalized >= 1 && phaseIndex < BOSS_PHASES.length - 1) {
      setPhaseIndex(p => p + 1);
      setPhaseStartTime(performance.now());
      setPhaseProgress(0);
      playSfx('level-up');
    }
  }, [phaseProgressNormalized, phaseIndex, playSfx]);
  
  useEffect(() => {
    if (phaseIndex === 3 && !bootSequenceActive) {
      setBootSequenceActive(true);
      setBootSurvivalTime(0);
    }
  }, [phaseIndex]);
  
  const spawnComponentTargets = useCallback((comp: typeof COMPONENTS[0]) => {
    targetsRef.current = [];
    
    const string = comp.keys;
    const chars = string.split(',');
    
    for (const code of chars) {
      const keyPos = KEY_LAYOUT.find(k => k.code === code);
      if (!keyPos) continue;
      
      const keyCode = code as KeyCode;
      
      const target: Target = {
        id: uuidv4().slice(0, 12),
        code: keyCode,
        x: comp.dragTo.x, y: comp.dragTo.y,
        vx: 0, vy: 0,
        spawnTime: performance.now(),
        mustHitBy: performance.now() + 10000,
        isModifierCombo: false,
        progress: 0,
        zone: 5,
        type: 'key',
      };
      targetsRef.current.push(target);
      registerTarget(target.id, keyCode, target.spawnTime);
    }
    
    const dragTarget: Target = {
      id: uuidv4().slice(0, 12),
      code: 'MouseDragSource' as any,
      x: comp.dragFrom.x, y: comp.dragFrom.y,
      vx: 0, vy: 0,
      spawnTime: performance.now(),
      mustHitBy: performance.now() + 15000,
      isModifierCombo: false,
      progress: 0,
      zone: 5,
      type: 'mouse_drag',
      dragTarget: comp.dragTo,
    };
    targetsRef.current.push(dragTarget);
    registerTarget(dragTarget.id, 'MouseDragSource' as any, dragTarget.spawnTime);
    
    dispatch({ type: 'SPAWN_TARGETS', payload: targetsRef.current });
  }, [registerTarget, dispatch]);
  
  useEffect(() => {
    if (phaseIndex === 0 && targetsRef.current.length === 0) {
      const comp = COMPONENTS[currentComponentIndex];
      if (comp) spawnComponentTargets(comp);
    }
  }, [phaseIndex, currentComponentIndex, spawnComponentTargets]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    
    const checkInterval = setInterval(() => {
      const now = performance.now();
      
      if (phaseIndex === 0) {
        const comp = COMPONENTS[currentComponentIndex];
        if (!comp) return;
        
        const string = comp.keys;
        const chars = string.split(',');
        const nextChar = chars.find(c => {
          const target = targetsRef.current.find(t => t.code === c && t.type === 'key');
          return target && !target.progress;
        });
        
        const recentEvents = state.sessionEvents.slice(-5);
        for (const event of recentEvents) {
          if (event.type !== 'keydown' || !event.code) continue;
          if (event.code === nextChar && event.correct) {
            playSfx('target-destroy');
            playKeySound(event.code, 'lead', KEY_LAYOUT.find(k => k.code === event.code)?.musicalNote || 'C4');
            
            const target = targetsRef.current.find(t => t.code === event.code);
            if (target) {
              target.progress = 1;
              unregisterTarget(target.id);
              dispatch({ type: 'REMOVE_TARGET', payload: target.id });
              targetsRef.current = targetsRef.current.filter(t => t.id !== target.id);
            }
            
            const allTyped = chars.every(c => 
              !targetsRef.current.find(t => t.code === c && t.type === 'key')
            );
            
            if (allTyped) {
              playSfx('level-up');
              setTimeout(() => {
                if (currentComponentIndex < COMPONENTS.length - 1) {
                  setCurrentComponentIndex(c => c + 1);
                } else {
                  setPhaseIndex(1);
                  setPhaseStartTime(performance.now());
                }
              }, 500);
            }
            break;
          }
        }
      }
      
      if (phaseIndex === 1) {
        // Cable routing - path following with mouse
        // Simplified: auto-advance after duration
      }
      
      if (phaseIndex === 2) {
        const biosString = BIOS_STRINGS[currentBiosIndex];
        if (!biosString) return;
        
        const recentEvents = state.sessionEvents.slice(-5);
        for (const event of recentEvents) {
          if (event.type !== 'keydown' || !event.code) continue;
          if (event.correct && biosString[biosProgress] === event.key) {
            setBiosProgress(p => p + 1);
            playKeySound(event.code, 'sfx', KEY_LAYOUT.find(k => k.code === event.code)?.musicalNote || 'C3');
            
            if (biosProgress + 1 >= biosString.length) {
              playSfx('target-destroy');
              if (currentBiosIndex < BIOS_STRINGS.length - 1) {
                setCurrentBiosIndex(c => c + 1);
                setBiosProgress(0);
              } else {
                setPhaseIndex(3);
                setPhaseStartTime(performance.now());
              }
            }
            break;
          }
        }
      }
    }, 50);
    
    return () => clearInterval(checkInterval);
  }, [state.isPlaying, state.isPaused, state.sessionEvents, phaseIndex, currentComponentIndex, currentBiosIndex, biosProgress, dispatch, unregisterTarget, playSfx, playKeySound]);
  
  useEffect(() => {
    if (phaseIndex === 3 && bootSequenceActive) {
      const survivalInterval = setInterval(() => {
        setBootSurvivalTime(t => {
          if (t >= BOSS_PHASES[3].duration) {
            dispatch({ type: 'END_SESSION', payload: { completed: true } });
            return t;
          }
          return t + 100;
        });
      }, 100);
      return () => clearInterval(survivalInterval);
    }
  }, [phaseIndex, bootSequenceActive, dispatch]);
  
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
      
      drawMotherboardBackground(ctx, canvas.width, canvas.height, time);
      
      for (const target of targetsRef.current) {
        if (target.type === 'mouse_drag' && target.dragTarget) {
          ctx.strokeStyle = 'rgba(255, 0, 110, 0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([10, 5]);
          ctx.beginPath();
          ctx.moveTo(target.x * canvas.width, target.y * canvas.height);
          ctx.lineTo(target.dragTarget.x * canvas.width, target.dragTarget.y * canvas.height);
          ctx.stroke();
          ctx.setLineDash([]);
          
          ctx.fillStyle = 'rgba(255, 0, 110, 0.2)';
          ctx.beginPath();
          ctx.arc(target.dragTarget.x * canvas.width, target.dragTarget.y * canvas.height, 40, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      
      for (const target of targetsRef.current) {
        if (target.type === 'key') {
          const keyPos = KEY_LAYOUT.find(k => k.code === target.code);
          if (!keyPos) continue;
          
          const px = target.x * canvas.width;
          const py = target.y * canvas.height;
          const completed = target.progress >= 1;
          
          ctx.fillStyle = completed ? 'rgba(5, 150, 105, 0.3)' : 'rgba(255, 0, 110, 0.2)';
          ctx.strokeStyle = completed ? '#059669' : '#FF006E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          
          ctx.fillStyle = completed ? '#059669' : '#fff';
          ctx.font = 'bold 18px system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(keyPos.display, px, py);
        }
        
        if (target.type === 'mouse_drag') {
          const px = target.x * canvas.width;
          const py = target.y * canvas.height;
          
          ctx.fillStyle = 'rgba(255, 0, 110, 0.3)';
          ctx.beginPath();
          ctx.arc(px, py, 35, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.strokeStyle = '#FF006E';
          ctx.lineWidth = 3;
          ctx.stroke();
          
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 12px system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('DRAG', px, py);
        }
      }
      
      drawComponents(ctx, canvas.width, canvas.height, time, currentComponentIndex);
      drawCables(ctx, canvas.width, canvas.height, time, phaseIndex);
      drawBootScreen(ctx, canvas.width, canvas.height, time, bootSequenceActive, bootSurvivalTime);
      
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
  
  if (state.currentZone !== 5 || !state.isPlaying) return null;
  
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

function drawMotherboardBackground(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  const gradient = ctx.createRadialGradient(width/2, height/2, 0, width/2, height/2, Math.max(width, height));
  gradient.addColorStop(0, '#1a0510');
  gradient.addColorStop(0.5, '#2a081a');
  gradient.addColorStop(1, '#0a0205');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  ctx.strokeStyle = 'rgba(255, 0, 110, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
  }
  for (let y = 0; y < height; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
  }
  
  ctx.fillStyle = 'rgba(255, 0, 110, 0.1)';
  for (let i = 0; i < 20; i++) {
    const x = (Math.sin(i * 123.456 + time * 0.0001) * 0.5 + 0.5) * width;
    const y = (Math.cos(i * 789.012 + time * 0.00005) * 0.5 + 0.5) * height;
    const size = 4 + Math.sin(i) * 2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawComponents(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, currentComponentIdx: number) {
  for (const comp of COMPONENTS) {
    const px = comp.dragTo.x * width;
    const py = comp.dragTo.y * height;
    const installed = currentComponentIdx > COMPONENTS.findIndex(c => c.id === comp.id);
    const installing = currentComponentIdx === COMPONENTS.findIndex(c => c.id === comp.id);
    
    ctx.fillStyle = installed ? 'rgba(5, 150, 105, 0.4)' : installing ? 'rgba(255, 0, 110, 0.3)' : 'rgba(100, 100, 120, 0.3)';
    ctx.strokeStyle = installed ? '#059669' : installing ? '#FF006E' : '#666';
    ctx.lineWidth = 2;
    
    const w = 80;
    const h = 50;
    const radius = 8;
    ctx.beginPath();
    ctx.roundRect(px - w/2, py - h/2, w, h, radius);
    ctx.fill();
    ctx.stroke();
    
    if (installing) {
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(px - w/2 - 5, py - h/2 - 5, w + 10, h + 10, radius + 5);
      ctx.stroke();
    }
    
    ctx.fillStyle = installed ? '#059669' : '#fff';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comp.label, px, py);
  }
}

function drawCables(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, phaseIdx: number) {
  if (phaseIdx !== 1) return;
  
  ctx.strokeStyle = 'rgba(255, 0, 110, 0.6)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  
  const cables = [
    { from: { x: 0.5, y: 0.3 }, to: { x: 0.5, y: 0.5 } },
    { from: { x: 0.5, y: 0.45 }, to: { x: 0.5, y: 0.5 } },
    { from: { x: 0.3, y: 0.7 }, to: { x: 0.5, y: 0.5 } },
    { from: { x: 0.7, y: 0.7 }, to: { x: 0.5, y: 0.5 } },
  ];
  
  for (const cable of cables) {
    ctx.beginPath();
    ctx.moveTo(cable.from.x * width, cable.from.y * height);
    const cpX = (cable.from.x + cable.to.x) / 2 * width + Math.sin(time * 0.002) * 20;
    const cpY = (cable.from.y + cable.to.y) / 2 * height;
    ctx.quadraticCurveTo(cpX, cpY, cable.to.x * width, cable.to.y * height);
    ctx.stroke();
  }
}

function drawBootScreen(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, bootSeqActive: boolean, bootSurvTime: number) {
  if (!bootSeqActive) return;
  
  const overlayAlpha = Math.min(1, bootSurvTime / 2000);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.8 * overlayAlpha})`;
  ctx.fillRect(0, 0, width, height);
  
  ctx.fillStyle = `rgba(255, 0, 110, ${overlayAlpha})`;
  ctx.font = 'bold 48px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOOT SEQUENCE INITIATED', width/2, height/2 - 60);
  
  const timeLeft = Math.max(0, (BOSS_PHASES[3].duration - bootSurvTime) / 1000);
  ctx.fillStyle = `rgba(255, 215, 0, ${overlayAlpha})`;
  ctx.font = 'bold 72px monospace';
  ctx.fillText(`${timeLeft.toFixed(1)}s`, width/2, height/2 + 20);
  
  ctx.fillStyle = `rgba(0, 255, 136, ${overlayAlpha})`;
  ctx.font = '14px monospace';
  ctx.fillText('SURVIVE THE FINAL WAVE', width/2, height/2 + 100);
}

function drawGrooveParticles(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, intensity: number) {
  const count = Math.floor(30 * intensity);
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(time * 0.001 + i * 0.3) * 0.5 + 0.5) * width;
    const y = (Math.cos(time * 0.001 + i * 0.5) * 0.5 + 0.5) * height;
    const size = (3 + Math.random() * 5) * intensity;
    const hue = 300 + Math.random() * 60;
    ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${0.5 * intensity})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}