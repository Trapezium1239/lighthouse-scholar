import type { TelemetryEvent, KeyHeatmap, KeyHeatmapEntry, FingerEfficiency, FingerId, KeyCode } from './types';
import { KEY_LAYOUT, getFingerForKey, createEmptyHeatmap, createEmptyFingerEfficiency } from './key-map';

const MASTERY_THRESHOLDS = {
  mastered: { maxAvgLatency: 300, minAccuracy: 0.9, minHits: 10 },
  developing: { maxAvgLatency: 600, minAccuracy: 0.7, minHits: 5 },
};

export function computeKeyHeatmap(
  events: TelemetryEvent[],
  keyFilter?: KeyCode[]
): KeyHeatmap {
  const heatmap = createEmptyHeatmap();
  const relevantKeys = keyFilter || KEY_LAYOUT.map(k => k.code);
  
  const aggregates: Record<KeyCode, { hits: number; misses: number; latencies: number[]; lastAt: number }> = {} as Record<KeyCode, { hits: number; misses: number; latencies: number[]; lastAt: number }>;
  
  for (const code of relevantKeys) {
    aggregates[code] = { hits: 0, misses: 0, latencies: [], lastAt: 0 };
  }
  
  for (const event of events) {
    if (!event.code || !aggregates[event.code]) continue;
    if (event.type !== 'keydown') continue;
    
    const agg = aggregates[event.code];
    agg.lastAt = Math.max(agg.lastAt, event.timestamp);
    
    if (event.correct === true) {
      agg.hits++;
      if (event.latencyMs !== undefined) {
        agg.latencies.push(event.latencyMs);
      }
    } else if (event.correct === false) {
      agg.misses++;
    }
  }
  
  for (const code of relevantKeys) {
    const agg = aggregates[code];
    const total = agg.hits + agg.misses;
    const accuracy = total > 0 ? agg.hits / total : 0;
    const avgLatency = agg.latencies.length > 0 
      ? agg.latencies.reduce((a, b) => a + b, 0) / agg.latencies.length 
      : 0;
    const maxLatency = agg.latencies.length > 0 ? Math.max(...agg.latencies) : 0;
    const minLatency = agg.latencies.length > 0 ? Math.min(...agg.latencies) : Infinity;
    
    let masteryLevel: KeyHeatmapEntry['masteryLevel'] = 'needs_focus';
    if (total >= MASTERY_THRESHOLDS.mastered.minHits && 
        avgLatency <= MASTERY_THRESHOLDS.mastered.maxAvgLatency && 
        accuracy >= MASTERY_THRESHOLDS.mastered.minAccuracy) {
      masteryLevel = 'mastered';
    } else if (total >= MASTERY_THRESHOLDS.developing.minHits && 
               avgLatency <= MASTERY_THRESHOLDS.developing.maxAvgLatency && 
               accuracy >= MASTERY_THRESHOLDS.developing.minAccuracy) {
      masteryLevel = 'developing';
    }
    
    heatmap[code] = {
      code,
      totalHits: agg.hits,
      totalMisses: agg.misses,
      totalLatencyMs: agg.latencies.reduce((a, b) => a + b, 0),
      avgLatencyMs: avgLatency,
      maxLatencyMs: maxLatency,
      minLatencyMs: minLatency === Infinity ? 0 : minLatency,
      lastAttemptAt: agg.lastAt,
      masteryLevel,
    };
  }
  
  return heatmap;
}

export function computeFingerEfficiency(
  events: TelemetryEvent[],
  heatmap: KeyHeatmap
): FingerEfficiency[] {
  const fingerStats: Record<FingerId, { 
    keystrokes: number; 
    correct: number; 
    latencies: number[];
    keys: KeyCode[];
  }> = {
    'L5': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'L4': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'L3': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'L2': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'L1': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'R1': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'R2': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'R3': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'R4': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
    'R5': { keystrokes: 0, correct: 0, latencies: [], keys: [] },
  };
  
  for (const finger of Object.keys(fingerStats) as FingerId[]) {
    fingerStats[finger].keys = KEY_LAYOUT
      .filter(k => k.finger === finger)
      .map(k => k.code);
  }
  
  for (const event of events) {
    if (event.type !== 'keydown' || !event.code) continue;
    const finger = getFingerForKey(event.code);
    const stat = fingerStats[finger];
    stat.keystrokes++;
    if (event.correct === true) {
      stat.correct++;
      if (event.latencyMs !== undefined) stat.latencies.push(event.latencyMs);
    }
  }
  
  const totalKeystrokes = Object.values(fingerStats).reduce((sum, s) => sum + s.keystrokes, 0);
  
  const results: FingerEfficiency[] = [];
  for (const finger of Object.keys(fingerStats) as FingerId[]) {
    const stat = fingerStats[finger];
    const accuracy = stat.keystrokes > 0 ? stat.correct / stat.keystrokes : 0;
    const avgLatency = stat.latencies.length > 0
      ? stat.latencies.reduce((a, b) => a + b, 0) / stat.latencies.length
      : 0;
    const loadPercentage = totalKeystrokes > 0 ? stat.keystrokes / totalKeystrokes : 0;
    
    const recentEvents = events
      .filter(e => e.type === 'keydown' && getFingerForKey(e.code!) === finger)
      .slice(-50);
    const recentAccuracy = recentEvents.length > 0
      ? recentEvents.filter(e => e.correct).length / recentEvents.length
      : 1;
    const fatigueScore = Math.min(1, loadPercentage * (2 - recentAccuracy));
    
    const weaknessFlags: string[] = [];
    if (accuracy < 0.7) weaknessFlags.push('low_accuracy');
    if (avgLatency > 600) weaknessFlags.push('high_latency');
    if (loadPercentage < 0.05) weaknessFlags.push('avoidance');
    if (fatigueScore > 1.2) weaknessFlags.push('fatigue');
    if (stat.keys.some(k => heatmap[k].masteryLevel === 'needs_focus')) {
      weaknessFlags.push('fringe_neglect');
    }
    
    results.push({
      finger,
      assignedKeys: stat.keys,
      totalKeystrokes: stat.keystrokes,
      correctKeystrokes: stat.correct,
      accuracy,
      avgLatencyMs: avgLatency,
      loadPercentage,
      fatigueScore,
      weaknessFlags,
    });
  }
  
  return results;
}

export function computeGlobalHeatmap(
  allSessionsEvents: TelemetryEvent[][]
): KeyHeatmap {
  const combined = allSessionsEvents.flat();
  return computeKeyHeatmap(combined);
}

export function computeZoneHeatmap(
  zoneEvents: TelemetryEvent[],
  zone: 1|2|3|4|5
): KeyHeatmap {
  const zoneKeys = KEY_LAYOUT.filter(k => k.zone === zone).map(k => k.code);
  return computeKeyHeatmap(zoneEvents, zoneKeys);
}