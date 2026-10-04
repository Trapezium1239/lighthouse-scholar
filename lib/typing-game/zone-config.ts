import type { ZoneId, KeyCode } from './types';
import { KEY_LAYOUT } from './key-map';

export interface MouseTaskConfig {
  type: 'path_follow' | 'drag_drop' | 'click_sequence' | 'hover_hold';
  targetCount: number;
  difficulty: 1 | 2 | 3;
  pathComplexity?: 'simple' | 'curved' | 'complex';
  dragDistance?: number;
  clickTargets?: number;
  holdDurationMs?: number;
}

export interface ZoneConfig {
  id: ZoneId;
  name: string;
  description: string;
  shortName: string;
  color: string;
  bgColor: string;
  unlockRequirement: {
    prevZoneCompleted?: boolean;
    minWpm?: number;
    minAccuracy?: number;
  };
  durationMs: number;
  targetWpm: number;
  targetAccuracy: number;
  targetFluency: number;
  initialTargets: number;
  maxTargets: number;
  spawnArea: { x: [number, number]; y: [number, number] };
  primaryKeys: KeyCode[];
  secondaryKeys: KeyCode[];
  forbiddenKeys: KeyCode[];
  mouseEnabled: boolean;
  mouseTasks?: MouseTaskConfig[];
  musicStems: string[];
  keySoundMapping: Record<KeyCode, string>;
  particleTheme: 'asteroid' | 'debris' | 'energy' | 'data' | 'circuit';
  backgroundLayers: string[];
  ddaOverrides: Record<string, number>;
  unlocks: {
    cosmetic: string[];
    zones: ZoneId[];
    features: string[];
  };
}

