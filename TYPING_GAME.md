# The Cyber-Courier: Planet Key-Pad — Technical Documentation

**Version:** 1.0.0  
**Last Updated:** 2024  
**Integration:** lighthouse-scholar Next.js 14 app

---

## Overview

"The Cyber-Courier: Planet Key-Pad" is an immersive, client-side educational typing game integrated into the Lighthouse Intel Academy platform. It transforms typing instruction, mouse kinematics mastery, and 101/102-key spatial navigation into a gamified, cyberpunk data-delivery adventure for children ages 7–12.

### Key Features
- **5 Progressive Zones** — Mouse Academy → Alpha Asteroid Belt → Zero-G Spacewalk → Numeric Trench → Boss Grid
- **Real-time Telemetry** — Captures every keystroke, mouse movement, and timing metric
- **Adaptive Difficulty (DDA)** — Real-time difficulty adjustment based on 30s rolling error/latency window
- **Flow State Detection** — "Groove" meter replaces anxiety-inducing timers
- **Comprehensive Analytics** — Heatmaps, finger efficiency, coaching insights, session replay
- **Local-First Privacy** — All data stored in browser IndexedDB, exportable as JSON/PDF/CSV
- **Sample-Based Audio** — Layered music stems + procedural key sounds via Howler.js

---

## Architecture

### Directory Structure
```
lighthouse-scholar/
├── lib/typing-game/                    # Core logic (testable, no React)
│   ├── types.ts                        # All TypeScript interfaces
│   ├── key-map.ts                      # 101/102 key layout + finger assignments
│   ├── zone-config.ts                  # Zone definitions, unlocks, DDA overrides
│   ├── constants.ts                    # Game constants, audio manifest
│   ├── indexed-db.ts                   # IndexedDB wrapper (idb)
│   ├── dda-algorithm.ts                # Pure DDA/flow state machine
│   ├── heatmap-calculator.ts           # Key heatmap + finger efficiency
│   └── coaching-generator.ts           # Automated insight generation
│
├── components/typing-game/             # React components
│   ├── GameEngine.tsx                  # Root state machine + providers
│   ├── AudioManager.tsx                # Howler.js wrapper + stem mixing
│   ├── TelemetryEngine.tsx             # Global input interception
│   ├── CyberHUD.tsx                    # Top HUD (zone, progress, combo)
│   ├── SolarMomentumGauge.tsx          # Flow meter (replaces timer)
│   ├── GlitchECompanion.tsx            # AI sidekick
│   ├── ZoneTransition.tsx              # Between-zone cinematics
│   ├── zones/                          # 5 zone implementations
│   │   ├── Zone1MouseAcademy.tsx
│   │   ├── Zone2AlphaAsteroid.tsx
│   │   ├── Zone3ZeroGSpacewalk.tsx
│   │   ├── Zone4NumericTrench.tsx
│   │   └── Zone5BossGrid.tsx
│   └── dashboard/                      # Analytics components
│       ├── HeatmapKeyboard.tsx
│       ├── FingerEfficiencyMatrix.tsx
│       ├── CoachingInsights.tsx
│       ├── SessionTimeline.tsx
│       └── ExportPanel.tsx
│
├── app/
│   ├── typing-game/                    # Game routes
│   │   ├── layout.tsx                  # Client-only, providers
│   │   ├── page.tsx                    # Zone router + HUD + companion
│   │   └── loading.tsx                 # Asset preload screen
│   └── typing-game-dashboard/          # Instructor/parent dashboard
│       ├── layout.tsx                  # AdminLayout wrapper
│       └── page.tsx                    # Student selector + tabs
│
└── public/audio/                       # Audio assets (user-provided)
    ├── sfx/                            # 23 effects (with variants)
    ├── music/                          # 5 layered stems (loopable)
    └── synth/                          # 48 key-mapped notes (optional)
```

### Core Data Models

