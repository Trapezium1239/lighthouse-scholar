'use client';

import { createContext, useContext, useReducer, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { 
  ZoneId, 
  TelemetryEvent, 
  GameSession, 
  StudentTypingGameRecord, 
  DDASnapshot,
  GameSettings,
  KeyCode,
  Target,
} from '@/lib/typing-game/types';
import { GAME_CONSTANTS } from '@/lib/typing-game/constants';
import { computeDDASnapshot, calculateMetrics, checkGrooveState } from '@/lib/typing-game/dda-algorithm';
import { getZoneConfig, checkZoneUnlocked } from '@/lib/typing-game/zone-config';
import { queueTelemetryEvent, saveSession, saveStudentRecord, getStudentRecord, flushEventBuffer, saveSettings, saveGhostReplay, getSettings } from '@/lib/typing-game/indexed-db';
import { generateCoachingInsights } from '@/lib/typing-game/coaching-generator';
import { computeKeyHeatmap, computeFingerEfficiency } from '@/lib/typing-game/heatmap-calculator';
import { createEmptyHeatmap, createEmptyFingerEfficiency } from '@/lib/typing-game/key-map';
import { CoachingInsight } from '@/lib/typing-game/types';

interface GameState {
  isInitialized: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  currentZone: ZoneId;
  currentStudentId: string | null;
  studentRecord: StudentTypingGameRecord | null;
  sessionId: string | null;
  sessionStartTime: number;
  sessionEvents: TelemetryEvent[];
  sessionTargets: Target[];
  ddaSnapshot: DDASnapshot;
  grooveStartTime: number | null;
  lastGrooveTime: number | null;
  stats: {
    totalKeystrokes: number;
    correctKeystrokes: number;
    totalMouseDistance: number;
    mouseMoveCount: number;
    combo: number;
    maxCombo: number;
    wpm: number;
    accuracy: number;
    fluency: number;
  };
  ghostReplay: TelemetryEvent[] | null;
  showGhost: boolean;
  showHUD: boolean;
  showHeatmap: boolean;
  showCoaching: boolean;
  coachingInsights: CoachingInsight[];
  settings: GameSettings;
}

type GameAction =
  | { type: 'INIT'; payload: { studentId: string; record: StudentTypingGameRecord } }
  | { type: 'START_ZONE'; payload: { zone: ZoneId } }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'END_SESSION'; payload: { completed: boolean } }
  | { type: 'RECORD_EVENT'; payload: TelemetryEvent }
  | { type: 'UPDATE_STATS'; payload: Partial<GameState['stats']> }
  | { type: 'UPDATE_DDA'; payload: DDASnapshot }
  | { type: 'SET_GROOVE'; payload: { active: boolean; time: number } }
  | { type: 'SET_GHOST_REPLAY'; payload: TelemetryEvent[] | null }
  | { type: 'TOGGLE_GHOST' }
  | { type: 'TOGGLE_HUD' }
  | { type: 'TOGGLE_HEATMAP' }
  | { type: 'SET_COACHING_INSIGHTS'; payload: CoachingInsight[] }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<GameSettings> }
  | { type: 'SPAWN_TARGETS'; payload: Target[] }
  | { type: 'REMOVE_TARGET'; payload: string }
  | { type: 'UPDATE_TARGET'; payload: { id: string; updates: Partial<Target> } };

