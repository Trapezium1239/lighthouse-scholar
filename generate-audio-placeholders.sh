#!/bin/bash
# generate-placeholders.sh
# Run this script to generate placeholder audio files for testing
# Requires: ffmpeg

set -e

AUDIO_DIR="public/audio"
mkdir -p "$AUDIO_DIR/sfx" "$AUDIO_DIR/music" "$AUDIO_DIR/synth"

echo "Generating placeholder audio files..."

# SFX placeholders (100ms silent MP3)
SFX_FILES=(
  "key-correct-1" "key-correct-2" "key-correct-3" "key-correct-4"
  "key-incorrect-1" "key-incorrect-2"
  "key-modifier-1" "key-modifier-2"
  "click-1" "click-2" "click-3"
  "drag-start" "drag-end"
  "target-spawn-1" "target-spawn-2" "target-spawn-3"
  "target-destroy-1" "target-destroy-2" "target-destroy-3" "target-destroy-4"
  "target-miss"
  "combo-up" "combo-break"
  "groove-enter" "groove-exit"
  "level-up" "level-down"
  "zone-complete" "game-complete"
  "cooldown-start" "cooldown-end"
  "achievement"
  "menu-open" "menu-close"
  "button-hover" "button-click"
)

for f in "${SFX_FILES[@]}"; do
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=mono -t 0.1 -c:a libmp3lame -b:a 128k "sfx/${f}.mp3" -y -loglevel error
  echo "  Created sfx/${f}.mp3"
done

# Music stems (10s loops)
MUSIC_STEMS=("stem-ambience" "stem-bass" "stem-drums" "stem-hihat" "stem-lead")
for f in "${MUSIC_STEMS[@]}"; do
  ffmpeg -f lavfi -i anullsrc=r=44100:cl=stereo -t 10 -c:a libmp3lame -b:a 192k "music/${f}.mp3" -y -loglevel error
  echo "  Created music/${f}.mp3"
done

# Synth samples (12 notes each category)
NOTES=("c2" "d2" "e2" "f2" "g2" "a2" "b2" "c3" "d3" "e3" "f3" "g3")
for n in "${NOTES[@]}"; do
  ffmpeg -f lavfi -i "sine=frequency=$(note_to_freq $n):duration=0.5" -c:a libmp3lame -b:a 128k "synth/bass-${n}.mp3" -y -loglevel error 2>/dev/null || true
done

NOTES=("c3" "d3" "e3" "f3" "g3" "a3" "b3" "c4" "d4" "e4" "f4" "g4")
for n in "${NOTES[@]}"; do
  ffmpeg -f lavfi -i "sine=frequency=$(note_to_freq $n):duration=0.3" -c:a libmp3lame -b:a 128k "synth/hihat-${n}.mp3" -y -loglevel error 2>/dev/null || true
done

NOTES=("c4" "d4" "e4" "f4" "g4" "a4" "b4" "c5" "d5" "e5" "f5" "g5")
for n in "${NOTES[@]}"; do
  ffmpeg -f lavfi -i "sine=frequency=$(note_to_freq $n):duration=0.3" -c:a libmp3lame -b:a 128k "synth/lead-${n}.mp3" -y -loglevel error 2>/dev/null || true
done

NOTES=("c2" "d2" "e2" "f2" "g2" "a2" "b2" "c3" "d3" "e3" "f3" "g3" "a3" "b3" "c4")
for n in "${NOTES[@]}"; do
  ffmpeg -f lavfi -i "sine=frequency=$(note_to_freq $n):duration=0.2" -c:a libmp3lame -b:a 128k "synth/sfx-${n}.mp3" -y -loglevel error 2>/dev/null || true
done

echo "Done! Placeholder audio files generated."

# Helper function (requires bash 4+ or bc)
note_to_freq() {
  case $1 in
    c*) echo "261.63";; c#*|db*) echo "277.18";; d*) echo "293.66";; d#*|eb*) echo "311.13";;
    e*) echo "329.63";; f*) echo "349.23";; f#*|gb*) echo "369.99";; g*) echo "392.00";;
    g#*|ab*) echo "415.30";; a*) echo "440.00";; a#*|bb*) echo "466.16";; b*) echo "493.88";;
    *) echo "440.00";;
  esac
}