```typescript
// Physical key codes (101/102 layout)
type KeyCode = 'KeyA' | 'ShiftLeft' | 'Numpad1' | 'ArrowUp' | ...;

// Finger assignments (L5=left pinky → R5=right pinky)
type FingerId = 'L5'|'L4'|'L3'|'L2'|'L1'|'R1'|'R2'|'R3'|'R4'|'R5';

// Telemetry event (logged per keystroke/mouse action)
interface TelemetryEvent {
  id: string;
  timestamp: number;          // performance.now()
  sessionId: string;
  zone: 1|2|3|4|5;
  type: 'keydown'|'keyup'|'mousedown'|'mousemove'|'drag'|...;
  code?: KeyCode;
  targetCode?: KeyCode;
  correct?: boolean;
  latencyMs?: number;
  x?: number; y?: number;     // Normalized 0-1
  velocity?: number;
  pathDeviation?: number;
  comboCount?: number;
  errorRate30s?: number;
  ddaLevel?: number;
}

// Aggregated analytics
interface KeyHeatmapEntry {
  code: KeyCode;
  totalHits: number;
  totalMisses: number;
  avgLatencyMs: number;
  masteryLevel: 'mastered'|'developing'|'needs_focus';
}
type KeyHeatmap = Record<KeyCode, KeyHeatmapEntry>;

interface FingerEfficiency {
  finger: FingerId;
  assignedKeys: KeyCode[];
  totalKeystrokes: number;
  accuracy: number;
  avgLatencyMs: number;
  loadPercentage: number;
  fatigueScore: number;
  weaknessFlags: string[];
}
```

---

## Zone Specifications

| Zone | Name | Core Mechanic | Target Keys | Duration | Unlock Requirement |
|------|------|---------------|-------------|----------|-------------------|
| **1** | Mouse Academy | Path follow, click, drag-drop, hover-hold | Mouse only | 2 min | — |
| **2** | Alpha Asteroid Belt | Falling meteors → type letter to destroy | Home row + A-Z | 3 min | Zone 1 complete |
| **3** | Zero-G Spacewalk | Hold modifier + press fringe key to weld panels | Shift/Ctrl/Alt/Meta + `\` `~` `[]` `Tab` + letter | 4 min | Z2 + 20 WPM + 88% acc |
| **4** | Numeric Trench | Arrow maze + numpad code entry | Arrows + Numpad 0-9 + Enter | 3 min | Z3 + 15 WPM + 90% acc |
| **5** | Boss Grid: System Restore | Drag components + complex strings | Full keyboard + mouse drag | 5 min | Z4 + 25 WPM + 92% acc |

### Zone 1: Mouse Academy
- **Tasks:** Path follow (simple→curved→complex), click sequence, drag-drop (short→long), hover-hold
- **Metrics:** Cursor velocity, path deviation %, click accuracy, drag completion time
- **Audio:** Ambience + bass stems only

### Zone 2: Alpha Asteroid Belt
- **Mechanic:** Asteroids fall from top; type corresponding letter to destroy
- **Keys:** Home row (ASDFGHJKL) + full letter matrix (A-Z)
- **DDA:** Spawn rate + speed increase with level
- **Audio:** + hihat stem; bass notes per key

### Zone 3: Zero-G Spacewalk
- **Mechanic:** Hold modifier + press key to "weld" hull panels
- **Keys:** Modifiers (Shift/Ctrl/Alt/Meta) + fringe keys (`\` `~` `[]` `Tab` `Backquote` `Backslash`)
- **Combos:** Shift+A, Ctrl+L, Alt+C, Meta+S, Tab+S, Backslash+B, Backquote+E
- **Audio:** + lead stem; modifier keys trigger SFX

### Zone 4: Numeric Trench
- **Mechanic:** Split-screen — arrows navigate maze (left), numpad enters codes (right)
- **Keys:** Arrows (navigation) + Numpad 0-9 + Enter/Add/Subtract
- **Dual-task:** Simultaneous navigation + code entry
- **Audio:** + drums stem; numpad = hihat, arrows = lead

### Zone 5: Boss Grid
- **Mechanic:** Full integration — drag 8 components to sockets while typing complex strings
- **Components:** CPU, GPU, RAM, SSD, PSU, Cooler, Mobo, Case (each with unique string 15-40 chars)
- **Phases:** Component Mount → Cable Routing → BIOS Config → Boot Sequence (60s survival)
- **Audio:** All stems + intense lead; groove = full mix

---

## Adaptive Difficulty (DDA) & Flow State

### DDA Algorithm (`lib/typing-game/dda-algorithm.ts`)
Pure TypeScript functions — no React dependencies, fully testable.

```typescript
// Rolling 30s window metrics
interface DDAMetrics {
  errorRate: number;      // 0-1
  avgLatencyMs: number;
  streak: number;
  eventsInWindow: number;
}

