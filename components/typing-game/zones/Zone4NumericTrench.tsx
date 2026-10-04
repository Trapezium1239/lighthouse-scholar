'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useGameEngine, useTargetQueue } from '../GameEngine';
import { useAudioManager } from '../AudioManager';
import { getZoneConfig } from '@/lib/typing-game/zone-config';
import type { Target } from '@/lib/typing-game/types';
import { v4 as uuidv4 } from 'uuid';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

const NUMPAD_KEYS = [
  'Numpad0','Numpad1','Numpad2','Numpad3','Numpad4',
  'Numpad5','Numpad6','Numpad7','Numpad8','Numpad9',
  'NumpadDecimal','NumpadEnter','NumpadAdd','NumpadSubtract',
  'NumpadMultiply','NumpadDivide',
];
const ARROW_KEYS = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];

export function Zone4NumericTrench() {
  const { state, dispatch } = useGameEngine();
  const { registerTarget, unregisterTarget } = useTargetQueue();
  const { playSfx, playKeySound, startZoneMusic, updateStemMix } = useAudioManager();
  const zoneConfig = getZoneConfig(4);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const targetsRef = useRef<Target[]>([]);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([]);
  const screenShakeRef = useRef(0);
  const shipPosRef = useRef({ x: 0.5, y: 0.5 });
  const shipVelocityRef = useRef({ x: 0, y: 0 });
  const activeCodeRef = useRef<string>('');
  const codeProgressRef = useRef(0);
  const currentGateIndex = useRef(0);
  const gatesRef = useRef<Array<{ id: string; x: number; y: number; code: string; completed: boolean; progress: number }>>([]);
  const mazeWallsRef = useRef<Array<{ x1: number; y1: number; x2: number; y2: number }>>([]);
  
  useEffect(() => {
    if (state.currentZone === 4 && state.isPlaying) {
      startZoneMusic(zoneConfig.musicStems);
      generateMaze();
      generateGates();
    }
  }, [state.currentZone, state.isPlaying, startZoneMusic, zoneConfig.musicStems]);
  
  useEffect(() => {
    if (state.currentZone === 4 && state.isPlaying) {
      updateStemMix(state.ddaSnapshot);
    }
  }, [state.currentZone, state.isPlaying, state.ddaSnapshot, updateStemMix]);
  
  const generateMaze = useCallback(() => {
    const walls: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const gridSize = 15;
    const cellSize = 1 / gridSize;
    const corridorWidth = 2;
    
    for (let gx = 0; gx <= gridSize; gx++) {
      for (let gy = 0; gy <= gridSize; gy++) {
        if (gx < gridSize && (gx + gy) % 3 !== 0) {
          walls.push({
            x1: gx * cellSize, y1: gy * cellSize,
            x2: (gx + 1) * cellSize, y2: gy * cellSize,
          });
        }
        if (gy < gridSize && (gx + gy) % 3 !== 1) {
          walls.push({
            x1: gx * cellSize, y1: gy * cellSize,
            x2: gx * cellSize, y2: (gy + 1) * cellSize,
          });
        }
      }
    }
    
    mazeWallsRef.current = walls;
  }, []);
  
  const generateGates = useCallback(() => {
    const gateCount = 3 + Math.floor(state.ddaSnapshot.level * 0.5);
    const gates: Array<{ id: string; x: number; y: number; code: string; completed: boolean; progress: number }> = [];
    
    for (let i = 0; i < gateCount; i++) {
      const codeLength = 4 + Math.floor(state.ddaSnapshot.level * 0.4);
      let code = '';
      for (let j = 0; j < codeLength; j++) {
        code += Math.floor(Math.random() * 10);
      }
      
      gates.push({
        id: uuidv4().slice(0, 12),
        x: 0.15 + (i % 3) * 0.3,
        y: 0.15 + Math.floor(i / 3) * 0.3 + 0.1,
        code,
        completed: false,
        progress: 0,
      });
    }
    
    gatesRef.current = gates;
    currentGateIndex.current = 0;
    activeCodeRef.current = gates[0]?.code || '';
    codeProgressRef.current = 0;
  }, [state.ddaSnapshot.level]);
  
  const handleNumpadInput = useCallback((digit: string) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const currentGate = gatesRef.current[currentGateIndex.current];
    if (!currentGate || currentGate.completed) return;
    
    const expectedDigit = currentGate.code[codeProgressRef.current];
    
    if (digit === expectedDigit) {
      codeProgressRef.current++;
      playKeySound('Numpad' + digit, 'hihat', 'C4');
      
      if (codeProgressRef.current >= currentGate.code.length) {
        currentGate.completed = true;
        currentGate.progress = 1;
        playSfx('target-destroy');
        
        for (let i = 0; i < 12; i++) {
          particlesRef.current.push({
            x: currentGate.x, y: currentGate.y,
            vx: (Math.random() - 0.5) * 0.03,
            vy: (Math.random() - 0.5) * 0.03,
            life: 1.0,
            color: `hsl(${Math.random() * 60 + 100}, 100%, 60%)`,
          });
        }
        
        screenShakeRef.current = 6;
        
        setTimeout(() => {
          currentGateIndex.current++;
          if (currentGateIndex.current < gatesRef.current.length) {
            activeCodeRef.current = gatesRef.current[currentGateIndex.current].code;
            codeProgressRef.current = 0;
          } else {
            dispatch({ type: 'END_SESSION', payload: { completed: true } });
          }
        }, 500);
      }
    } else {
      playSfx('target-miss');
      screenShakeRef.current = 10;
      codeProgressRef.current = 0;
    }
  }, [state.isPlaying, state.isPaused, playKeySound, playSfx, dispatch]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (NUMPAD_KEYS.includes(e.code)) {
        const digit = e.code.replace('Numpad', '');
        if (digit === 'Enter' || digit === 'Add' || digit === 'Subtract' || digit === 'Multiply' || digit === 'Divide' || digit === 'Decimal') return;
        handleNumpadInput(digit);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [state.isPlaying, state.isPaused, handleNumpadInput]);
  
  useEffect(() => {
    const updateInterval = setInterval(() => {
      const speed = 0.008 + state.ddaSnapshot.level * 0.0015;
      const accel = 0.0005;
      const friction = 0.95;
      const maxSpeed = 0.015;
      
      const keys = state.sessionEvents
        .filter(e => e.type === 'keydown' && e.timestamp > performance.now() - 100)
        .map(e => e.code);
      
      if (keys.includes('ArrowUp')) shipVelocityRef.current.y -= accel;
      if (keys.includes('ArrowDown')) shipVelocityRef.current.y += accel;
      if (keys.includes('ArrowLeft')) shipVelocityRef.current.x -= accel;
      if (keys.includes('ArrowRight')) shipVelocityRef.current.x += accel;
      
      shipVelocityRef.current.x *= friction;
      shipVelocityRef.current.y *= friction;
      
      const vel = Math.sqrt(shipVelocityRef.current.x ** 2 + shipVelocityRef.current.y ** 2);
      if (vel > maxSpeed) {
        shipVelocityRef.current.x = (shipVelocityRef.current.x / vel) * maxSpeed;
        shipVelocityRef.current.y = (shipVelocityRef.current.y / vel) * maxSpeed;
      }
      
      let newX = shipPosRef.current.x + shipVelocityRef.current.x;
      let newY = shipPosRef.current.y + shipVelocityRef.current.y;
      
      for (const wall of mazeWallsRef.current) {
        const wallLeft = Math.min(wall.x1, wall.x2);
        const wallRight = Math.max(wall.x1, wall.x2);
        const wallTop = Math.min(wall.y1, wall.y2);
        const wallBottom = Math.max(wall.y1, wall.y2);
        const shipR = 0.02;
        
        if (newX + shipR > wallLeft && newX - shipR < wallRight &&
            newY + shipR > wallTop && newY - shipR < wallBottom) {
          newX = shipPosRef.current.x;
          newY = shipPosRef.current.y;
          shipVelocityRef.current.x = 0;
          shipVelocityRef.current.y = 0;
          screenShakeRef.current = 3;
        }
      }
      
      newX = Math.max(0.03, Math.min(0.97, newX));
      newY = Math.max(0.03, Math.min(0.97, newY));
      shipPosRef.current = { x: newX, y: newY };
      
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
  }, [state.isPlaying, state.isPaused, state.ddaSnapshot.level, state.sessionEvents]);
  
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
      
      drawTrenchBackground(ctx, canvas.width, canvas.height, time);
      
      drawMaze(ctx, canvas.width, canvas.height, mazeWallsRef.current);
      
      for (const gate of gatesRef.current) {
        drawGate(ctx, canvas.width, canvas.height, gate, time);
      }
      
      drawShip(ctx, canvas.width, canvas.height, shipPosRef.current, time);
      
      for (const p of particlesRef.current) {
        const px = p.x * canvas.width;
        const py = p.y * canvas.height;
        const alpha = p.life;
        ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('hsl', 'hsla');
        ctx.beginPath();
        ctx.arc(px, py, 3 * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      
      drawHUD(ctx, canvas.width, canvas.height, activeCodeRef.current, codeProgressRef.current, gatesRef.current);
      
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
  
  if (state.currentZone !== 4 || !state.isPlaying) return null;
  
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

function drawTrenchBackground(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#051a0a');
  gradient.addColorStop(0.5, '#0a2a15');
  gradient.addColorStop(1, '#051a0a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 40) {
    const offset = Math.sin(time * 0.001 + x * 0.01) * 10;
    ctx.beginPath();
    ctx.moveTo(x + offset, 0);
    ctx.lineTo(x + offset, height);
    ctx.stroke();
  }
}

function drawMaze(ctx: CanvasRenderingContext2D, width: number, height: number, walls: Array<{ x1: number; y1: number; x2: number; y2: number }>) {
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  
  for (const wall of walls) {
    ctx.beginPath();
    ctx.moveTo(wall.x1 * width, wall.y1 * height);
    ctx.lineTo(wall.x2 * width, wall.y2 * height);
    ctx.stroke();
  }
}

function drawGate(ctx: CanvasRenderingContext2D, width: number, height: number, gate: any, time: number) {
  const px = gate.x * width;
  const py = gate.y * height;
  const completed = gate.completed;
  const pulse = Math.sin(time * 0.005 + gate.x * 100) * 0.15 + 0.85;
  
  ctx.fillStyle = completed ? 'rgba(5, 150, 105, 0.3)' : `rgba(0, 255, 136, ${0.2 * pulse})`;
  ctx.strokeStyle = completed ? '#059669' : '#00FF88';
  ctx.lineWidth = completed ? 4 : 2;
  
  const w = 120;
  const h = 80;
  const radius = 12;
  ctx.beginPath();
  ctx.roundRect(px - w/2, py - h/2, w, h, radius);
  ctx.fill();
  ctx.stroke();
  
  if (!completed) {
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, py, 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gate.progress);
    ctx.stroke();
  }
  
  ctx.fillStyle = completed ? '#059669' : '#fff';
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gate.completed ? 'OPEN' : 'LOCKED', px, py - 15);
  
  ctx.font = '18px monospace';
  ctx.fillStyle = '#00FF88';
  const displayCode = gate.code.split('').map((d: string, i: number) => 
    i < gate.progress ? `<span style="color:#FFD700">${d}</span>` : d
  ).join('');
  ctx.fillText(gate.code, px, py + 15);
}

function drawShip(ctx: CanvasRenderingContext2D, width: number, height: number, pos: { x: number; y: number }, time: number) {
  const x = pos.x * width;
  const y = pos.y * height;
  const float = Math.sin(time * 0.005) * 3;
  
  ctx.fillStyle = '#00FF88';
  ctx.beginPath();
  ctx.moveTo(x, y - 15 + float);
  ctx.lineTo(x - 12, y + 10 + float);
  ctx.lineTo(x, y + 5 + float);
  ctx.lineTo(x + 12, y + 10 + float);
  ctx.closePath();
  ctx.fill();
  
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + float, 20, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHUD(ctx: CanvasRenderingContext2D, width: number, height: number, activeCode: string, codeProgress: number, gates: Array<{ completed: boolean }>) {
  ctx.fillStyle = 'rgba(11, 25, 44, 0.9)';
  ctx.fillRect(20, 20, 280, 100);
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
  ctx.strokeRect(20, 20, 280, 100);
  
  ctx.fillStyle = '#00FF88';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`CURRENT CODE: ${activeCode}`, 30, 50);
  
  ctx.fillStyle = '#FFD700';
  ctx.fillText(`${codeProgress} / ${activeCode.length}`, 30, 75);
  
  ctx.fillStyle = '#888';
  ctx.font = '12px monospace';
  ctx.fillText(`GATES: ${gates.filter(g => g.completed).length} / ${gates.length}`, 30, 100);
}

function drawGrooveParticles(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, intensity: number) {
  const count = Math.floor(20 * intensity);
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(time * 0.001 + i * 0.5) * 0.5 + 0.5) * width;
    const y = (Math.cos(time * 0.001 + i * 0.7) * 0.5 + 0.5) * height;
    const size = (2 + Math.random() * 4) * intensity;
    const hue = 100 + Math.random() * 60;
    ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${0.5 * intensity})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}