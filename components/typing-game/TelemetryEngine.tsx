'use client';

import { useEffect, useRef, useCallback, ReactNode, createContext, useContext } from 'react';
import { useGameEngine } from './GameEngine';
import type { TelemetryEvent, KeyCode, Target } from '@/lib/typing-game/types';
import { KEYBOARD_CODES, GAME_CONSTANTS } from '@/lib/typing-game/constants';

export function useTelemetryEngine() {
  const { state, recordKeystroke, recordMouseEvent } = useGameEngine();
  const lastMousePos = useRef({ x: 0, y: 0 });
  const lastMouseTime = useRef(0);
  const keyDownTimes = useRef<Map<KeyCode, number>>(new Map());
  const activeModifiers = useRef<Set<KeyCode>>(new Set());
  const targetQueue = useRef<Map<string, { code: KeyCode; spawnTime: number }>>(new Map());
  const dragState = useRef<{ active: boolean; startX: number; startY: number; targetId: string | null }>({
    active: false, startX: 0, startY: 0, targetId: null,
  });
  
  const normalizeMouse = useCallback((e: MouseEvent) => {
    return {
      x: e.clientX / window.innerWidth,
      y: e.clientY / window.innerHeight,
    };
  }, []);
  
  const calculateVelocity = useCallback((x: number, y: number, time: number) => {
    const dt = time - lastMouseTime.current;
    if (dt <= 0) return 0;
    const dx = x - lastMousePos.current.x;
    const dy = y - lastMousePos.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy) * Math.max(window.innerWidth, window.innerHeight);
    lastMousePos.current = { x, y };
    lastMouseTime.current = time;
    return dist / dt;
  }, []);
  
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const code = e.code as KeyCode;
    const allCodes = [...KEYBOARD_CODES.PRINTABLE, ...KEYBOARD_CODES.NON_PRINTABLE];
    if (!allCodes.includes(code)) return;
    
    const modifierCodes = KEYBOARD_CODES.MODIFIERS as readonly KeyCode[];
    if (modifierCodes.includes(code)) {
      activeModifiers.current.add(code);
    }
    
    const now = performance.now();
    keyDownTimes.current.set(code, now);
    
    const target = Array.from(targetQueue.current.values()).find(t => t.code === code);
    let correct = false;
    let latencyMs: number | undefined;
    let holdDurationMs: number | undefined;
    
    if (target) {
      latencyMs = now - target.spawnTime;
      correct = true;
      targetQueue.current.delete(target.code);
    }
    
    if (activeModifiers.current.size > 1) {
      const firstModTime = Math.min(...Array.from(activeModifiers.current).map(m => keyDownTimes.current.get(m) || now));
      holdDurationMs = now - firstModTime;
    }
    
    recordKeystroke(code, correct, latencyMs || 0, target?.code, holdDurationMs);
  }, [state.isPlaying, state.isPaused, recordKeystroke]);
  
  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const code = e.code as KeyCode;
    const modifierCodes = KEYBOARD_CODES.MODIFIERS as readonly KeyCode[];
    if (modifierCodes.includes(code)) {
      activeModifiers.current.delete(code);
    }
    keyDownTimes.current.delete(code);
  }, [state.isPlaying, state.isPaused]);
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const { x, y } = normalizeMouse(e);
    const now = performance.now();
    const velocity = calculateVelocity(x, y, now);
    
    if (dragState.current.active) {
      recordMouseEvent('drag', x, y, velocity, 0);
    } else {
      recordMouseEvent('mousemove', x, y, velocity);
    }
  }, [state.isPlaying, state.isPaused, normalizeMouse, calculateVelocity, recordMouseEvent]);
  
  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const { x, y } = normalizeMouse(e);
    const now = performance.now();
    
    const clickTarget = state.sessionTargets.find(t => 
      t.type === 'mouse_click' && 
      Math.abs(t.x - x) < 0.05 && 
      Math.abs(t.y - y) < 0.05
    );
    
    if (clickTarget) {
      recordMouseEvent('mousedown', x, y, 0);
    } else if (state.sessionTargets.some(t => t.type === 'mouse_drag')) {
      dragState.current = { active: true, startX: x, startY: y, targetId: (clickTarget as Target | undefined)?.id || null };
      recordMouseEvent('dragstart', x, y, 0);
    } else {
      recordMouseEvent('mousedown', x, y, 0);
    }
  }, [state.isPlaying, state.isPaused, state.sessionTargets, normalizeMouse, recordMouseEvent]);
  
  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (!state.isPlaying || state.isPaused) return;
    
    const { x, y } = normalizeMouse(e);
    
    if (dragState.current.active) {
      const dropTarget = state.sessionTargets.find(t => 
        t.type === 'mouse_drag' && t.dragTarget &&
        Math.abs(t.dragTarget.x - x) < 0.08 && 
        Math.abs(t.dragTarget.y - y) < 0.08
      );
      
      if (dropTarget) {
        recordMouseEvent('dragend', x, y, 0);
      } else {
        recordMouseEvent('dragend', x, y, 0);
      }
      dragState.current = { active: false, startX: 0, startY: 0, targetId: null };
    } else {
      recordMouseEvent('mouseup', x, y, 0);
    }
  }, [state.isPlaying, state.isPaused, state.sessionTargets, normalizeMouse, recordMouseEvent]);
  
  useEffect(() => {
    if (!state.isInitialized) return;
    
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, true);
    window.addEventListener('mouseup', handleMouseUp, true);
    
    const preventDefaultKeys = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
    const preventDefault = (e: KeyboardEvent) => {
      if (state.isPlaying && preventDefaultKeys.includes(e.code)) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', preventDefault);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown, true);
      window.removeEventListener('mouseup', handleMouseUp, true);
      window.removeEventListener('keydown', preventDefault);
    };
  }, [state.isInitialized, state.isPlaying, state.isPaused, handleKeyDown, handleKeyUp, handleMouseMove, handleMouseDown, handleMouseUp]);
  
  const registerTarget = useCallback((targetId: string, code: KeyCode, spawnTime: number) => {
    targetQueue.current.set(targetId, { code, spawnTime });
  }, []);
  
  const unregisterTarget = useCallback((targetId: string) => {
    targetQueue.current.delete(targetId);
  }, []);
  
  const getActiveTargets = useCallback(() => {
    return Array.from(targetQueue.current.values());
  }, []);
  
  return {
    registerTarget,
    unregisterTarget,
    getActiveTargets,
    activeModifiers: activeModifiers.current,
  };
}

interface TargetQueueContextValue {
  registerTarget: (targetId: string, code: KeyCode, spawnTime: number) => void;
  unregisterTarget: (targetId: string) => void;
  getActiveTargets: () => Array<{ code: KeyCode; spawnTime: number }>;
  activeModifiers: Set<KeyCode>;
}

const TargetQueueContext = createContext<TargetQueueContextValue | null>(null);

export function TargetQueueProvider({ children }: { children: ReactNode }) {
  const value = useTelemetryEngine();
  return (
    <TargetQueueContext.Provider value={value}>
      {children}
    </TargetQueueContext.Provider>
  );
}

export function useTargetQueue() {
  const context = useContext(TargetQueueContext);
  if (!context) throw new Error('useTargetQueue must be used within TargetQueueProvider');
  return context;
}