const INITIAL_STATE: GameState = {
  isInitialized: false,
  isPlaying: false,
  isPaused: false,
  currentZone: 1,
  currentStudentId: null,
  studentRecord: null,
  sessionId: null,
  sessionStartTime: 0,
  sessionEvents: [],
  sessionTargets: [],
  ddaSnapshot: {
    level: 0,
    spawnRateMultiplier: 1,
    speedMultiplier: 1,
    targetCount: 4,
    coolDownActive: false,
    coolDownRemainingMs: 0,
    grooveActive: false,
    grooveIntensity: 0,
    errorRate30s: 0,
    avgLatency30s: 0,
    streak: 0,
  },
  grooveStartTime: null,
  lastGrooveTime: null,
  stats: {
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    totalMouseDistance: 0,
    mouseMoveCount: 0,
    combo: 0,
    maxCombo: 0,
    wpm: 0,
    accuracy: 0,
    fluency: 0,
  },
  ghostReplay: null,
  showGhost: true,
  showHUD: true,
  showHeatmap: false,
  showCoaching: false,
  coachingInsights: [],
  settings: {
    masterVolume: 0.7,
    musicVolume: 0.5,
    sfxVolume: 0.8,
    showGhostRacer: true,
    showHUD: true,
    colorBlindMode: false,
    reducedMotion: false,
    keySoundEnabled: true,
  },
};

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'INIT':
      return { ...state, isInitialized: true, currentStudentId: action.payload.studentId, studentRecord: action.payload.record };
    
    case 'START_ZONE': {
      const zoneConfig = getZoneConfig(action.payload.zone);
      const sessionId = uuidv4().slice(0, GAME_CONSTANTS.SESSION_ID_LENGTH);
      const now = performance.now();
      return {
        ...state,
        isPlaying: true,
        isPaused: false,
        currentZone: action.payload.zone,
        sessionId,
        sessionStartTime: now,
        sessionEvents: [],
        sessionTargets: [],
        ddaSnapshot: {
          ...state.ddaSnapshot,
          level: 0,
          spawnRateMultiplier: 1,
          speedMultiplier: 1,
          targetCount: zoneConfig.initialTargets,
          coolDownActive: false,
          coolDownRemainingMs: 0,
          grooveActive: false,
          grooveIntensity: 0,
          errorRate30s: 0,
          avgLatency30s: 0,
          streak: 0,
        },
        grooveStartTime: null,
        lastGrooveTime: null,
        stats: INITIAL_STATE.stats,
        ghostReplay: state.studentRecord?.zones.find(z => z.zone === action.payload.zone)?.ghostReplay || null,
      };
    }
    
    case 'PAUSE':
      return state.isPlaying ? { ...state, isPaused: true } : state;
    
    case 'RESUME':
      return state.isPaused ? { ...state, isPaused: false } : state;
    
    case 'END_SESSION': {
      const sessionDuration = performance.now() - state.sessionStartTime;
      const wpm = (state.stats.correctKeystrokes / 5) / (sessionDuration / 60000);
      const accuracy = state.stats.totalKeystrokes > 0 
        ? state.stats.correctKeystrokes / state.stats.totalKeystrokes 
        : 0;
      
      const keyEvents = state.sessionEvents.filter(e => e.type === 'keydown' && e.latencyMs !== undefined);
      const intervals: number[] = [];
      for (let i = 1; i < keyEvents.length; i++) {
        intervals.push(keyEvents[i].timestamp - keyEvents[i-1].timestamp);
      }
      const avgInterval = intervals.length > 0 ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 0;
      const intervalVariance = intervals.length > 0 
        ? intervals.reduce((sum, i) => sum + Math.pow(i - avgInterval, 2), 0) / intervals.length 
        : 0;
      const fluency = avgInterval > 0 ? Math.max(0, 1 - (Math.sqrt(intervalVariance) / avgInterval)) : 0;
      
      const finalStats = {
        wpm: Math.round(wpm),
        accuracy: Math.round(accuracy * 100) / 100,
        fluency: Math.round(fluency * 100) / 100,
        keysPerSecond: state.stats.totalKeystrokes / (sessionDuration / 1000),
        totalKeystrokes: state.stats.totalKeystrokes,
        correctKeystrokes: state.stats.correctKeystrokes,
        mouseDistancePx: state.stats.totalMouseDistance,
        mouseAvgVelocity: state.stats.mouseMoveCount > 0 ? state.stats.totalMouseDistance / state.stats.mouseMoveCount : 0,
      };
      
      let stars: 0 | 1 | 2 | 3 = 0;
      const thresholds = GAME_CONSTANTS.STAR_THRESHOLDS;
      if (finalStats.wpm >= thresholds[3].wpm && finalStats.accuracy >= thresholds[3].accuracy && finalStats.fluency >= thresholds[3].fluency) stars = 3;
      else if (finalStats.wpm >= thresholds[2].wpm && finalStats.accuracy >= thresholds[2].accuracy && finalStats.fluency >= thresholds[2].fluency) stars = 2;
      else if (finalStats.wpm >= thresholds[1].wpm && finalStats.accuracy >= thresholds[1].accuracy && finalStats.fluency >= thresholds[1].fluency) stars = 1;
      
      const updatedRecord = state.studentRecord ? {
        ...state.studentRecord,
        zones: state.studentRecord.zones.map(z => 
          z.zone === state.currentZone 
            ? { 
                ...z, 
                completed: action.payload.completed,
                stars: Math.max(z.stars, stars) as 0 | 1 | 2 | 3,
                bestWpm: Math.max(z.bestWpm, finalStats.wpm),
                bestAccuracy: Math.max(z.bestAccuracy, finalStats.accuracy),
                bestFluency: Math.max(z.bestFluency, finalStats.fluency),
                attempts: z.attempts + 1,
                totalPlayTimeMs: z.totalPlayTimeMs + sessionDuration,
                heatmap: computeKeyHeatmap(state.sessionEvents),
                fingerEfficiency: computeFingerEfficiency(state.sessionEvents, computeKeyHeatmap(state.sessionEvents)),
                ghostReplay: stars >= 2 ? state.sessionEvents : z.ghostReplay,
                completedAt: action.payload.completed ? Date.now() : z.completedAt,
                unlocks: Array.from(new Set([...z.unlocks, ...getZoneConfig(state.currentZone).unlocks.cosmetic])),
              }
            : z
        ),
        currentZone: action.payload.completed && state.currentZone < 5 ? (state.currentZone + 1) as ZoneId : state.currentZone,
        totalPlayTimeMs: state.studentRecord.totalPlayTimeMs + sessionDuration,
        totalSessions: state.studentRecord.totalSessions + 1,
        lastPlayedAt: Date.now(),
        globalHeatmap: computeKeyHeatmap(state.sessionEvents),
        globalFingerEfficiency: computeFingerEfficiency(state.sessionEvents, computeKeyHeatmap(state.sessionEvents)),
      } : state.studentRecord;
      
      const insights = updatedRecord ? generateCoachingInsights(updatedRecord) : [];
      
      const session: GameSession = {
        id: state.sessionId!,
        studentId: state.currentStudentId!,
        zone: state.currentZone,
        startedAt: state.sessionStartTime,
        endedAt: Date.now(),
        events: state.sessionEvents,
        finalStats,
        ddaHistory: [],
      };
      
      if (state.currentStudentId) {
        saveSession(session);
        if (updatedRecord) saveStudentRecord(updatedRecord);
        if (stars >= 2 && state.sessionEvents.length > 0) {
          saveGhostReplay(state.currentStudentId, state.currentZone, state.sessionEvents);
        }
      }
      
      return {
        ...state,
        isPlaying: false,
        isPaused: false,
        sessionEvents: [],
        sessionTargets: [],
        stats: INITIAL_STATE.stats,
        ddaSnapshot: INITIAL_STATE.ddaSnapshot,
        ghostReplay: null,
        studentRecord: updatedRecord,
        coachingInsights: insights,
        showCoaching: insights.length > 0,
      };
    }
    
    case 'RECORD_EVENT': {
      const newEvents = [...state.sessionEvents, action.payload].slice(-GAME_CONSTANTS.MAX_EVENTS_PER_SESSION);
      queueTelemetryEvent(action.payload);
      return { ...state, sessionEvents: newEvents };
    }
    
    case 'UPDATE_STATS':
      return { ...state, stats: { ...state.stats, ...action.payload } };
    
    case 'UPDATE_DDA':
      return { ...state, ddaSnapshot: action.payload };
    
    case 'SET_GROOVE':
      return { 
        ...state, 
        grooveStartTime: action.payload.active ? (state.grooveStartTime || action.payload.time) : null,
        lastGrooveTime: action.payload.active ? action.payload.time : state.lastGrooveTime,
      };
    
    case 'SET_GHOST_REPLAY':
      return { ...state, ghostReplay: action.payload };
    
    case 'TOGGLE_GHOST':
      return { ...state, showGhost: !state.showGhost };
    
    case 'TOGGLE_HUD':
      return { ...state, showHUD: !state.showHUD };
    
    case 'TOGGLE_HEATMAP':
      return { ...state, showHeatmap: !state.showHeatmap };
    
    case 'SET_COACHING_INSIGHTS':
      return { ...state, coachingInsights: action.payload };
    
    case 'UPDATE_SETTINGS': {
      const newSettings = { ...state.settings, ...action.payload };
      if (state.currentStudentId) {
        saveSettings(state.currentStudentId, newSettings);
      }
      return { ...state, settings: newSettings };
    }
    
    case 'SPAWN_TARGETS':
      return { ...state, sessionTargets: [...state.sessionTargets, ...action.payload] };
    
    case 'REMOVE_TARGET':
      return { ...state, sessionTargets: state.sessionTargets.filter(t => t.id !== action.payload) };
    
    case 'UPDATE_TARGET':
      return {
        ...state,
        sessionTargets: state.sessionTargets.map(t => 
          t.id === action.payload.id ? { ...t, ...action.payload.updates } : t
        ),
      };
    
    default:
      return state;
  }
}

