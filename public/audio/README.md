# Audio Assets for The Cyber-Courier: Planet Key-Pad

## Directory Structure

```
public/audio/
├── sfx/          # Sound effects (short, triggered on events)
├── music/        # Layered music stems (loopable, mixed dynamically)
└── synth/        # Per-key musical samples (optional, for key-sound feedback)
```

## Required SFX Files (23 files, some with variants)

### Core SFX (single file each)
- `drag-start.mp3` - Start dragging
- `drag-end.mp3` - End dragging
- `target-miss.mp3` - Target missed
- `combo-break.mp3` - Combo broken
- `groove-exit.mp3` - Flow state lost
- `level-down.mp3` - Difficulty decreased
- `cooldown-start.mp3` - Cool-down initiated
- `cooldown-end.mp3` - Cool-down ended
- `achievement.mp3` - Achievement unlocked
- `menu-open.mp3` / `menu-close.mp3` - Menu interactions
- `button-hover.mp3` / `button-click.mp3` - UI buttons

### Variants (prevents repetition fatigue)
- `key-correct-1.mp3` through `key-correct-4.mp3` (4 variants)
- `key-incorrect-1.mp3`, `key-incorrect-2.mp3` (2 variants)
- `key-modifier-1.mp3`, `key-modifier-2.mp3` (2 variants)
- `click-1.mp3` through `click-3.mp3` (3 variants)
- `target-spawn-1.mp3` through `target-spawn-3.mp3` (3 variants)
- `target-destroy-1.mp3` through `target-destroy-4.mp3` (4 variants)
- `combo-up.mp3` - Combo milestone
- `groove-enter.mp3` - Flow state achieved
- `level-up.mp3` - Difficulty increased
- `zone-complete.mp3` - Zone finished
- `game-complete.mp3` - Full game finished

**Recommended specs:** 44.1kHz, 16-bit, mono, <500ms duration, -3dB normalized

---

## Music Stems (5 files, loopable)

| Stem | Role | Suggested BPM | Notes |
|------|------|---------------|-------|
| `stem-ambience.mp3` | Atmospheric bed | — | Space/ambient, no rhythm |
| `stem-bass.mp3` | Driving bassline | 120-140 | Core groove foundation |
| `stem-drums.mp3` | Drum groove | 120-140 | Kick/snare pattern |
| `stem-hihat.mp3` | Hi-hat pattern | 120-140 | 16th notes, syncopated |
| `stem-lead.mp3` | Synth melody | 120-140 | Arpeggiated lead |

**Recommended specs:** 44.1kHz, 16-bit, stereo, 30-60s loop, -6dB normalized, seamless loop points

---

## Synth Samples (48 files, optional)

Per-key musical feedback mapped by zone:
- **Bass (Zone 2 - home row):** `bass-c2.mp3` ... `bass-g3.mp3` (12 notes)
- **Hihat (Zone 2 - number row):** `hihat-c3.mp3` ... `hihat-g4.mp3` (12 notes)
- **Lead (Zone 3 - fringe/modifiers):** `lead-c4.mp3` ... `lead-g5.mp3` (12 notes)
- **SFX (Zone 3 - fringe):** `sfx-c2.mp3` ... `sfx-c4.mp3` (15 notes)

**Recommended specs:** 44.1kHz, 16-bit, mono, <200ms, sine/square wave, -6dB

---

## Quick Generation Commands

### Using Web Audio API (browser console)
```javascript
// Generate a simple sine wave tone
const ctx = new AudioContext();
const osc = ctx.createOscillator();
osc.type = 'sine';
osc.frequency.value = 440; // A4
const gain = ctx.createGain();
gain.gain.value = 0.1;
osc.connect(gain).connect(ctx.destination);
osc.start();
osc.stop(ctx.currentTime + 0.1);
```

### Using FFmpeg (silent placeholders for testing)
```bash
# Generate 100ms silent MP3
ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 0.1 -c:a libmp3lame -b:a 128k silent-100ms.mp3

# Batch create all SFX placeholders
for f in key-correct-{1..4} key-incorrect-{1..2} key-modifier-{1..2} \
         click-{1..3} drag-start drag-end target-spawn-{1..3} \
         target-destroy-{1..4} target-miss combo-up combo-break \
         groove-enter groove-exit level-up level-down \
         zone-complete game-complete cooldown-start cooldown-end \
         achievement menu-open menu-close button-hover button-click; do
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 0.1 -c:a libmp3lame -b:a 128k "sfx/${f}.mp3"
done

# Music stems (10s loops)
for f in stem-ambience stem-bass stem-drums stem-hihat stem-lead; do
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=stereo -t 10 -c:a libmp3lame -b:a 192k "music/${f}.mp3"
done
```

---

## Integration Notes

- SFX are loaded via Howler.js with `preload: true`
- Music stems are looped and cross-faded based on DDA/groove state
- Key samples are lazy-loaded on first key press
- Volume controlled via `GameSettings` (master/music/sfx sliders)
- Respects `prefers-reduced-motion` (disables particle effects, not audio)

---

## Licensing

Use CC0 or royalty-free sources:
- **Freesound.org** (filter by CC0)
- **OpenGameArt.org**
- **Kenney.nl** (free game assets)
- Generate your own with Web Audio API / Sonic Pi / DAW

---

## Fallback Behavior

If audio files are missing:
- Howler.js will log warnings but not crash
- Game plays silently (no crashes)
- Console shows: `Howler: Audio file not found: /audio/sfx/key-correct-1.mp3`