export const ZONE_CONFIGS: Record<ZoneId, ZoneConfig> = {
  1: {
    id: 1,
    name: 'Mouse Academy',
    shortName: 'Mouse',
    description: 'Master cursor control, clicking, and drag-and-drop to load cargo onto your ship.',
    color: '#00D4FF',
    bgColor: 'linear-gradient(180deg, #0a0f1a 0%, #1a2a3a 100%)',
    unlockRequirement: {},
    durationMs: 120000,
    targetWpm: 0,
    targetAccuracy: 0.9,
    targetFluency: 0.8,
    initialTargets: 3,
    maxTargets: 8,
    spawnArea: { x: [0.1, 0.9], y: [0.15, 0.85] },
    primaryKeys: [],
    secondaryKeys: [],
    forbiddenKeys: [],
    mouseEnabled: true,
    mouseTasks: [
      { type: 'path_follow', targetCount: 5, difficulty: 1, pathComplexity: 'simple' },
      { type: 'click_sequence', targetCount: 10, difficulty: 1, clickTargets: 10 },
      { type: 'drag_drop', targetCount: 6, difficulty: 2, dragDistance: 0.4 },
      { type: 'path_follow', targetCount: 4, difficulty: 2, pathComplexity: 'curved' },
      { type: 'hover_hold', targetCount: 3, difficulty: 1, holdDurationMs: 1500 },
      { type: 'drag_drop', targetCount: 4, difficulty: 3, dragDistance: 0.6, pathComplexity: 'complex' },
    ],
    musicStems: ['ambience', 'bass'],
    keySoundMapping: {} as Record<KeyCode, string>,
    particleTheme: 'debris',
    backgroundLayers: ['stars-bg', 'nebula-mid', 'station-fg'],
    ddaOverrides: { BASE_SPAWN_RATE: 1.0, BASE_SPEED: 0.8 },
    unlocks: {
      cosmetic: ['courier-skin-classic', 'trail-basic-cyan'],
      zones: [2],
      features: ['ghost-racer', 'heatmap-view'],
    },
  },
  
  2: {
    id: 2,
    name: 'Alpha Asteroid Belt',
    shortName: 'Alpha',
    description: 'Blast incoming asteroids by typing home-row and letter keys. Build speed and accuracy.',
    color: '#FFD700',
    bgColor: 'linear-gradient(180deg, #1a1505 0%, #2a2510 100%)',
    unlockRequirement: { prevZoneCompleted: true },
    durationMs: 180000,
    targetWpm: 25,
    targetAccuracy: 0.9,
    targetFluency: 0.75,
    initialTargets: 4,
    maxTargets: 12,
    spawnArea: { x: [0.15, 0.85], y: [0.05, 0.4] },
    primaryKeys: KEY_LAYOUT
      .filter(k => k.zone === 2 && !k.isModifier)
      .map(k => k.code),
    secondaryKeys: ['ShiftLeft', 'ShiftRight'],
    forbiddenKeys: [],
    mouseEnabled: false,
    musicStems: ['ambience', 'bass', 'hihat'],
    keySoundMapping: Object.fromEntries(
      KEY_LAYOUT.filter(k => k.zone === 2).map(k => [k.code, k.audioCategory])
    ) as Record<KeyCode, string>,
    particleTheme: 'asteroid',
    backgroundLayers: ['stars-bg', 'asteroid-field-mid', 'ship-fg'],
    ddaOverrides: {},
    unlocks: {
      cosmetic: ['courier-skin-gold', 'trail-gold-particles', 'asteroid-skin-crystalline'],
      zones: [3],
      features: ['finger-efficiency-view', 'wpm-tracker'],
    },
  },
  
  3: {
    id: 3,
    name: 'Zero-G Spacewalk',
    shortName: 'Zero-G',
    description: 'Repair hull breaches by holding modifiers and stretching to fringe keys. Precision over speed.',
    color: '#FF6B35',
    bgColor: 'linear-gradient(180deg, #1a0a05 0%, #2a1508 100%)',
    unlockRequirement: { prevZoneCompleted: true, minWpm: 20, minAccuracy: 0.88 },
    durationMs: 240000,
    targetWpm: 18,
    targetAccuracy: 0.92,
    targetFluency: 0.7,
    initialTargets: 3,
    maxTargets: 10,
    spawnArea: { x: [0.1, 0.9], y: [0.2, 0.8] },
    primaryKeys: KEY_LAYOUT
      .filter(k => k.zone === 3 || (k.zone === 2 && k.isFringe))
      .map(k => k.code),
    secondaryKeys: ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'],
    forbiddenKeys: [],
    mouseEnabled: false,
    musicStems: ['ambience', 'bass', 'lead'],
    keySoundMapping: Object.fromEntries(
      KEY_LAYOUT.filter(k => k.zone === 3 || (k.zone === 2 && k.isFringe)).map(k => [k.code, k.audioCategory])
    ) as Record<KeyCode, string>,
    particleTheme: 'energy',
    backgroundLayers: ['stars-bg', 'hull-mid', 'earth-fg', 'tether-line'],
    ddaOverrides: { LEVEL_UP_ERROR_THRESHOLD: 0.03, LEVEL_DOWN_ERROR_THRESHOLD: 0.2 },
    unlocks: {
      cosmetic: ['courier-skin-eva', 'trail-energy-ribbon', 'helmet-visor-hud'],
      zones: [4],
      features: ['modifier-heatmap', 'combo-counter'],
    },
  },
  
  4: {
    id: 4,
    name: 'Numeric Trench',
    shortName: 'Numeric',
    description: 'Navigate asteroid mazes with arrows while entering security codes on the numpad.',
    color: '#00FF88',
    bgColor: 'linear-gradient(180deg, #051a0a 0%, #0a2a15 100%)',
    unlockRequirement: { prevZoneCompleted: true, minWpm: 15, minAccuracy: 0.9 },
    durationMs: 180000,
    targetWpm: 30,
    targetAccuracy: 0.95,
    targetFluency: 0.8,
    initialTargets: 2,
    maxTargets: 8,
    spawnArea: { x: [0.2, 0.8], y: [0.1, 0.9] },
    primaryKeys: [
      'Numpad0','Numpad1','Numpad2','Numpad3','Numpad4',
      'Numpad5','Numpad6','Numpad7','Numpad8','Numpad9',
      'NumpadDecimal','NumpadEnter','NumpadAdd','NumpadSubtract',
      'NumpadMultiply','NumpadDivide',
      'ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
    ],
    secondaryKeys: ['NumLock'],
    forbiddenKeys: [],
    mouseEnabled: false,
    musicStems: ['ambience', 'drums', 'bass'],
    keySoundMapping: Object.fromEntries([
      ...['Numpad0','Numpad1','Numpad2','Numpad3','Numpad4','Numpad5','Numpad6','Numpad7','Numpad8','Numpad9'].map(k => [k, 'hihat'] as const),
      ...['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].map(k => [k, 'lead'] as const),
      ['NumpadEnter', 'sfx'],
      ['NumpadAdd', 'sfx'],
    ]) as Record<KeyCode, string>,
    particleTheme: 'data',
    backgroundLayers: ['stars-bg', 'trench-walls-mid', 'gate-fg', 'hud-overlay'],
    ddaOverrides: { BASE_SPAWN_RATE: 1.5, BASE_SPEED: 1.2 },
    unlocks: {
      cosmetic: ['courier-skin-trench', 'trail-data-stream', 'keypad-skin-holographic'],
      zones: [5],
      features: ['navigation-heatmap', 'code-entry-analyzer'],
    },
  },
  
  5: {
    id: 5,
    name: 'Boss Grid: The Great System Restore',
    shortName: 'Boss Grid',
    description: 'Full integration: drag motherboard components while typing complex strings with punctuation.',
    color: '#FF006E',
    bgColor: 'linear-gradient(180deg, #1a0510 0%, #2a081a 100%)',
    unlockRequirement: { prevZoneCompleted: true, minWpm: 25, minAccuracy: 0.92 },
    durationMs: 300000,
    targetWpm: 35,
    targetAccuracy: 0.9,
    targetFluency: 0.75,
    initialTargets: 5,
    maxTargets: 15,
    spawnArea: { x: [0.1, 0.9], y: [0.1, 0.9] },
    primaryKeys: KEY_LAYOUT
      .filter(k => !k.isModifier || k.code === 'Space')
      .map(k => k.code),
    secondaryKeys: ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight'],
    forbiddenKeys: [],
    mouseEnabled: true,
    mouseTasks: [
      { type: 'drag_drop', targetCount: 8, difficulty: 3, dragDistance: 0.5, pathComplexity: 'complex' },
      { type: 'path_follow', targetCount: 3, difficulty: 3, pathComplexity: 'complex' },
    ],
    musicStems: ['ambience', 'bass', 'drums', 'lead'],
    keySoundMapping: Object.fromEntries(
      KEY_LAYOUT.map(k => [k.code, k.audioCategory])
    ) as Record<KeyCode, string>,
    particleTheme: 'circuit',
    backgroundLayers: ['stars-bg', 'motherboard-mid', 'energy-core-fg', 'system-restore-overlay'],
    ddaOverrides: { BASE_SPAWN_RATE: 2.5, BASE_SPEED: 1.3, LEVEL_UP_ERROR_THRESHOLD: 0.02 },
    unlocks: {
      cosmetic: ['courier-skin-legendary', 'trail-rainbow', 'ship-skin-prime', 'title-cyber-courier'],
      zones: [],
      features: ['full-replay', 'master-heatmap', 'certificate-generation', 'speedrun-mode'],
    },
  },
};

export function getZoneConfig(zone: ZoneId): ZoneConfig {
  return ZONE_CONFIGS[zone];
}

export function getPrimaryKeysForZone(zone: ZoneId): KeyCode[] {
  return ZONE_CONFIGS[zone].primaryKeys;
}

export function isKeyValidForZone(code: KeyCode, zone: ZoneId): boolean {
  const config = ZONE_CONFIGS[zone];
  return config.primaryKeys.includes(code) || config.secondaryKeys.includes(code);
}

export function getZoneProgressRequirements(zone: ZoneId): ZoneConfig['unlockRequirement'] {
  return ZONE_CONFIGS[zone].unlockRequirement;
}

export function checkZoneUnlocked(studentRecord: { zones: Array<{zone: ZoneId; completed: boolean; bestWpm: number; bestAccuracy: number}> }, zone: ZoneId): boolean {
  if (zone === 1) return true;
  const req = getZoneProgressRequirements(zone);
  if (req.prevZoneCompleted) {
    const prevZone = studentRecord.zones.find(z => z.zone === zone - 1);
    if (!prevZone?.completed) return false;
  }
  if (req.minWpm) {
    const prevZone = studentRecord.zones.find(z => z.zone === zone - 1);
    if (!prevZone || prevZone.bestWpm < req.minWpm) return false;
  }
  if (req.minAccuracy) {
    const prevZone = studentRecord.zones.find(z => z.zone === zone - 1);
    if (!prevZone || prevZone.bestAccuracy < req.minAccuracy) return false;
  }
  return true;
}