interface GameEngineContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  initialize: (studentId: string) => Promise<void>;
  startZone: (zone: ZoneId) => void;
  pause: () => void;
  resume: () => void;
  endSession: (completed: boolean) => void;
  recordKeystroke: (code: KeyCode, correct: boolean, latencyMs: number, targetCode?: KeyCode, holdDurationMs?: number) => void;
  recordMouseEvent: (type: TelemetryEvent['type'], x: number, y: number, velocity?: number, pathDeviation?: number) => void;
  updateDDA: () => void;
  toggleGhost: () => void;
  toggleHUD: () => void;
  toggleHeatmap: () => void;
  updateSettings: (settings: Partial<GameSettings>) => void;
}

const GameEngineContext = createContext<GameEngineContextValue | null>(null);

export const useGameEngine = (): GameEngineContextValue => {
  const context = useContext(GameEngineContext);
  if (!context) throw new Error('useGameEngine must be used within GameEngineProvider');
  return context;
};

export function GameEngineProvider({ children, initialStudentId }: { children: ReactNode; initialStudentId?: string }) {
  const [state, dispatch] = useReducer(gameReducer, INITIAL_STATE);
  
  const initialize = useCallback(async (studentId: string) => {
    const record = await getStudentRecord(studentId);
    if (!record) {
      const newRecord: StudentTypingGameRecord = {
        studentId,
        studentName: undefined,
        zones: [1,2,3,4,5].map(z => ({
          zone: z as ZoneId,
          completed: false,
          stars: 0 as 0 | 1 | 2 | 3,
          bestWpm: 0,
          bestAccuracy: 0,
          bestFluency: 0,
          attempts: 0,
          totalPlayTimeMs: 0,
          heatmap: createEmptyHeatmap(),
          fingerEfficiency: createEmptyFingerEfficiency(),
          ghostReplay: [],
          unlocks: [],
        })),
        currentZone: 1,
        totalPlayTimeMs: 0,
        totalSessions: 0,
        lastPlayedAt: Date.now(),
        createdAt: Date.now(),
        globalHeatmap: createEmptyHeatmap(),
        globalFingerEfficiency: createEmptyFingerEfficiency(),
        achievements: [],
        settings: INITIAL_STATE.settings,
      };
      await saveStudentRecord(newRecord);
      dispatch({ type: 'INIT', payload: { studentId, record: newRecord } });
    } else {
      const settings = await getSettings(studentId);
      dispatch({ type: 'INIT', payload: { studentId, record: { ...record, settings: settings || record.settings } } });
    }
  }, []);
  
  useEffect(() => {
    if (initialStudentId) initialize(initialStudentId);
  }, [initialStudentId, initialize]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    const interval = setInterval(() => {
      dispatch({ type: 'UPDATE_DDA', payload: computeDDASnapshot(
        state.ddaSnapshot,
        calculateMetrics(state.sessionEvents),
        performance.now()
      ) });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.isPlaying, state.isPaused, state.ddaSnapshot, state.sessionEvents]);
  
  useEffect(() => {
    if (!state.isPlaying || state.isPaused) return;
    const interval = setInterval(() => {
      const metrics = calculateMetrics(state.sessionEvents);
      const { inGroove, intensity } = checkGrooveState(
        metrics, 
        state.ddaSnapshot.grooveActive, 
        state.lastGrooveTime || 0, 
        performance.now()
      );
      if (inGroove !== state.ddaSnapshot.grooveActive || intensity !== state.ddaSnapshot.grooveIntensity) {
        dispatch({ type: 'UPDATE_DDA', payload: computeDDASnapshot(
          state.ddaSnapshot,
          metrics,
          performance.now()
        ) });
        if (inGroove && !state.ddaSnapshot.grooveActive) {
          dispatch({ type: 'SET_GROOVE', payload: { active: true, time: performance.now() } });
        } else if (!inGroove && state.ddaSnapshot.grooveActive) {
          dispatch({ type: 'SET_GROOVE', payload: { active: false, time: performance.now() } });
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [state.isPlaying, state.isPaused, state.ddaSnapshot.grooveActive, state.ddaSnapshot.grooveIntensity, state.lastGrooveTime, state.sessionEvents]);
  
  const startZone = useCallback((zone: ZoneId) => {
    if (!checkZoneUnlocked(state.studentRecord!, zone)) return;
    dispatch({ type: 'START_ZONE', payload: { zone } });
  }, [state.studentRecord]);
  
  const pause = useCallback(() => dispatch({ type: 'PAUSE' }), []);
  const resume = useCallback(() => dispatch({ type: 'RESUME' }), []);
  const endSession = useCallback((completed: boolean) => dispatch({ type: 'END_SESSION', payload: { completed } }), []);
  
  const recordKeystroke = useCallback((
    code: KeyCode, 
    correct: boolean, 
    latencyMs: number, 
    targetCode?: KeyCode, 
    holdDurationMs?: number
  ) => {
    const event: TelemetryEvent = {
      id: uuidv4().slice(0, GAME_CONSTANTS.EVENT_ID_LENGTH),
      timestamp: performance.now(),
      sessionId: state.sessionId!,
      zone: state.currentZone,
      type: 'keydown',
      code,
      targetCode,
      correct,
      latencyMs,
      holdDurationMs,
      comboCount: state.stats.combo,
      errorRate30s: state.ddaSnapshot.errorRate30s,
      ddaLevel: state.ddaSnapshot.level,
    };
    dispatch({ type: 'RECORD_EVENT', payload: event });
    
    dispatch({ 
      type: 'UPDATE_STATS', 
      payload: { 
        totalKeystrokes: state.stats.totalKeystrokes + 1,
        correctKeystrokes: state.stats.correctKeystrokes + (correct ? 1 : 0),
        combo: correct ? state.stats.combo + 1 : 0,
        maxCombo: Math.max(state.stats.maxCombo, correct ? state.stats.combo + 1 : 0),
      } 
    });
  }, [state.sessionId, state.currentZone, state.stats, state.ddaSnapshot]);
  
  const recordMouseEvent = useCallback((
    type: TelemetryEvent['type'],
    x: number,
    y: number,
    velocity?: number,
    pathDeviation?: number
  ) => {
    if (!state.isPlaying) return;
    const event: TelemetryEvent = {
      id: uuidv4().slice(0, GAME_CONSTANTS.EVENT_ID_LENGTH),
      timestamp: performance.now(),
      sessionId: state.sessionId!,
      zone: state.currentZone,
      type,
      x,
      y,
      velocity,
      pathDeviation,
      comboCount: state.stats.combo,
      errorRate30s: state.ddaSnapshot.errorRate30s,
      ddaLevel: state.ddaSnapshot.level,
    };
    dispatch({ type: 'RECORD_EVENT', payload: event });
    
    if (type === 'mousemove' && velocity !== undefined) {
      dispatch({
        type: 'UPDATE_STATS',
        payload: {
          totalMouseDistance: state.stats.totalMouseDistance + velocity * GAME_CONSTANTS.PHYSICS_STEP_MS,
          mouseMoveCount: state.stats.mouseMoveCount + 1,
        },
      });
    }
  }, [state.isPlaying, state.sessionId, state.currentZone, state.stats, state.ddaSnapshot]);
  
  const updateDDA = useCallback(() => {
    const metrics = calculateMetrics(state.sessionEvents);
    const newSnapshot = computeDDASnapshot(state.ddaSnapshot, metrics, performance.now());
    dispatch({ type: 'UPDATE_DDA', payload: newSnapshot });
  }, [state.ddaSnapshot, state.sessionEvents]);
  
  const toggleGhost = useCallback(() => dispatch({ type: 'TOGGLE_GHOST' }), []);
  const toggleHUD = useCallback(() => dispatch({ type: 'TOGGLE_HUD' }), []);
  const toggleHeatmap = useCallback(() => dispatch({ type: 'TOGGLE_HEATMAP' }), []);
  const updateSettings = useCallback((settings: Partial<GameSettings>) => dispatch({ type: 'UPDATE_SETTINGS', payload: settings }), []);
  
  const value = useMemo(() => ({
    state,
    dispatch,
    initialize,
    startZone,
    pause,
    resume,
    endSession,
    recordKeystroke,
    recordMouseEvent,
    updateDDA,
    toggleGhost,
    toggleHUD,
    toggleHeatmap,
    updateSettings,
  }), [
    state, initialize, startZone, pause, resume, endSession,
    recordKeystroke, recordMouseEvent, updateDDA,
    toggleGhost, toggleHUD, toggleHeatmap, updateSettings,
  ]);
  
  return (
    <GameEngineContext.Provider value={value}>
      {children}
    </GameEngineContext.Provider>
  );
}

export { useTargetQueue } from './TelemetryEngine';