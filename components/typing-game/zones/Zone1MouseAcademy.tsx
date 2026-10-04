'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useGameEngine, useTargetQueue } from '../GameEngine';
import { useAudioManager } from '../AudioManager';
import { getZoneConfig, MouseTaskConfig } from '@/lib/typing-game/zone-config';
import type { Target, ZoneId, KeyCode } from '@/lib/typing-game/types';
import { v4 as uuidv4 } from 'uuid';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function Zone1MouseAcademy() {
  const { state, dispatch, recordMouseEvent } = useGameEngine();
  const { registerTarget, unregisterTarget } = useTargetQueue();
  const { playSfx, startZoneMusic, updateStemMix } = useAudioManager();
  const zoneConfig = getZoneConfig(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const targetsRef = useRef<Target[]>([]);
  const mousePathRef = useRef<{ x: number; y: number }[]>([]);
  const pathPointsRef = useRef<{ x: number; y: number }[]>([]);
  const currentTaskIndex = useRef(0);
  const taskProgress = useRef(0);
  const hoverStartTime = useRef<number | null>(null);
  const hoverTargetId = useRef<string | null>(null);
  
  useEffect(() => {
    if (state.currentZone === 1 && state.isPlaying) {
      startZoneMusic(zoneConfig.musicStems);
    }
  }, [state.currentZone, state.isPlaying, startZoneMusic, zoneConfig.musicStems]);
  
  useEffect(() => {
    if (state.currentZone === 1 && state.isPlaying) {
      updateStemMix(state.ddaSnapshot);
    }
  }, [state.currentZone, state.isPlaying, state.ddaSnapshot, updateStemMix]);
  
  const generatePath = useCallback((complexity: 'simple' | 'curved' | 'complex', pointCount: number) => {
    const points: { x: number; y: number }[] = [];
    const startX = 0.1 + Math.random() * 0.3;
    const startY = 0.2 + Math.random() * 0.6;
    points.push({ x: startX, y: startY });
    
    for (let i = 1; i < pointCount; i++) {
      const prev = points[i - 1];
      let nextX, nextY;
      
      if (complexity === 'simple') {
        nextX = prev.x + (Math.random() - 0.5) * 0.3;
        nextY = prev.y + (Math.random() - 0.5) * 0.3;
      } else if (complexity === 'curved') {
        const angle = (i / pointCount) * Math.PI * 2 + Math.random() * 0.5;
        const radius = 0.15 + Math.random() * 0.15;
        nextX = 0.5 + Math.cos(angle) * radius;
        nextY = 0.5 + Math.sin(angle) * radius;
      } else {
        nextX = prev.x + (Math.random() - 0.5) * 0.4;
        nextY = prev.y + (Math.random() - 0.5) * 0.4;
        if (Math.random() < 0.2) {
          nextX = 0.1 + Math.random() * 0.8;
          nextY = 0.15 + Math.random() * 0.7;
        }
      }
      
      nextX = Math.max(0.05, Math.min(0.95, nextX));
      nextY = Math.max(0.1, Math.min(0.9, nextY));
      points.push({ x: nextX, y: nextY });
    }
    
    pathPointsRef.current = points;
    return points;
  }, []);
  
  const spawnTaskTargets = useCallback((task: MouseTaskConfig) => {
    targetsRef.current = [];
    mousePathRef.current = [];
    taskProgress.current = 0;
    hoverStartTime.current = null;
    hoverTargetId.current = null;
    
    if (task.type === 'path_follow') {
      const points = generatePath(task.pathComplexity || 'simple', 8 + task.difficulty * 4);
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const target: Target = {
          id: uuidv4().slice(0, 12),
          code: 'MouseTarget' as any,
          x: p.x, y: p.y,
          vx: 0, vy: 0,
          spawnTime: performance.now(),
          mustHitBy: performance.now() + 5000 + task.difficulty * 2000,
          isModifierCombo: false,
          progress: i / (points.length - 1),
          zone: 1,
          type: 'mouse_path',
          mousePath: points.slice(0, i + 1),
        };
        targetsRef.current.push(target);
        registerTarget(target.id, 'MouseTarget' as any, target.spawnTime);
      }
    } else if (task.type === 'click_sequence') {
      const clickCount = task.clickTargets ?? 10;
      for (let i = 0; i < clickCount; i++) {
        const target: Target = {
          id: uuidv4().slice(0, 12),
          code: 'MouseClick' as any,
          x: 0.15 + Math.random() * 0.7,
          y: 0.15 + Math.random() * 0.7,
          vx: 0, vy: 0,
          spawnTime: performance.now() + i * 800,
          mustHitBy: performance.now() + 3000 + i * 800,
          isModifierCombo: false,
          progress: 0,
          zone: 1,
          type: 'mouse_click',
        };
        targetsRef.current.push(target);
        registerTarget(target.id, 'MouseClick' as any, target.spawnTime);
      }
    } else if (task.type === 'drag_drop') {
      for (let i = 0; i < task.targetCount; i++) {
        const startX = 0.1 + Math.random() * 0.3;
        const startY = 0.5 + (Math.random() - 0.5) * 0.4;
        const endX = 0.7 + Math.random() * 0.2;
        const endY = 0.5 + (Math.random() - 0.5) * 0.4;
        
        const sourceTarget: Target = {
          id: uuidv4().slice(0, 12),
          code: 'MouseDragSource' as any,
          x: startX, y: startY,
          vx: 0, vy: 0,
          spawnTime: performance.now() + i * 1500,
          mustHitBy: performance.now() + 8000 + i * 1500,
          isModifierCombo: false,
          progress: 0,
          zone: 1,
          type: 'mouse_drag',
          dragTarget: { x: endX, y: endY },
        };
        
        const destTarget: Target = {
          id: uuidv4().slice(0, 12),
          code: 'MouseDragDest' as any,
          x: endX, y: endY,
          vx: 0, vy: 0,
          spawnTime: performance.now() + i * 1500,
          mustHitBy: performance.now() + 8000 + i * 1500,
          isModifierCombo: false,
          progress: 0,
          zone: 1,
          type: 'mouse_drag',
        };
        
        targetsRef.current.push(sourceTarget, destTarget);
        registerTarget(sourceTarget.id, 'MouseDragSource' as any, sourceTarget.spawnTime);
        registerTarget(destTarget.id, 'MouseDragDest' as any, destTarget.spawnTime);
      }
    } else if (task.type === 'hover_hold') {
      for (let i = 0; i < task.targetCount; i++) {
        const target: Target = {
          id: uuidv4().slice(0, 12),
          code: 'MouseHover' as any,
          x: 0.2 + Math.random() * 0.6,
          y: 0.2 + Math.random() * 0.6,
          vx: 0, vy: 0,
          spawnTime: performance.now() + i * 2000,
          mustHitBy: performance.now() + (task.holdDurationMs || 1500) + 1000 + i * 2000,
          isModifierCombo: false,
          progress: 0,
          zone: 1,
          type: 'mouse_hover',
        };
        targetsRef.current.push(target);
        registerTarget(target.id, 'MouseHover' as any, target.spawnTime);
      }
    }
    
    dispatch({ type: 'SPAWN_TARGETS', payload: targetsRef.current });
  }, [zoneConfig.mouseTasks, generatePath, registerTarget, dispatch]);
  
  const advanceTask = useCallback(() => {
    currentTaskIndex.current++;
    if (currentTaskIndex.current >= (zoneConfig.mouseTasks?.length || 0)) {
      dispatch({ type: 'END_SESSION', payload: { completed: true } });
    } else {
      spawnTaskTargets(zoneConfig.mouseTasks![currentTaskIndex.current]);
    }
  }, [zoneConfig.mouseTasks, dispatch, spawnTaskTargets]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused || targetsRef.current.length === 0) return;
    
    const checkInterval = setInterval(() => {
      const now = performance.now();
      const currentTask = zoneConfig.mouseTasks?.[currentTaskIndex.current];
      if (!currentTask) return;
      
      let taskComplete = false;
      
      if (currentTask.type === 'path_follow') {
        taskProgress.current = Math.max(taskProgress.current, 
          Math.max(...targetsRef.current.filter(t => t.type === 'mouse_path').map(t => t.progress)));
        if (taskProgress.current >= 0.95) taskComplete = true;
      } else if (currentTask.type === 'click_sequence') {
        taskComplete = targetsRef.current.filter(t => t.type === 'mouse_click').length === 0;
      } else if (currentTask.type === 'drag_drop') {
        taskComplete = targetsRef.current.filter(t => t.type === 'mouse_drag').length === 0;
      } else if (currentTask.type === 'hover_hold') {
        taskComplete = targetsRef.current.filter(t => t.type === 'mouse_hover').length === 0;
      }
      
      if (taskComplete) {
        playSfx('level-up');
        advanceTask();
      }
      
      const expiredTargets = targetsRef.current.filter(t => t.mustHitBy && t.mustHitBy <= now);
      for (const target of expiredTargets) {
        unregisterTarget(target.id);
        dispatch({ type: 'REMOVE_TARGET', payload: target.id });
        targetsRef.current = targetsRef.current.filter(t => t.id !== target.id);
      }
    }, 100);
    
    return () => clearInterval(checkInterval);
  }, [state.isPlaying, state.isPaused, zoneConfig.mouseTasks, currentTaskIndex, dispatch, unregisterTarget, playSfx, advanceTask]);
  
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
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }
      
      const currentTask = zoneConfig.mouseTasks?.[currentTaskIndex.current];
      if (currentTask?.type === 'path_follow' && pathPointsRef.current.length > 1) {
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.moveTo(pathPointsRef.current[0].x * canvas.width, pathPointsRef.current[0].y * canvas.height);
        for (let i = 1; i < pathPointsRef.current.length; i++) {
          ctx.lineTo(pathPointsRef.current[i].x * canvas.width, pathPointsRef.current[i].y * canvas.height);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      
      for (const target of targetsRef.current) {
        if (target.type === 'mouse_drag' && target.dragTarget) {
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(target.x * canvas.width, target.y * canvas.height);
          ctx.lineTo(target.dragTarget.x * canvas.width, target.dragTarget.y * canvas.height);
          ctx.stroke();
          ctx.setLineDash([]);
          
          ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
          ctx.beginPath();
          ctx.arc(target.dragTarget.x * canvas.width, target.dragTarget.y * canvas.height, 30, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      
      for (const target of targetsRef.current) {
        const px = target.x * canvas.width;
        const py = target.y * canvas.height;
        const now = performance.now();
        const timeLeft = target.mustHitBy ? (target.mustHitBy - now) / 1000 : 0;
        
        if (target.type === 'mouse_path') {
          const isCurrent = target.progress <= taskProgress.current + 0.1 && target.progress >= taskProgress.current - 0.1;
          ctx.fillStyle = isCurrent ? '#00D4FF' : 'rgba(0, 212, 255, 0.4)';
          ctx.beginPath();
          ctx.arc(px, py, isCurrent ? 20 : 12, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 14px system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.round(target.progress * 100)), px, py);
        } else if (target.type === 'mouse_click') {
          const pulse = Math.sin(now * 0.01) * 0.2 + 0.8;
          ctx.fillStyle = `rgba(255, 107, 53, ${0.6 * pulse})`;
          ctx.beginPath();
          ctx.arc(px, py, 25 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FF6B35';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (target.type === 'mouse_drag') {
          if (target.code === 'MouseDragSource' as KeyCode) {
            ctx.fillStyle = 'rgba(0, 212, 255, 0.8)';
            const radius = 8;
            ctx.beginPath();
            ctx.roundRect(px - 30, py - 20, 60, 40, radius);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px system-ui';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('DRAG', px, py);
          }
        } else if (target.type === 'mouse_hover') {
          const progress = Math.min(1, (now - target.spawnTime) / (target.mustHitBy! - target.spawnTime));
          ctx.strokeStyle = '#00D4FF';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(px, py, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.stroke();
          
          ctx.fillStyle = 'rgba(0, 212, 255, 0.3)';
          ctx.beginPath();
          ctx.arc(px, py, 25, 0, Math.PI * 2);
          ctx.fill();
        }
        
        if (timeLeft > 0 && timeLeft < 2) {
          ctx.fillStyle = `rgba(239, 68, 68, ${Math.sin(now * 0.02) * 0.5 + 0.5})`;
          ctx.font = 'bold 12px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(`${timeLeft.toFixed(1)}s`, px, py - 40);
        }
      }
      
      if (mousePathRef.current.length > 1) {
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mousePathRef.current[0].x * canvas.width, mousePathRef.current[0].y * canvas.height);
        for (let i = 1; i < mousePathRef.current.length; i++) {
          ctx.lineTo(mousePathRef.current[i].x * canvas.width, mousePathRef.current[i].y * canvas.height);
        }
        ctx.stroke();
      }
      
      animationFrameRef.current = requestAnimationFrame(render);
    };
    
    animationFrameRef.current = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameRef.current!);
    };
  }, [state.isPlaying, state.currentZone, zoneConfig.mouseTasks, currentTaskIndex]);
  
  useEffect(() => {
    if (state.isPlaying && !state.isPaused && targetsRef.current.length === 0) {
      currentTaskIndex.current = 0;
      const firstTask = zoneConfig.mouseTasks?.[0];
      if (firstTask) spawnTaskTargets(firstTask);
    }
  }, [state.isPlaying, state.isPaused, zoneConfig.mouseTasks, spawnTaskTargets]);
  
  useEffect(() => {
    return () => {
      cancelAnimationFrame(animationFrameRef.current!);
      for (const target of targetsRef.current) {
        unregisterTarget(target.id);
      }
      targetsRef.current = [];
    };
  }, [state.currentZone, unregisterTarget]);
  
  if (state.currentZone !== 1 || !state.isPlaying) return null;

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