// DDA Level 0-10 controls:
- spawnRateMultiplier: 0.5 → 2.0
- speedMultiplier: 0.5 → 2.0
- targetCount: 3 → 15

// Cool-down trigger: errorRate > 40% → 15-45s reduced intensity
// Groove (flow) trigger: streak ≥15 + latency <250ms + errorRate <2%
//   → 50% speed boost, 30% spawn boost, visual/audio feedback
//   → Decays after 5s inactivity
```

### Zone-Specific Overrides
| Zone | Base Spawn | Base Speed | Level Up Error | Level Down Error |
|------|------------|------------|----------------|------------------|
| 1 (Mouse) | 1.0 | 0.8 | 0.10 | 0.35 |
| 2 (Alpha) | 2.0 | 1.0 | 0.05 | 0.25 |
| 3 (Zero-G) | — | — | 0.03 | 0.20 |
| 4 (Numeric) | 1.5 | 1.2 | — | — |
| 5 (Boss) | 2.5 | 1.3 | 0.02 | 0.15 |

---

## Audio System

### Stack: Howler.js + Web Audio API
- **SFX:** 23 effects with variants (preloaded, pooled)
- **Music Stems:** 5 loopable tracks mixed dynamically
- **Key Samples:** 48 notes (lazy-loaded)

### Dynamic Stem Mixing
| State | Bass | Drums | Hihat | Lead |
|-------|------|-------|-------|------|
| Normal | 0.3→0.7 | 0.2 | 0.15 | 0.1 |
| Groove | 0.3→0.7 | 0.3→0.8 | 0.2→0.6 | 0.2→0.5 |
| Cool-down | 0.05 | 0.05 | 0.05 | 0.05 |

### Required Audio Files
```
public/audio/
├── sfx/ (23 files + variants)
│   ├── key-correct-{1..4}.mp3
│   ├── key-incorrect-{1,2}.mp3
│   ├── key-modifier-{1,2}.mp3
│   ├── click-{1..3}.mp3
│   ├── drag-start.mp3, drag-end.mp3
│   ├── target-spawn-{1..3}.mp3
│   ├── target-destroy-{1..4}.mp3
│   ├── target-miss.mp3
│   ├── combo-up.mp3, combo-break.mp3
│   ├── groove-enter.mp3, groove-exit.mp3
│   ├── level-up.mp3, level-down.mp3
│   ├── zone-complete.mp3, game-complete.mp3
│   ├── cooldown-start.mp3, cooldown-end.mp3
│   ├── achievement.mp3
│   ├── menu-open.mp3, menu-close.mp3
│   ├── button-hover.mp3, button-click.mp3
├── music/ (5 stems, loopable)
│   ├── stem-ambience.mp3
│   ├── stem-bass.mp3
│   ├── stem-drums.mp3
│   ├── stem-hihat.mp3
│   └── stem-lead.mp3
└── synth/ (48 files, optional)
    ├── bass-c2.mp3 ... bass-g3.mp3 (12)
    ├── hihat-c3.mp3 ... hihat-g4.mp3 (12)
    ├── lead-c4.mp3 ... lead-g5.mp3 (12)
    └── sfx-c2.mp3 ... sfx-c4.mp3 (15)
