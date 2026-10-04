import type { CoachingInsight, FingerEfficiency, KeyHeatmap, KeyCode, FingerId, ZoneId } from './types';
import { KEY_LAYOUT, getKeysForZone } from './key-map';

function fingerName(finger: FingerId): string {
  const names: Record<FingerId, string> = {
    'L5': 'Left Pinky', 'L4': 'Left Ring', 'L3': 'Left Middle', 'L2': 'Left Index', 'L1': 'Left Thumb',
    'R1': 'Right Thumb', 'R2': 'Right Index', 'R3': 'Right Middle', 'R4': 'Right Ring', 'R5': 'Right Pinky',
  };
  return names[finger];
}

function zoneName(zone: ZoneId): string {
  const names: Record<ZoneId, string> = {
    1: 'Mouse Academy', 2: 'Alpha Asteroid Belt', 3: 'Zero-G Spacewalk', 4: 'Numeric Trench', 5: 'Boss Grid: System Restore',
  };
  return names[zone];
}

function keyDisplay(code: KeyCode): string {
  const key = KEY_LAYOUT.find(k => k.code === code);
  return key?.display || code;
}

function getFingerForKey(code: KeyCode): FingerId {
  const key = KEY_LAYOUT.find(k => k.code === code);
  return key?.finger || 'R5';
}

const INSIGHT_TEMPLATES = {
  high_accuracy_finger: (finger: FingerId, accuracy: number) => ({
    type: 'strength' as const,
    priority: 'low' as const,
    title: `${fingerName(finger)} finger excelling`,
    description: `Your ${fingerName(finger)} finger maintains ${Math.round(accuracy * 100)}% accuracy — great consistency!`,
  }),
  
  zone_mastered: (zone: ZoneId, wpm: number) => ({
    type: 'milestone' as const,
    priority: 'high' as const,
    title: `Zone ${zoneName(zone)} Mastered!`,
    description: `Achieved ${wpm} WPM with high accuracy. Ready for the next challenge.`,
  }),
  
  groove_achieved: (duration: number) => ({
    type: 'milestone' as const,
    priority: 'high' as const,
    title: 'Flow State Activated',
    description: `Maintained groove for ${Math.round(duration / 1000)}s — your rhythm is locked in.`,
  }),
  
  finger_avoidance: (finger: FingerId, keys: KeyCode[]) => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: `${fingerName(finger)} finger underused`,
    description: `Keys ${keys.map(keyDisplay).join(', ')} show avoidance patterns.`,
    actionableDrill: {
      name: `${fingerName(finger)} Isolation Drill`,
      description: `Practice ${keys.map(keyDisplay).join(', ')} in 2-minute focused bursts`,
      targetKeys: keys,
      targetFingers: [finger],
      durationMinutes: 5,
    },
  }),
  
  high_latency_keys: (keys: KeyCode[], avgLatency: number) => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: 'Slow response on specific keys',
    description: `${keys.map(keyDisplay).join(', ')} average ${Math.round(avgLatency)}ms — target <300ms.`,
    actionableDrill: {
      name: 'Speed Burst Drill',
      description: 'Rapid-fire practice on flagged keys with metronome',
      targetKeys: keys,
      targetFingers: Array.from(new Set(keys.map(getFingerForKey))),
      durationMinutes: 3,
    },
  }),
  
  fringe_neglect: (keys: KeyCode[]) => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: 'Boundary keys neglected',
    description: `Fringe keys ${keys.map(keyDisplay).join(', ')} rarely attempted — critical for real-world typing.`,
    actionableDrill: {
      name: 'Fringe Key Fortress',
      description: 'Dedicated practice on modifier/edge keys with visual cues',
      targetKeys: keys,
      targetFingers: Array.from(new Set(keys.map(getFingerForKey))),
      durationMinutes: 5,
    },
  }),
  
  finger_fatigue: (finger: FingerId, fatigue: number) => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: `${fingerName(finger)} showing fatigue`,
    description: `Load distribution suggests ${fingerName(finger)} overworked (${Math.round(fatigue * 100)}% fatigue index).`,
    actionableDrill: {
      name: 'Load Balancing Exercise',
      description: 'Conscious redistribution drills — focus on neighboring fingers',
      targetKeys: getKeysForZone(3).filter(k => k.finger === finger).map(k => k.code),
      targetFingers: [finger],
      durationMinutes: 3,
    },
  }),
  
  modifier_avoidance: () => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: 'Modifier keys consistently avoided',
    description: 'Shift, Ctrl, Alt, Tab usage below 5% — limits real-world speed.',
    actionableDrill: {
      name: 'Modifier Mastery',
      description: 'Capitalized words, shortcut combos, symbol sequences',
      targetKeys: ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'AltLeft', 'Tab', 'CapsLock'] as KeyCode[],
      targetFingers: ['L5', 'L4', 'L3', 'R5'] as FingerId[],
      durationMinutes: 5,
    },
  }),
  
  number_row_weakness: () => ({
    type: 'weakness' as const,
    priority: 'high' as const,
    title: 'Number row proficiency lagging',
    description: 'Digits 1-9 accuracy/speed significantly below home row baseline.',
    actionableDrill: {
      name: 'Number Row Navigator',
      description: 'Touch-typing numbers without looking — phone numbers, codes, data entry',
      targetKeys: ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'] as KeyCode[],
      targetFingers: ['L5','L4','L3','L2','L1','R1','R1','R2','R3','R4'] as FingerId[],
      durationMinutes: 4,
    },
  }),
  
  practice_consistency: (daysSinceLastPlay: number) => ({
    type: 'recommendation' as const,
    priority: 'medium' as const,
    title: 'Consistency builds mastery',
    description: `${daysSinceLastPlay} days since last session. Daily 10-min practice beats weekly hour.`,
    actionableDrill: {
      name: 'Daily Micro-Session',
      description: 'One zone, 10 minutes, same time daily',
      targetKeys: [],
      targetFingers: [],
      durationMinutes: 10,
    },
  }),
  
  next_zone_ready: (currentZone: ZoneId, nextZone: ZoneId) => ({
    type: 'recommendation' as const,
    priority: 'high' as const,
    title: `Ready for ${zoneName(nextZone)}`,
    description: `Current zone metrics exceed advancement threshold. Unlock ${zoneName(nextZone)}.`,
  }),
};

