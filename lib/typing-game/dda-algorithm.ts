import type { DDASnapshot, TelemetryEvent } from './types';

export const DDA_CONFIG = {
  WINDOW_MS: 30000,
  MIN_EVENTS_FOR_DDA: 20,
  MIN_LEVEL: 0,
  MAX_LEVEL: 10,
  LEVEL_UP_ERROR_THRESHOLD: 0.05,
  LEVEL_DOWN_ERROR_THRESHOLD: 0.25,
  LEVEL_UP_LATENCY_THRESHOLD: 300,
  LEVEL_DOWN_LATENCY_THRESHOLD: 800,
  COOLDOWN_ERROR_THRESHOLD: 0.4,
  COOLDOWN_MIN_DURATION_MS: 15000,
  COOLDOWN_MAX_DURATION_MS: 45000,
  GROOVE_MIN_STREAK: 15,
  GROOVE_MAX_LATENCY: 250,
  GROOVE_MAX_ERROR_RATE: 0.02,
  GROOVE_DECAY_MS: 5000,
  BASE_SPAWN_RATE: 2.0,
  BASE_SPEED: 1.0,
  SPAWN_RATE_PER_LEVEL: 0.15,
  SPEED_PER_LEVEL: 0.12,
  GROOVE_SPEED_BOOST: 1.5,
  GROOVE_SPAWN_BOOST: 1.3,
} as const;

export interface DDAMetrics {
  errorRate: number;
  avgLatencyMs: number;
  streak: number;
  eventsInWindow: number;
  timeInWindowMs: number;
}

export function calculateMetrics(
  events: TelemetryEvent[], 
  windowMs: number = DDA_CONFIG.WINDOW_MS
): DDAMetrics {
  const now = events[events.length - 1]?.timestamp || 0;
  const windowStart = now - windowMs;
  
  const windowEvents = events.filter(e => e.timestamp >= windowStart);
  const keyEvents = windowEvents.filter(e => e.type === 'keydown');
  
  if (keyEvents.length < DDA_CONFIG.MIN_EVENTS_FOR_DDA) {
    return {
      errorRate: 0,
      avgLatencyMs: 0,
      streak: 0,
      eventsInWindow: keyEvents.length,
      timeInWindowMs: windowMs,
    };
  }
  
  const correctEvents = keyEvents.filter(e => e.correct === true);
  const errorRate = 1 - (correctEvents.length / keyEvents.length);
  
  const latencies = keyEvents
    .filter(e => e.latencyMs !== undefined)
    .map(e => e.latencyMs!);
  const avgLatencyMs = latencies.length > 0 
    ? latencies.reduce((a, b) => a + b, 0) / latencies.length 
    : 0;
  
  let streak = 0;
  for (let i = keyEvents.length - 1; i >= 0; i--) {
    if (keyEvents[i].correct === true) streak++;
    else break;
  }
  
  return {
    errorRate,
    avgLatencyMs,
    streak,
    eventsInWindow: keyEvents.length,
    timeInWindowMs: now - windowStart,
  };
}

export function calculateDDALevel(
  currentLevel: number,
  metrics: DDAMetrics,
  inCoolDown: boolean
): number {
  if (inCoolDown) return currentLevel;
  
  let newLevel = currentLevel;
  
  if (metrics.errorRate < DDA_CONFIG.LEVEL_UP_ERROR_THRESHOLD && 
      metrics.avgLatencyMs < DDA_CONFIG.LEVEL_UP_LATENCY_THRESHOLD &&
      metrics.eventsInWindow >= DDA_CONFIG.MIN_EVENTS_FOR_DDA) {
    newLevel = Math.min(currentLevel + 1, DDA_CONFIG.MAX_LEVEL);
  }
  else if (metrics.errorRate > DDA_CONFIG.LEVEL_DOWN_ERROR_THRESHOLD ||
           metrics.avgLatencyMs > DDA_CONFIG.LEVEL_DOWN_LATENCY_THRESHOLD) {
    newLevel = Math.max(currentLevel - 1, DDA_CONFIG.MIN_LEVEL);
  }
  
  return newLevel;
}

export function checkCoolDownTrigger(metrics: DDAMetrics): boolean {
  return metrics.errorRate > DDA_CONFIG.COOLDOWN_ERROR_THRESHOLD && 
         metrics.eventsInWindow >= DDA_CONFIG.MIN_EVENTS_FOR_DDA;
}

export function calculateCoolDownDuration(metrics: DDAMetrics): number {
  const severity = Math.min(metrics.errorRate / DDA_CONFIG.COOLDOWN_ERROR_THRESHOLD, 2.0);
  const duration = DDA_CONFIG.COOLDOWN_MIN_DURATION_MS + 
    (DDA_CONFIG.COOLDOWN_MAX_DURATION_MS - DDA_CONFIG.COOLDOWN_MIN_DURATION_MS) * (severity - 1);
  return Math.round(duration);
}