```

**Generate placeholders:** Run `./generate-audio-placeholders.sh` (requires ffmpeg)

---

## Analytics Dashboard (`/typing-game-dashboard`)

### Components
| Panel | Description |
|-------|-------------|
| `HeatmapKeyboard.tsx` | SVG 101-key keyboard, Green/Yellow/Red mastery |
| `FingerEfficiencyMatrix.tsx` | 10 load bars + anatomical hand SVG |
| `CoachingInsights.tsx` | Priority-sorted cards with actionable drills |
| `SessionTimeline.tsx` | Scrollable history with ghost replay |
| `ExportPanel.tsx` | JSON/PDF/CSV export |

### Insight Types
| Type | Priority | Example |
|------|----------|---------|
| `strength` | Low | "Right Index finger excelling at 98% accuracy" |
| `weakness` | High | "Left Pinky underused — keys `\`, `~`, `Tab` neglected" |
| `pattern` | Medium | "Modifier keys avoided — limits real-world speed" |
| `milestone` | High | "Zone 2 Mastered! 42 WPM achieved" |
| `recommendation` | High | "Ready for Zone 3: Zero-G Spacewalk" |

### Actionable Drills
Each weakness insight includes a structured drill:
```typescript
{
  name: 'Fringe Key Fortress',
  description: 'Dedicated practice on modifier/edge keys',
  targetKeys: ['Backslash', 'Backquote', 'Tab', 'BracketLeft', 'BracketRight'],
  targetFingers: ['R5', 'L5'],
  durationMinutes: 5
}
```

### Export Formats
| Format | Contents |
|--------|----------|
| JSON | Full telemetry (student + sessions + raw events) |
| PDF | Summary + heatmap image + finger matrix + insights |
| CSV | Session summaries (date, zone, WPM, accuracy, stars) |
| Ghost Replay | Best run per zone (for sharing) |

---

## Integration Points

| Touchpoint | Implementation |
|------------|----------------|
| **Public Nav** | `<a href="/typing-game">Typing Game</a>` in `Header.tsx` |
| **Student Portal** | "Typing Game" card in `app/portal/dashboard/page.tsx` (CARDS array) |
| **Tutor Dashboard** | "Typing Game" tab in `app/tutor/dashboard/page.tsx` (iframe embed) |
| **Transcript** | Zone stars/WPM in `lib/transcript.ts` + `app/portal/transcript/page.tsx` |
| **Auth** | Reuses existing `localStorage` admin secret / student phone pattern |

### Student Record Extension
```typescript
interface StudentTypingGameRecord {
  studentId: string;
  zones: ZoneProgress[];
  currentZone: 1|2|3|4|5;
  totalPlayTimeMs: number;
  totalSessions: number;
  lastPlayedAt: number;
  globalHeatmap: KeyHeatmap;
  globalFingerEfficiency: FingerEfficiency[];
  achievements: Achievement[];
  settings: GameSettings;
}
```

---

## Deployment

### Build
```bash
npm run build
# Output: .next/ + static export to /out (if configured)
```

### Netlify Deployment
- Connect repo → auto-deploy on push to main
- Build command: `npm run build`
- Publish directory: `out` (static export)
- Functions: `netlify/functions/` (if API routes needed)

### CSP Headers (already configured)
```javascript
// next.config.mjs
media-src 'self' data:;  // Added for audio playback
```

### Environment Variables (none required for core game)
All data is client-side IndexedDB. No server secrets needed.

---

## Testing

### Run Tests
```bash
npm run test              # All Playwright tests
npm run test:typing-game  # Typing game specific
npm run test:ui           # Playwright UI mode
```

### Test Coverage
| Test | Description |
|------|-------------|
| `typing-game.spec.ts` | Game load, HUD, audio, telemetry, IndexedDB, dashboard |
| `typing-game.spec.ts` | Zone 1 load, zone navigation, audio init, telemetry |

### Manual QA Checklist
- [ ] Game loads at `/typing-game` (no console errors)
- [ ] Zone 1 mouse tasks work (path, click, drag, hover)
- [ ] Zone 2 typing destroys asteroids (WPM/accuracy tracked)
- [ ] Zone 3 modifier combos register (Shift+A, Ctrl+L, etc.)
- [ ] Zone 4 arrow maze + numpad entry works
- [ ] Zone 5 drag + type + survival wave completes
- [ ] DDA adjusts difficulty (error rate → spawn/speed changes)
- [ ] Groove activates (streak ≥15, latency <250ms)
- [ ] Cool-down triggers (error >40%)
- [ ] Ghost racer appears on replay (2+ stars)
- [ ] Dashboard heatmap/finger matrix/insights load
- [ ] Export JSON/PDF/CSV downloads correctly
- [ ] Audio plays (stems mix, SFX trigger, key samples)
- [ ] IndexedDB persists across reloads
- [ ] Student portal → game link works
- [ ] Tutor dashboard → game iframe loads

---

## Troubleshooting

### Common Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Audio silent | Missing files / CSP | Check `public/audio/` exists, CSP allows `media-src 'self' data:` |
| Game won't load | Missing dependencies | Run `npm install howler idb uuid jspdf html2canvas @types/howler @types/uuid` |
| Zone stuck | DDA level 0 + high error | Check DDA cool-down logic; verify telemetry events firing |
| Ghost missing | < 2 stars | Ghost only saves for 2+ star runs |
| Dashboard empty | No student data | Play a session first; check IndexedDB in DevTools |
| Audio stutters | Mobile Safari | Howler.html5=false uses Web Audio; preload all SFX |
| Build fails | Type errors | Run `npm run build` locally first; check TypeScript strict mode |

### DevTools Debugging
```javascript
// In browser console:
// Inspect telemetry queue
window.__TEST_TELEMETRY_QUEUE

