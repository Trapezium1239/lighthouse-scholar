// ============================================
// PHYSICAL KEYBOARD LAYOUT (101/102 KEY)
// ============================================

export type KeyCode = 
  | 'Escape' | 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F7' | 'F8' | 'F9' | 'F10' | 'F11' | 'F12'
  | 'Backquote' | 'Digit1' | 'Digit2' | 'Digit3' | 'Digit4' | 'Digit5' | 'Digit6' | 'Digit7' | 'Digit8' | 'Digit9' | 'Digit0' | 'Minus' | 'Equal' | 'Backspace'
  | 'Tab' | 'KeyQ' | 'KeyW' | 'KeyE' | 'KeyR' | 'KeyT' | 'KeyY' | 'KeyU' | 'KeyI' | 'KeyO' | 'KeyP' | 'BracketLeft' | 'BracketRight' | 'Backslash'
  | 'CapsLock' | 'KeyA' | 'KeyS' | 'KeyD' | 'KeyF' | 'KeyG' | 'KeyH' | 'KeyJ' | 'KeyK' | 'KeyL' | 'Semicolon' | 'Quote' | 'Enter'
  | 'ShiftLeft' | 'KeyZ' | 'KeyX' | 'KeyC' | 'KeyV' | 'KeyB' | 'KeyN' | 'KeyM' | 'Comma' | 'Period' | 'Slash' | 'ShiftRight'
  | 'ControlLeft' | 'MetaLeft' | 'AltLeft' | 'Space' | 'AltRight' | 'MetaRight' | 'ContextMenu' | 'ControlRight'
  | 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'
  | 'Insert' | 'Home' | 'PageUp' | 'Delete' | 'End' | 'PageDown'
  | 'NumLock' | 'NumpadDivide' | 'NumpadMultiply' | 'NumpadSubtract'
  | 'Numpad7' | 'Numpad8' | 'Numpad9' | 'NumpadAdd'
  | 'Numpad4' | 'Numpad5' | 'Numpad6'
  | 'Numpad1' | 'Numpad2' | 'Numpad3' | 'NumpadEnter'
  | 'Numpad0' | 'NumpadDecimal';

export type FingerId = 
  | 'L5' | 'L4' | 'L3' | 'L2' | 'L1'
  | 'R1' | 'R2' | 'R3' | 'R4' | 'R5';

export type ZoneId = 1 | 2 | 3 | 4 | 5;

export type TelemetryEventType = 
  | 'keydown' | 'keyup' 
  | 'mousedown' | 'mouseup' | 'mousemove' | 'dragstart' | 'drag' | 'dragend'
  | 'zone_enter' | 'zone_complete' | 'zone_fail'
  | 'dda_adjust' | 'cool_down_trigger' | 'groove_achieved' | 'groove_lost';

export interface KeyPosition {
  code: KeyCode;
  display: string;
  x: number;
  y: number;
  width: number;
  height: number;
  finger: FingerId;
  zone: ZoneId;
  isModifier: boolean;
  isFringe: boolean;
  musicalNote?: string;
  audioCategory: 'bass' | 'hihat' | 'lead' | 'sfx' | 'none';
}

export interface TelemetryEvent {
  id: string;
  timestamp: number;
  sessionId: string;
  zone: ZoneId;
  type: TelemetryEventType;
  code?: KeyCode;
  key?: string;
  targetCode?: KeyCode;
  correct?: boolean;
  latencyMs?: number;
  holdDurationMs?: number;
  x?: number;
  y?: number;
  velocity?: number;
  pathDeviation?: number;
  comboCount?: number;
  errorRate30s?: number;
  ddaLevel?: number;
}

// ============================================
// AGGREGATED ANALYTICS
// ============================================

export interface KeyHeatmapEntry {
  code: KeyCode;
  totalHits: number;
  totalMisses: number;
  totalLatencyMs: number;
  avgLatencyMs: number;
  maxLatencyMs: number;
  minLatencyMs: number;
  lastAttemptAt: number;
  masteryLevel: 'mastered' | 'developing' | 'needs_focus';
}

export type KeyHeatmap = Record<KeyCode, KeyHeatmapEntry>;

export interface FingerEfficiency {
  finger: FingerId;
  assignedKeys: KeyCode[];
  totalKeystrokes: number;
  correctKeystrokes: number;
  accuracy: number;
  avgLatencyMs: number;
  loadPercentage: number;
  fatigueScore: number;
  weaknessFlags: string[];
}

export interface ZoneProgress {
  zone: ZoneId;
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestWpm: number;
  bestAccuracy: number;
  bestFluency: number;
  attempts: number;
  totalPlayTimeMs: number;
  heatmap: KeyHeatmap;
  fingerEfficiency: FingerEfficiency[];
  ghostReplay: TelemetryEvent[];
  completedAt?: number;
  unlocks: string[];
}

export interface StudentTypingGameRecord {
  studentId: string;
  studentName?: string;
  zones: ZoneProgress[];
  currentZone: ZoneId;
  totalPlayTimeMs: number;
  totalSessions: number;
  lastPlayedAt: number;
  createdAt: number;
  globalHeatmap: KeyHeatmap;
  globalFingerEfficiency: FingerEfficiency[];
  achievements: Achievement[];
  settings: GameSettings;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number;
  zone?: ZoneId;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  showGhostRacer: boolean;
  showHUD: boolean;
  colorBlindMode: boolean;
  reducedMotion: boolean;
  keySoundEnabled: boolean;
}

export interface CoachingInsight {
  id: string;
  type: 'strength' | 'weakness' | 'pattern' | 'milestone' | 'recommendation';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionableDrill?: {
    name: string;
    description: string;
    targetKeys: KeyCode[];
    targetFingers: FingerId[];
    durationMinutes: number;
  };
  relatedKeys: KeyCode[];
  relatedFingers: FingerId[];
  generatedAt: number;
}

export interface DDASnapshot {
  level: number;
  spawnRateMultiplier: number;
  speedMultiplier: number;
  targetCount: number;
  coolDownActive: boolean;
  coolDownRemainingMs: number;
  grooveActive: boolean;
  grooveIntensity: number;
  errorRate30s: number;
  avgLatency30s: number;
  streak: number;
}

export interface GameSession {
  id: string;
  studentId: string;
  zone: ZoneId;
  startedAt: number;
  endedAt?: number;
  events: TelemetryEvent[];
  finalStats: {
    wpm: number;
    accuracy: number;
    fluency: number;
    keysPerSecond: number;
    totalKeystrokes: number;
    correctKeystrokes: number;
    mouseDistancePx: number;
    mouseAvgVelocity: number;
  };
  ddaHistory: DDASnapshot[];
}

// GameEngine state types
export interface Target {
  id: string;
  code: KeyCode;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spawnTime: number;
  mustHitBy: number;
  isModifierCombo: boolean;
  modifierKeys?: KeyCode[];
  progress: number;
  zone: ZoneId;
  type: 'key' | 'mouse_path' | 'mouse_drag' | 'mouse_click' | 'mouse_hover';
  mousePath?: { x: number; y: number }[];
  dragTarget?: { x: number; y: number };
}