function createInsight(
  template: ReturnType<typeof INSIGHT_TEMPLATES.finger_avoidance>,
  relatedKeys: KeyCode[],
  relatedFingers: FingerId[]
): CoachingInsight {
  return {
    id: `insight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...template,
    relatedKeys,
    relatedFingers,
    generatedAt: Date.now(),
  };
}

export function generateCoachingInsights(
  studentRecord: {
    zones: Array<{ zone: ZoneId; completed: boolean; bestWpm: number; bestAccuracy: number }>;
    globalHeatmap: KeyHeatmap;
    globalFingerEfficiency: FingerEfficiency[];
    lastPlayedAt: number;
    totalPlayTimeMs: number;
  }
): CoachingInsight[] {
  const insights: CoachingInsight[] = [];
  const now = Date.now();
  const daysSinceLastPlay = Math.floor((now - studentRecord.lastPlayedAt) / (1000 * 60 * 60 * 24));
  
  for (const fingerEff of studentRecord.globalFingerEfficiency) {
    if (fingerEff.weaknessFlags.includes('avoidance')) {
      const neglectedKeys = fingerEff.assignedKeys.filter(k => 
        studentRecord.globalHeatmap[k].masteryLevel === 'needs_focus'
      );
      if (neglectedKeys.length > 0) {
        insights.push(createInsight(
          INSIGHT_TEMPLATES.finger_avoidance(fingerEff.finger, neglectedKeys),
          neglectedKeys,
          [fingerEff.finger]
        ));
      }
    }
    
    if (fingerEff.weaknessFlags.includes('fatigue')) {
      insights.push(createInsight(
        INSIGHT_TEMPLATES.finger_fatigue(fingerEff.finger, fingerEff.fatigueScore),
        fingerEff.assignedKeys,
        [fingerEff.finger]
      ));
    }
    
    if (fingerEff.accuracy > 0.95 && fingerEff.totalKeystrokes > 50) {
      insights.push({
        id: `insight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: 'strength',
        priority: 'low',
        title: `${fingerName(fingerEff.finger)} finger excelling`,
        description: `Your ${fingerName(fingerEff.finger)} finger maintains ${Math.round(fingerEff.accuracy * 100)}% accuracy — great consistency!`,
        relatedKeys: fingerEff.assignedKeys,
        relatedFingers: [fingerEff.finger],
        generatedAt: Date.now(),
      });
    }
  }
  
  const slowKeys = Object.entries(studentRecord.globalHeatmap)
    .filter(([, v]) => v.totalHits > 10 && v.avgLatencyMs > 500)
    .sort((a, b) => b[1].avgLatencyMs - a[1].avgLatencyMs)
    .slice(0, 5)
    .map(([code]) => code as KeyCode);
  
  if (slowKeys.length > 0) {
    const avgLatency = slowKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].avgLatencyMs, 0) / slowKeys.length;
    insights.push(createInsight(
      INSIGHT_TEMPLATES.high_latency_keys(slowKeys, avgLatency),
      slowKeys,
      Array.from(new Set(slowKeys.map(getFingerForKey)))
    ));
  }
  
  const fringeKeys = getKeysForZone(3).filter(k => k.isFringe).map(k => k.code);
  const neglectedFringe = fringeKeys.filter(k => 
    studentRecord.globalHeatmap[k].totalHits < 5
  );
  if (neglectedFringe.length > 3) {
    insights.push(createInsight(
      INSIGHT_TEMPLATES.fringe_neglect(neglectedFringe),
      neglectedFringe,
      Array.from(new Set(neglectedFringe.map(getFingerForKey)))
    ));
  }
  
  const modifierKeys = ['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'Tab', 'CapsLock'] as KeyCode[];
  const modifierUsage = modifierKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].totalHits, 0);
  const totalKeystrokes = Object.values(studentRecord.globalHeatmap).reduce((sum, v) => sum + v.totalHits, 0);
  if (totalKeystrokes > 100 && modifierUsage / totalKeystrokes < 0.05) {
    insights.push(createInsight(
      INSIGHT_TEMPLATES.modifier_avoidance(),
      modifierKeys,
      ['L5', 'L4', 'L3', 'R5']
    ));
  }
  
  const numberKeys = ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'] as KeyCode[];
  const numberAccuracy = numberKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].totalHits, 0) / 
    Math.max(1, numberKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].totalHits + studentRecord.globalHeatmap[k].totalMisses, 0));
  const homeKeys = ['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL'] as KeyCode[];
  const homeAccuracy = homeKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].totalHits, 0) / 
    Math.max(1, homeKeys.reduce((sum, k) => sum + studentRecord.globalHeatmap[k].totalHits + studentRecord.globalHeatmap[k].totalMisses, 0));
  if (homeAccuracy > 0.8 && numberAccuracy < homeAccuracy - 0.2) {
    insights.push(createInsight(
      INSIGHT_TEMPLATES.number_row_weakness(),
      numberKeys,
      ['L5','L4','L3','L2','L1','R1','R1','R2','R3','R4']
    ));
  }
  
  for (const zoneProgress of studentRecord.zones) {
    if (zoneProgress.completed && zoneProgress.bestWpm > 40 && zoneProgress.bestAccuracy > 0.9) {
      insights.push({
        id: `insight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: 'milestone',
        priority: 'high',
        title: `Zone ${zoneName(zoneProgress.zone)} Mastered!`,
        description: `Achieved ${zoneProgress.bestWpm} WPM with high accuracy. Ready for the next challenge.`,
        relatedKeys: getKeysForZone(zoneProgress.zone).map(k => k.code),
        relatedFingers: [],
        generatedAt: Date.now(),
      });
    }
  }
  
  const currentZone = studentRecord.zones.find(z => !z.completed)?.zone || 5;
  if (currentZone < 5) {
    const currentProg = studentRecord.zones.find(z => z.zone === currentZone);
    if (currentProg && currentProg.bestWpm > 30 && currentProg.bestAccuracy > 0.85) {
      insights.push({
        id: `insight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: 'recommendation',
        priority: 'high',
        title: `Ready for ${zoneName((currentZone + 1) as ZoneId)}`,
        description: `Current zone metrics exceed advancement threshold. Unlock ${zoneName((currentZone + 1) as ZoneId)}.`,
        relatedKeys: [],
        relatedFingers: [],
        generatedAt: Date.now(),
      });
    }
  }
  
  if (daysSinceLastPlay > 3) {
    insights.push({
      id: `insight_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: 'recommendation',
      priority: 'medium',
      title: 'Consistency builds mastery',
      description: `${daysSinceLastPlay} days since last session. Daily 10-min practice beats weekly hour.`,
      actionableDrill: {
        name: 'Daily Micro-Session',
        description: 'One zone, 10 minutes, same time daily',
        targetKeys: [],
        targetFingers: [],
        durationMinutes: 10,
      },
      relatedKeys: [],
      relatedFingers: [],
      generatedAt: Date.now(),
    });
  }
  
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const typeOrder = { weakness: 0, pattern: 1, recommendation: 2, milestone: 3, strength: 4 };
  
  return insights
    .sort((a, b) => 
      priorityOrder[a.priority] - priorityOrder[b.priority] || 
      typeOrder[a.type] - typeOrder[b.type]
    )
    .slice(0, 8);
}