// Check DDA state
gameEngine.state.ddaSnapshot

// Force zone change
gameEngine.dispatch({ type: 'START_ZONE', payload: { zone: 3 } })

// Export all data
import { exportAllData } from '@/lib/typing-game/indexed-db';
exportAllData('student-id').then(console.log);
```

---

## Future Enhancements

### Planned
- [ ] Mobile touch support (virtual keyboard + touch gestures)
- [ ] Multiplayer race mode (WebRTC)
- [ ] Custom zone editor (admin CMS)
- [ ] Achievement badges (visual + persistent)
- [ ] Teacher class management (roster, assignments)
- [ ] Accessibility: screen reader announcements, high contrast mode
- [ ] Internationalization (keyboard layouts: AZERTY, Dvorak, Colemak)

### Performance Targets
| Metric | Target |
|--------|--------|
| Initial load | < 3s (3G) |
| Frame rate | 60fps desktop / 30fps mobile |
| Memory | < 100MB |
| Audio latency | < 50ms |
| Telemetry overhead | < 2ms/frame |

---

## License & Credits

- **Code:** MIT License
- **Audio:** CC0 / royalty-free (user-provided)
- **Icons:** Custom SVG + FontAwesome
- **Charts:** Recharts
- **Physics/Animation:** Custom Canvas 2D

---

## Appendix: Key Constants

```typescript
// lib/typing-game/constants.ts
GAME_CONSTANTS = {
  TARGET_DISPLAY_MS: 2000,      // Target timeout
  MIN_TARGET_DISPLAY_MS: 500,   // At max DDA
  COMBO_WINDOW_MS: 2000,        // Combo maintenance
  STAR_THRESHOLDS: {
    1: { wpm: 15, accuracy: 0.85, fluency: 0.7 },
    2: { wpm: 25, accuracy: 0.9, fluency: 0.75 },
    3: { wpm: 35, accuracy: 0.95, fluency: 0.85 },
  },
  AUDIO_FADE_MS: 300,
  REDUCED_MOTION_MEDIA_QUERY: '(prefers-reduced-motion: reduce)',
};
```

---

*End of Documentation*