export function checkGrooveState(
  metrics: DDAMetrics,
  wasInGroove: boolean,
  lastGrooveTime: number,
  now: number
): { inGroove: boolean; intensity: number } {
  const grooveConditionsMet = 
    metrics.streak >= DDA_CONFIG.GROOVE_MIN_STREAK &&
    metrics.avgLatencyMs < DDA_CONFIG.GROOVE_MAX_LATENCY &&
    metrics.errorRate < DDA_CONFIG.GROOVE_MAX_ERROR_RATE &&
    metrics.eventsInWindow >= DDA_CONFIG.MIN_EVENTS_FOR_DDA;
  
  if (grooveConditionsMet) {
    return { inGroove: true, intensity: 1.0 };
  }
  
  if (wasInGroove) {
    const timeSinceGroove = now - lastGrooveTime;
    if (timeSinceGroove < DDA_CONFIG.GROOVE_DECAY_MS) {
      const intensity = 1 - (timeSinceGroove / DDA_CONFIG.GROOVE_DECAY_MS);
      return { inGroove: true, intensity: Math.max(0, intensity) };
    }
  }
  
  return { inGroove: false, intensity: 0 };
}

export function computeDDASnapshot(
  currentSnapshot: DDASnapshot,
  metrics: DDAMetrics,
  now: number
): DDASnapshot & { lastUpdateTime: number; lastGrooveTime: number } {
  const newLevel = calculateDDALevel(currentSnapshot.level, metrics, currentSnapshot.coolDownActive);
  
  let coolDownActive = currentSnapshot.coolDownActive;
  let coolDownRemaining = currentSnapshot.coolDownRemainingMs;
  const lastUpdateTime = (currentSnapshot as any).lastUpdateTime || now;
  
  if (coolDownActive) {
    coolDownRemaining = Math.max(0, currentSnapshot.coolDownRemainingMs - (now - lastUpdateTime));
    if (coolDownRemaining <= 0) coolDownActive = false;
  } else if (checkCoolDownTrigger(metrics)) {
    coolDownActive = true;
    coolDownRemaining = calculateCoolDownDuration(metrics);
  }
  
  const lastGrooveTime = (currentSnapshot as any).lastGrooveTime || 0;
  const { inGroove, intensity } = checkGrooveState(
    metrics, 
    currentSnapshot.grooveActive, 
    lastGrooveTime,
    now
  );
  
  const newLastGrooveTime = inGroove && !currentSnapshot.grooveActive ? now : lastGrooveTime;
  
  const baseSpawnRate = DDA_CONFIG.BASE_SPAWN_RATE * (1 + newLevel * DDA_CONFIG.SPAWN_RATE_PER_LEVEL);
  const baseSpeed = DDA_CONFIG.BASE_SPEED * (1 + newLevel * DDA_CONFIG.SPEED_PER_LEVEL);
  
  const spawnRateMultiplier = coolDownActive ? 0.3 : 
    (inGroove ? baseSpawnRate * DDA_CONFIG.GROOVE_SPAWN_BOOST : baseSpawnRate);
  
  const speedMultiplier = coolDownActive ? 0.5 :
    (inGroove ? baseSpeed * DDA_CONFIG.GROOVE_SPEED_BOOST : baseSpeed);
  
  const targetCount = Math.max(3, Math.min(15, Math.round(spawnRateMultiplier * 3)));
  
  return {
    level: newLevel,
    spawnRateMultiplier,
    speedMultiplier,
    targetCount,
    coolDownActive,
    coolDownRemainingMs: coolDownRemaining,
    grooveActive: inGroove,
    grooveIntensity: intensity,
    errorRate30s: metrics.errorRate,
    avgLatency30s: metrics.avgLatencyMs,
    streak: metrics.streak,
    lastUpdateTime: now,
    lastGrooveTime: newLastGrooveTime,
  };
}

export const ZONE_DDA_OVERRIDES: Record<number, Record<string, number | string | boolean>> = {
  1: { BASE_SPAWN_RATE: 1.0, BASE_SPEED: 0.8, LEVEL_UP_ERROR_THRESHOLD: 0.1, LEVEL_DOWN_ERROR_THRESHOLD: 0.35 },
  2: {},
  3: { LEVEL_UP_ERROR_THRESHOLD: 0.03, LEVEL_DOWN_ERROR_THRESHOLD: 0.2, GROOVE_MIN_STREAK: 10 },
  4: { BASE_SPAWN_RATE: 1.5, BASE_SPEED: 1.2 },
  5: { BASE_SPAWN_RATE: 2.5, BASE_SPEED: 1.3, LEVEL_UP_ERROR_THRESHOLD: 0.02, LEVEL_DOWN_ERROR_THRESHOLD: 0.15, GROOVE_MIN_STREAK: 20 },
};

export function getZoneDDAConfig(zone: number): typeof DDA_CONFIG {
  return { ...DDA_CONFIG, ...ZONE_DDA_OVERRIDES[zone] };
}