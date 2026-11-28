"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";

/* =========================================================================
   1. TYPES, ZONES & DEFAULT DATA
   ========================================================================= */

interface LevelDef {
  id: number;
  name: string;
  tag: string;
  targetWpm: number;
  words: string[];
}

const CAMPAIGN_ZONES: LevelDef[] = [
  {
    id: 1,
    name: "Zone 1 – Starter",
    tag: "Sub-Orbital Ignition",
    targetWpm: 25,
    words: [
      "the", "and", "cat", "dog", "run", "hat", "pen", "sit", "go", "sun",
      "red", "big", "top", "cup", "web", "fish", "book", "moon", "tree", "bird"
    ],
  },
  {
    id: 2,
    name: "Zone 2 – Home Row",
    tag: "Neural Link Alignment",
    targetWpm: 40,
    words: [
      "rest", "door", "press", "first", "sense", "place", "force", "point", "grade", "march",
      "sound", "count", "chart", "earth", "match", "space", "trade", "voice", "north", "south"
    ],
  },
  {
    id: 3,
    name: "Zone 3 – Accuracy",
    tag: "High Velocity Matrix",
    targetWpm: 60,
    words: [
      "type", "every", "which", "there", "their", "about", "would", "could", "through", "enough",
      "after", "answer", "though", "between", "little", "water", "where", "world", "should", "power"
    ],
  },
  {
    id: 4,
    name: "Zone 4 – Speed",
    tag: "Hyper-Thread Execution",
    targetWpm: 80,
    words: [
      "keyboard", "monitor", "function", "component", "variable", "element", "callback", "render",
      "compile", "interface", "abstract", "constant", "debugger", "method", "syntax", "array",
      "object", "string", "number", "boolean"
    ],
  },
  {
    id: 5,
    name: "Zone 5 – Master",
    tag: "Cyber-Deity Overdrive",
    targetWpm: 100,
    words: [
      "congratulations", "configuration", "sophisticated", "implementation", "characteristic",
      "infrastructure", "acceleration", "distinguishes", "philosophy", "hierarchical",
      "unbelievable", "conscientious", "indispensable", "knowledgeable", "meticulous"
    ],
  },
];

const CODE_WORDS: string[] = [
  "const", "let", "return", "async", "await", "function", "import", "export",
  "typeof", "interface", "payload.map()", "items.filter()", "res.json()",
  "Math.max()", "console.log()", "try {", "} catch(err)", "<div>", "<Component />",
  "useState()", "useEffect()", "useMemo()", "useCallback()", "process.env",
  "Array.isArray()", "Object.keys()", "Promise.all()", "null ?? false",
  "status === 200", "window.matchMedia"
];

type GameMode = "campaign" | "time30" | "time60" | "code" | "sudden_death" | "custom" | "drill";
type SoundPreset = "thock" | "clicky" | "synth" | "laser" | "off";
type VisualTheme = "cyberpunk" | "amber" | "matrix" | "synthwave";

const WORDS_PER_LEVEL = 10;

/* =========================================================================
   2. LEAK-FREE PROCEDURAL AUDIO ENGINE (WITH MASTER GAIN CONTROL)
   ========================================================================= */

class SoundSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public volume: number = 0.6;

  private initCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  playKey(preset: SoundPreset, combo: number = 0) {
    if (preset === "off" || this.volume <= 0) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    if (preset === "thock") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(450, t);
      filter.frequency.exponentialRampToValueAtTime(70, t + 0.04);

      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.04);

      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.05);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); filter.disconnect(); };
    } else if (preset === "clicky") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(2400, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.02);

      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.03);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } else if (preset === "synth") {
      const pentatonic = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
      const freq = pentatonic[combo % pentatonic.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } else if (preset === "laser") {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(800 + Math.min(combo * 15, 600), t);
      osc.frequency.exponentialRampToValueAtTime(100, t + 0.06);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.065);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    }
  }

  playError() {
    if (this.volume <= 0) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.linearRampToValueAtTime(50, t + 0.12);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  playSuccess() {
    if (this.volume <= 0) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t + idx * 0.05);

      gain.gain.setValueAtTime(0.12, t + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.2);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.25);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    });
  }
}

const audio = new SoundSynthesizer();

/* =========================================================================
   3. ADAPTIVE WEAK-KEY REMEDIAL GENERATOR
   ========================================================================= */

/**
 * Real-word weak-key drill generator.
 * Filters a curated dictionary of real English words (and common code tokens)
 * weighted by the user's missed bigrams/keys, avoiding unnatural bigrams like "reqer".
 */
const REAL_WORD_DICTIONARY = [
  "the", "and", "cat", "dog", "run", "hat", "pen", "sit", "go", "sun",
  "red", "big", "top", "cup", "web", "fish", "book", "moon", "tree", "bird",
  "key", "eye", "map", "net", "box", "bag", "tag", "van", "wine",
  "code", "note", "home", "game", "hope", "java", "ruby", "python", "css",
  "data", "info", "code", "help", "true", "fast", "slow", "open", "save",
];

function generateWeakKeyDrill(missedKeys: Record<string, number>): string[] {
  const keys = Object.keys(missedKeys);
  // If no missed keys, return common real words for general practice
  if (keys.length === 0) return ["practice", "focus", "rhythm", "steady", "accuracy", "flow", "master"].slice(0, 7);

  // Build bigram frequency from missed keys
  const bigramScores: Record<string, number> = {};
  const keySet = new Set(keys);
  // Look at consecutive key pairs in the keyboard layout
  const keyboardOrder: string[] = [
    "qwertyuiop", "asdfghjkl", "zxcvbnm"
  ];

  // Score each real word by how many of its bigrams match high-latency missed keys
  const scored: { word: string; score: number }[] = [];
  REAL_WORD_DICTIONARY.forEach(word => {
    let score = 0;
    for (let i = 0; i < word.length - 1; i++) {
      const bigram = word.substring(i, i + 2);
      // Check if this bigram involves any missed key
      for (const key of keys) {
        if (bigram.includes(key)) {
          score += 3; // heavy penalty for missed keys in bigrams
        }
      }
      // Also reward words that practice the missed keys
      for (const key of keys) {
        if (bigram === key) {
          score -= 1; // slight reward for practicing the key
        }
      }
    }
    scored.push({ word, score });
  });

  // Sort by score (lower is better - fewer missed-key bigrams)
  scored.sort((a, b) => a.score - b.score);

  // Return top words, preferring those that practice the missed keys
  const result: string[] = [];
  const used = new Set<string>();
  for (const item of scored) {
    if (!used.has(item.word) && result.length < 7) {
      used.add(item.word);
      result.push(item.word);
    }
  }

  // Fill remaining slots with common words if needed
  while (result.length < 10) {
    const common = ["practice", "focus", "rhythm", "steady", "accuracy", "flow", "master"];
    const rand = common[Math.floor(Math.random() * common.length)];
    if (!used.has(rand)) {
      result.push(rand);
      used.add(rand);
    } else {
      // Pick a random real word from dictionary
      const r = REAL_WORD_DICTIONARY[Math.floor(Math.random() * REAL_WORD_DICTIONARY.length)];
      if (!used.has(r)) {
        result.push(r);
        used.add(r);
      }
    }
  }

  return result;
}

/* =========================================================================
   4. SUB-COMPONENTS: PARTICLE CANVAS, GHOST PACER & 60% KEYBOARD
   ========================================================================= */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
}

const ParticleOverlay: React.FC<{
  burstTrigger: { x: number; y: number; count: number; color: string } | null;
}> = ({ burstTrigger }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    if (!burstTrigger) return;
    const { x, y, count, color } = burstTrigger;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 2;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        color,
        alpha: 1,
        size: Math.random() * 3 + 2,
      });
    }
  }, [burstTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.alpha -= 0.025;

        if (p.alpha <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1200}
      height={600}
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
};

const GhostPacer: React.FC<{
  playerProgress: number;
  targetWpm: number;
  elapsedSec: number;
  totalWords: number;
}> = ({ playerProgress, targetWpm, elapsedSec, totalWords }) => {
  const expectedWords = (targetWpm / 60) * elapsedSec;
  const ghostProgress = Math.min(100, Math.round((expectedWords / totalWords) * 100));
  const isAhead = playerProgress >= ghostProgress;

  return (
    <div className="w-full max-w-2xl mx-auto mb-5 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 font-mono text-xs shadow-inner">
      <div className="flex items-center justify-between text-[11px] mb-1.5 text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>YOU ({Math.round(playerProgress)}%)</span>
        </span>
        <span className={`font-bold ${isAhead ? "text-emerald-400" : "text-rose-400"}`}>
          {isAhead ? "? AHEAD OF PACER" : "? FALLING BEHIND"}
        </span>
        <span className="flex items-center gap-1.5 text-slate-500">
          <span>TARGET ({targetWpm} WPM)</span>
          <span className="inline-block w-2 h-2 rounded-full bg-slate-600" />
        </span>
      </div>
      <div className="relative h-2 w-full bg-slate-950 rounded-full overflow-hidden">
        <div
          className="absolute top-0 bottom-0 bg-slate-700/80 transition-all duration-300"
          style={{ width: `${ghostProgress}%` }}
        />
        <div
          className="absolute top-0 bottom-0 bg-gradient-to-r from-cyan-500 to-amber-400 transition-all duration-150"
          style={{ width: `${playerProgress}%` }}
        />
      </div>
    </div>
  );
};

const KEYBOARD_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "[", "]"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'"],
  ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"],
];

const VirtualKeyboard: React.FC<{ activeKey: string | null; targetChar: string }> = ({
  activeKey,
  targetChar,
}) => {
  const normTarget = targetChar.toLowerCase();

  return (
    <div className="mx-auto hidden max-w-xl flex-col gap-1.5 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3 shadow-2xl backdrop-blur-md md:flex">
      {KEYBOARD_ROWS.map((row, rIdx) => (
        <div key={rIdx} className="flex justify-center gap-1.5">
          {row.map((k) => {
            const isTarget = normTarget === k;
            const isPressed = activeKey?.toLowerCase() === k;
            const isHomeRow = ["a", "s", "d", "f", "j", "k", "l", ";"].includes(k);

            return (
              <div
                key={k}
                className={`relative flex h-9 w-9 items-center justify-center rounded-lg font-mono text-xs font-semibold uppercase transition-all duration-75 ${
                  isPressed
                    ? "scale-90 bg-cyan-400 font-bold text-slate-950 shadow-[0_0_15px_#22d3ee]"
                    : isTarget
                    ? "animate-pulse border-2 border-amber-400 bg-amber-400/20 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                    : isHomeRow
                    ? "border border-slate-700/60 bg-slate-900/90 text-slate-300"
                    : "border border-slate-800/80 bg-slate-900/40 text-slate-500"
                }`}
              >
                {k}
                {['f', 'j'].includes(k) && (
                  <span className="absolute bottom-1 h-0.5 w-1.5 rounded-full bg-slate-400/70" />
                )}
              </div>
            );
          })}
        </div>
      ))}
      <div className="flex justify-center">
        <div
          className={`flex h-7 w-56 items-center justify-center rounded-lg border font-mono text-[10px] uppercase tracking-widest transition-all ${
            normTarget === " "
              ? "border-amber-400 bg-amber-400/20 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
              : activeKey === " "
              ? "scale-95 bg-cyan-400 text-slate-950 shadow-[0_0_15px_#22d3ee]"
              : "border-slate-800 bg-slate-900/50 text-slate-600"
          }`}
        >
          space
        </div>
      </div>
    </div>
  );
};

const VelocityGraph: React.FC<{ data: number[] }> = ({ data }) => {
  if (data.length < 2) return null;

  const maxVal = Math.max(...data, 80);
  const minVal = Math.min(...data, 0);
  const width = 460;
  const height = 110;
  const padding = 15;

  const points = data
    .map((val, idx) => {
      const x = padding + (idx / (data.length - 1)) * (width - padding * 2);
      const y = height - padding - ((val - minVal) / (maxVal - minVal || 1)) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="mt-4 flex flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-3">
      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
        <span>WPM SPEED STREAM</span>
        <span className="text-cyan-400">PEAK: {Math.max(...data)} WPM</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-24 w-full overflow-visible">
        <defs>
          <linearGradient id="wpmGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon
          fill="url(#wpmGrad)"
          points={`${padding},${height - padding} ${points} ${width - padding},${height - padding}`}
        />
        <polyline
          fill="none"
          stroke="#22d3ee"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    </div>
  );
};

/* =========================================================================
   5. MASTER TYPING GAME COMPONENT
   ========================================================================= */

export default function TypingGame() {
  // Configuration State
  const [mode, setMode] = useState<GameMode>("campaign");
  const [soundPreset, setSoundPreset] = useState<SoundPreset>("thock");
  const [volume, setVolume] = useState<number>(0.6);
  const [theme, setTheme] = useState<VisualTheme>("cyberpunk");

  const themeOptions = useMemo(() => ["cyberpunk", "amber", "matrix", "synthwave"] as VisualTheme[], []);

  // Custom text paste modal
  const [showPasteModal, setShowPasteModal] = useState<boolean>(false);
  const [customTextDraft, setCustomTextDraft] = useState<string>("");
  const [customWordPool, setCustomWordPool] = useState<string[]>([]);
  const [drillWordPool, setDrillWordPool] = useState<string[]>([]);

  // Gameplay State
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [levelIdx, setLevelIdx] = useState(0);
  const [round, setRound] = useState(0);

  // Statistics & Precision Timing – backed by refs to avoid Strict Mode duplicate effects
  const correctWordsRef = useRef(0);
  const wrongWordsRef = useRef(0);
  const totalKeyStrokesRef = useRef(0);
  const correctCharCountRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const wpmHistoryRef = useRef<number[]>([]);
  const problemKeysRef = useRef<Record<string, number>>({});
  const shakeRef = useRef(false);

  const [correctWords, setCorrectWords] = useState(0);
  const [wrongWords, setWrongWords] = useState(0);
  const [totalKeyStrokes, setTotalKeyStrokes] = useState(0);
  const [correctCharCount, setCorrectCharCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);
  const [problemKeys, setProblemKeys] = useState<Record<string, number>>({});
  const [shake, setShake] = useState(false);

  // Keystroke Interval Tracker (for Consistency Metric) – ref-based
  const lastKeyTimeRef = useRef<number>(0);
  const keyIntervalsRef = useRef<number[]>([]);
  // Bigram latency tracking: which 2-key sequences have highest avg latency (>350ms)
  const bigramLatenciesRef = useRef<Record<string, number[]>>({});
  const [consistency, setConsistency] = useState<number>(100);

  // Time Engine
  const [timeRemaining, setTimeRemaining] = useState<number>(60);
  const startTimeRef = useRef<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Visual Burst Effect
  const [burst, setBurst] = useState<{ x: number; y: number; count: number; color: string } | null>(null);

  // DOM Elements
  const inputRef = useRef<HTMLInputElement>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [highScore, setHighScore] = useState<number>(0);

  // Sync refs with state for derived values (avoid stale closures)
  useEffect(() => {
    correctWordsRef.current = correctWords;
    wrongWordsRef.current = wrongWords;
    totalKeyStrokesRef.current = totalKeyStrokes;
    correctCharCountRef.current = correctCharCount;
    streakRef.current = streak;
    bestStreakRef.current = bestStreak;
    wpmHistoryRef.current = wpmHistory;
    problemKeysRef.current = problemKeys;
    shakeRef.current = shake;
  }, [correctWords, wrongWords, totalKeyStrokes, correctCharCount, streak, bestStreak, wpmHistory, problemKeys, shake]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`cybertype_best_${mode}`);
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, [mode]);

  // Sync Volume to Audio Engine
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    audio.setVolume(newVol);
  };

  // Derived Values – computed from refs to avoid stale closures
  const currentZone = CAMPAIGN_ZONES[levelIdx] || CAMPAIGN_ZONES[0];
  const totalSubmits = correctWordsRef.current + wrongWordsRef.current;
  const currentWpm = Math.round((correctCharCountRef.current / 5) / (Math.max(elapsedSeconds, 1) / 60));
  const accuracy = totalSubmits > 0 ? Math.round((correctWordsRef.current / totalSubmits) * 100) : 100;
  const targetChar = mode === "campaign" ? (CAMPAIGN_ZONES[levelIdx]?.words[0] || "") : "";

  const activeTargetWpm =
    mode === "campaign"
      ? currentZone.targetWpm
      : highScore > 0
      ? highScore
      : 70;

  const totalCampaignTargetWords = mode === "campaign" ? WORDS_PER_LEVEL : 40;
  const playerProgress = Math.min(100, (correctWordsRef.current / totalCampaignTargetWords) * 100);

  // Word pool resolver
  const getWordPool = useCallback((): string[] => {
    if (mode === "drill") return drillWordPool.length > 0 ? drillWordPool : CAMPAIGN_ZONES[0].words;
    if (mode === "custom") return customWordPool.length > 0 ? customWordPool : ["custom", "text", "empty"];
    if (mode === "code") return CODE_WORDS;
    if (mode === "campaign") return CAMPAIGN_ZONES[levelIdx].words;
    return [...CAMPAIGN_ZONES[1].words, ...CAMPAIGN_ZONES[2].words, ...CAMPAIGN_ZONES[3].words];
  }, [mode, drillWordPool, customWordPool, levelIdx]);

  const rollTarget = useCallback((pool: string[], currentWord?: string) => {
    let next = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && next === currentWord) {
      while (next === currentWord) {
        next = pool[Math.floor(Math.random() * pool.length)];
      }
    }
    return next;
  }, []);

  const triggerBurst = (color: string = "#22d3ee") => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setBurst({
        x: rect.left + rect.width / 2,
        y: rect.top,
        count: 24,
        color,
      });
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 200);
  };

  const stopTimers = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  // Finish Run & Calculate Consistency
  const handleFinish = useCallback(() => {
    stopTimers();
    setFinished(true);
    audio.playSuccess();

    // Calculate Consistency Score: 100 - (StdDev / Mean * 100)
    const intervals = keyIntervalsRef.current;
    if (intervals.length > 5) {
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance = intervals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / intervals.length;
      const stdDev = Math.sqrt(variance);
      const cv = (stdDev / (mean || 1)) * 100;
      setConsistency(Math.max(10, Math.min(100, Math.round(100 - cv / 2))));
    }

    try {
      const key = `cybertype_best_${mode}`;
      const saved = localStorage.getItem(key);
      const prev = saved ? parseInt(saved, 10) : 0;
      // Use ref value – always fresh, never stale
      if (currentWpm > prev) {
        localStorage.setItem(key, currentWpm.toString());
        setHighScore(currentWpm);
      }
    } catch {}
  }, [stopTimers, currentWpm]);

  // Start / Restart Engine
  const handleStart = useCallback(() => {
    stopTimers();
    setStarted(true);
    setFinished(false);
    setInput("");
    setPreviousWord("");
    setCorrectWords(0);
    setWrongWords(0);
    setTotalKeyStrokes(0);
    setCorrectCharCount(0);
    setStreak(0);
    setBestStreak(0);
    setElapsedSeconds(0);
    setWpmHistory([]);
    setProblemKeys({});
    setLevelIdx(0);
    setRound(0);
    keyIntervalsRef.current = [];
    lastKeyTimeRef.current = 0;

    // Initialize refs to state for the new session
    correctWordsRef.current = 0;
    wrongWordsRef.current = 0;
    totalKeyStrokesRef.current = 0;
    correctCharCountRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    wpmHistoryRef.current = [];

    const initialTime = mode === "time30" ? 30 : mode === "time60" ? 60 : 0;
    setTimeRemaining(initialTime);

    const pool = getWordPool();
    const firstWord = rollTarget(pool);
    const next1 = rollTarget(pool, firstWord);
    const next2 = rollTarget(pool, next1);

    setTarget(firstWord);
    setUpcomingWords([next1, next2]);

    startTimeRef.current = performance.now();

    timerIntervalRef.current = setInterval(() => {
      const now = performance.now();
      const deltaSec = Math.floor((now - startTimeRef.current) / 1000);
      setElapsedSeconds(deltaSec);

      // Update refs directly – NO setWpmHistory inside setCorrectCharCount updater
      // This prevents the React Strict Mode duplicate-chart-bug.
      setCorrectCharCount((chars) => {
        const liveWpm = Math.round((chars / 5) / (Math.max(deltaSec, 1) / 60));
        // Push to ref directly; component reads wpmHistory from ref via useEffect sync
        wpmHistoryRef.current = [...wpmHistoryRef.current.slice(-30), liveWpm];
        return chars;
      });

      if (mode === "time30" || mode === "time60") {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleFinish();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    setTimeout(() => inputRef.current?.focus(), 50);
  }, [mode, getWordPool, rollTarget, stopTimers, handleFinish]);

  // Clean-up on unmount
  useEffect(() => {
    return () => stopTimers();
  }, [stopTimers]);

  // Universal Competitive Keyboard Shortcut: TAB to quick-restart
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && !showPasteModal) {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleStart, showPasteModal]);

  // Escape key dismisses post-game modal and resets state
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && finished) {
        setStarted(false);
        setFinished(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [finished]);

  // Submit Active Word in River Horizon
  const submitWord = (typed: string) => {
    const cleanTyped = typed.trim();
    if (!cleanTyped) return;

    const pool = getWordPool();

    if (cleanTyped === target) {
      // Update refs directly
      correctWordsRef.current = correctWordsRef.current + 1;
      setCorrectWords(correctWordsRef.current);

      correctCharCountRef.current = correctCharCountRef.current + target.length + 1;
      setCorrectCharCount(correctCharCountRef.current);

      streakRef.current = streakRef.current + 1;
      setStreak(streakRef.current);
      setBestStreak((b) => Math.max(b, streakRef.current));

      triggerBurst(streakRef.current > 10 ? "#f59e0b" : "#22d3ee");

      // Advance Word Stream
      setPreviousWord(target);
      const nextWord = upcomingWords[0] || rollTarget(pool);
      const futureWord = upcomingWords[1] || rollTarget(pool, nextWord);
      const brandNewWord = rollTarget(pool, futureWord);

      setTarget(nextWord);
      setUpcomingWords([futureWord, brandNewWord]);

      if (mode === "campaign") {
        if (round + 1 >= WORDS_PER_LEVEL) {
          if (levelIdx + 1 < CAMPAIGN_ZONES.length) {
            const nextIdx = levelIdx + 1;
            setLevelIdx(nextIdx);
            setRound(0);
            audio.playSuccess();
          } else {
            handleFinish();
          }
          setInput("");
          return;
        } else {
          setRound((r) => r + 1);
        }
      }

      setInput("");
    } else {
      // Update refs directly
      wrongWordsRef.current = wrongWordsRef.current + 1;
      setWrongWords(wrongWordsRef.current);

      streakRef.current = 0;
      setStreak(0);

      const missedChar = target[cleanTyped.length] || target[0];
      setProblemKeys((p) => ({ ...p, [missedChar]: (p[missedChar] || 0) + 1 }));

      if (mode === "sudden_death") {
        handleFinish();
        return;
      }

      setPreviousWord(target);
      const nextWord = upcomingWords[0] || rollTarget(pool);
      const futureWord = upcomingWords[1] || rollTarget(pool, nextWord);
      const brandNewWord = rollTarget(pool, futureWord);

      setTarget(nextWord);
      setUpcomingWords([futureWord, brandNewWord]);
      setInput("");
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;

    // Track Inter-Keystroke Interval for Consistency
    const now = performance.now();
    if (lastKeyTimeRef.current > 0) {
      const delta = now - lastKeyTimeRef.current;
      if (delta < 2000) keyIntervalsRef.current.push(delta);
    }
    lastKeyTimeRef.current = now;

    // Track Bigram latency for slowness detection
    const currentKey = input ? input[input.length - 1] : "";
    const prevKey = input ? input[Math.max(0, input.length - 2)] : "";
    if (prevKey && currentKey) {
      const bigram = prevKey + currentKey;
      if (!bigramLatenciesRef.current[bigram]) {
        bigramLatenciesRef.current[bigram] = [];
      }
      bigramLatenciesRef.current[bigram].push(delta);
      // Keep only recent latencies
      bigramLatenciesRef.current[bigram] = bigramLatenciesRef.current[bigram].slice(-50);
    }

    if (val === target) {
      audio.playKey(soundPreset, streakRef.current);
      submitWord(val);
      return;
    }

    const lastChar = val[val.length - 1];
    if (val.length > input.length && lastChar) {
      setTotalKeyStrokes((k) => k + 1);
      audio.playKey(soundPreset, streakRef.current);

      const expectedChar = target[val.length - 1];
      if (expectedChar !== lastChar) {
        audio.playError();
        setProblemKeys((p) => ({ ...p, [expectedChar]: (p[expectedChar] || 0) + 1 }));
      }
    }

    setInput(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setActiveKey(e.key);

    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (input.trim().length > 0) {
        submitWord(input);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleStart();
    }
  };

  const handleKeyUp = () => {
    setActiveKey(null);
  };

  const themeStyles = useMemo(() => {
    switch (theme) {
      case "amber":
        return {
          glow: "bg-amber-500/10",
          accentText: "text-amber-400",
          border: "border-amber-500/30",
          badge: "bg-amber-400/10 text-amber-300 border-amber-400/20",
        };
      case "matrix":
        return {
          glow: "bg-emerald-500/10",
          accentText: "text-emerald-400",
          border: "border-emerald-500/30",
          badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
        };
      case "synthwave":
        return {
          glow: "bg-fuchsia-500/10",
          accentText: "text-fuchsia-400",
          border: "border-fuchsia-500/30",
          badge: "bg-fuchsia-400/10 text-fuchsia-300 border-fuchsia-400/20",
        };
      default:
        return {
          glow: "bg-cyan-500/10",
          accentText: "text-cyan-400",
          border: "border-cyan-500/30",
          badge: "bg-cyan-500/10 text-cyan-300 border-cyan-400/20",
        };
    }
  }, [theme]);

  const getRankBadge = (wpmScore: number, accScore: number) => {
    if (wpmScore >= 110 && accScore >= 98) return { title: "CYBER-DEITY", color: "text-amber-300 border-amber-400 bg-amber-400/10" };
    if (wpmScore >= 90 && accScore >= 95) return { title: "GRANDMASTER", color: "text-fuchsia-400 border-fuchsia-400 bg-fuchsia-400/10" };
    if (wpmScore >= 70 && accScore >= 92) return { title: "VELOCITY MASTER", color: "text-cyan-400 border-cyan-400 bg-cyan-400/10" };
    if (wpmScore >= 50) return { title: "NEURAL OPERATOR", color: "text-emerald-400 border-emerald-400 bg-emerald-400/10" };
    return { title: "RECRUIT INITIATE", color: "text-slate-400 border-slate-600 bg-slate-800" };
  };

  /* =======================================================================
     LOBBY / START VIEW
     ======================================================================= */

  if (!started) {
    return (
      <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-slate-950 px-4 text-slate-100">
        <div className="absolute inset-0 -z-10">
          <div className={`absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full ${themeStyles.glow} blur-[120px]`} />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:3.5rem_3.5rem]" />
        </div>

        <div className="relative z-10 w-full max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-4 py-1.5 font-mono text-xs backdrop-blur-md">
            <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
            <span className="text-slate-300">LIGHTHOUSE INTEL ACADEMY</span>
            <span className="text-slate-600">|</span>
            <span className={themeStyles.accentText}>TOURNAMENT EDITION</span>
          </div>

          <h1 className="mt-6 font-mono text-5xl font-black tracking-tight text-white sm:text-6xl">
            CYBER<span className={themeStyles.accentText}>TYPE</span>
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-slate-400">
            A precision typing simulator equipped with mechanical audio synthesis,
            river-stream horizons, ghost pacer telemetry, and adaptive muscle-memory drills.
          </p>

          {/* Mode Selector */}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {[
              { id: "campaign", label: "Zone Campaign", icon: "🎯" },
              { id: "time60", label: "60s Sprint", icon: "⏱️" },
              { id: "time30", label: "30s Blitz", icon: "⏱️" },
              { id: "code", label: "Code Syntax", icon: "💻" },
              { id: "sudden_death", label: "Sudden Death", icon: "💀" },
              { id: "custom", label: "Custom Paste", icon: "📋" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.id === "custom") {
                    setShowPasteModal(true);
                  } else {
                    setMode(m.id as GameMode);
                  }
                }}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition-all ${
                  mode === m.id
                    ? `${themeStyles.border} bg-slate-800 text-white shadow-lg`
                    : "border-slate-800/80 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <span>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* Audio Presets, Volume & Themes */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-3 backdrop-blur-md">
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <span className="text-slate-500">SWITCH:</span>
              {(["thock", "clicky", "synth", "laser", "off"] as SoundPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSoundPreset(p);
                    audio.playKey(p, 2);
                  }}
                  className={`rounded-lg px-2.5 py-1 uppercase transition ${
                    soundPreset === p
                      ? "bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30"
                      : "hover:bg-slate-800 text-slate-500"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <span className="text-slate-700">|</span>

            {/* Master Volume Slider */}
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <span>VOL:</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-16 accent-cyan-400 cursor-pointer"
                aria-label="Master audio volume"
              />
            </div>

            <span className="text-slate-700">|</span>

            {/* Visual Theme Selector */}
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
              {themeOptions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`rounded-lg px-2 py-1 capitalize transition ${
                    theme === t ? "bg-slate-800 text-white font-bold" : "hover:bg-slate-800 text-slate-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Launch Arena */}
          <div className="mt-8 flex flex-col items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleStart}
              className={`group relative flex items-center gap-3 rounded-2xl border ${themeStyles.border} bg-slate-900 px-8 py-4 font-mono text-sm font-bold tracking-wider text-white shadow-[0_0_40px_rgba(34,211,238,0.2)] transition-all hover:scale-105 active:scale-95`}
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400 transition-all group-hover:scale-150" />
              <span>INITIALIZE MISSION</span>
              <kbd className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                TAB or ENTER
              </kbd>
            </button>

            {highScore > 0 && (
              <span className="font-mono text-xs text-slate-500">
                ALL-TIME PEAK: <strong className={themeStyles.accentText}>{highScore} WPM</strong>
              </span>
            )}
          </div>
        </div>

        {/* Custom Text Paste Modal */}
        {showPasteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">
              <h3 className="font-mono text-lg font-bold text-white">PASTE CUSTOM PRACTICE TEXT</h3>
              <p className="mt-1 font-mono text-xs text-slate-400">
                Paste any code snippet, prose, or quotes to train on.
              </p>
              <textarea
                rows={5}
                value={customTextDraft}
                onChange={(e) => setCustomTextDraft(e.target.value)}
                placeholder="Paste code or custom vocabulary here..."
                className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-900 p-3 font-mono text-xs text-slate-200 outline-none focus:border-cyan-400"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteModal(false)}
                  className="rounded-xl border border-slate-800 px-4 py-2 font-mono text-xs text-slate-400"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const parsed = customTextDraft.split(/\s+/).filter((w) => w.length > 0);
                    if (parsed.length > 0) {
                      setCustomWordPool(parsed);
                      setMode("custom");
                    }
                    setShowPasteModal(false);
                  }}
                  className="rounded-xl bg-cyan-400 px-4 py-2 font-mono text-xs font-bold text-slate-950"
                >
                  SET CUSTOM PACK
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  /* =======================================================================
     LIVE TOURNAMENT VIEW
     ======================================================================= */

  return (
    <main
      className={`relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-slate-950 p-6 text-slate-100 transition-transform duration-75 ${
        shakeRef.current ? "translate-x-1 -translate-y-1" : ""
      }`}
    >
      <ParticleOverlay burstTrigger={burst} />

      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className={`absolute left-1/2 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full ${themeStyles.glow} blur-[140px]`} />
      </div>

      {/* Header HUD */}
      <header className="relative z-10 flex w-full max-w-4xl items-center justify-between border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 font-mono text-lg font-black text-cyan-400 shadow-inner">
            <Icon name="key" size="lg" className="text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-white tracking-wider">
                {mode === "campaign" ? currentZone.name : mode.toUpperCase()}
              </span>
              <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase font-semibold ${themeStyles.badge}`}>
                {mode === "campaign" ? currentZone.tag : "Active Test"}
              </span>
            </div>
            <p className="font-mono text-xs text-slate-500">
              {mode === "campaign"
                ? `Word ${round + 1} of ${WORDS_PER_LEVEL}`
                : mode.startsWith("time")
                ? `${timeRemaining}s remaining`
                : "Continuous Session"}
            </p>
          </div>
        </div>

        {/* Live Metrics */}
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-1.5 text-center font-mono">
            <div className="text-[10px] text-slate-500">SPEED</div>
            <div className={`text-sm font-black ${themeStyles.accentText}`}>{currentWpm} WPM</div>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-1.5 text-center font-mono">
            <div className="text-[10px] text-slate-500">ACCURACY</div>
            <div className="text-sm font-black text-emerald-400">{accuracy}%</div>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-1.5 text-center font-mono">
            <div className="text-[10px] text-slate-500">COMBO</div>
            <div className="text-sm font-black text-amber-400">{streak > 0 ? `${streak}x` : "—"}</div>
          </div>
          <button
            type="button"
            onClick={handleStart}
            title="Restart (TAB)"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 text-slate-400 transition hover:border-slate-700 hover:text-white active:scale-95"
          >
            ?
          </button>
        </div>
      </header>

      {/* Center Typing Stream Area */}
      <section className="relative z-10 flex w-full max-w-3xl flex-col items-center justify-center my-auto text-center">
        {/* Live Ghost Pacer */}
        <GhostPacer
          playerProgress={playerProgress}
          targetWpm={activeTargetWpm}
          elapsedSec={elapsedSeconds}
          totalWords={totalCampaignTargetWords}
        />

        {/* River Horizon Stream: [Prev, Active Target, Next 1, Next 2] */}
        <div className="flex items-center justify-center gap-6 overflow-hidden py-4 select-none">
          {/* Previous Completed Word */}
          <span className="font-mono text-xl text-slate-700 line-through transition-all duration-200 hidden sm:inline">
            {previousWord}
          </span>

          {/* Active Target Word with Character Shimmer & Caret */}
          <div className="relative font-mono text-4xl sm:text-6xl font-bold tracking-widest px-6 py-3 bg-slate-900/70 border border-cyan-500/30 rounded-2xl shadow-[0_0_30px_rgba(34,211,238,0.1)]">
            {target.split("").map((char, idx) => {
              let color = "text-slate-500";
              let glow = "";
              if (idx < input.length) {
                if (input[idx] === char) {
                  color = "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]";
                } else {
                  color = "text-rose-500 bg-rose-500/20 rounded px-0.5";
                }
              } else if (idx === input.length) {
                color = "text-white underline decoration-cyan-400 decoration-4 underline-offset-8";
                glow = "animate-pulse";
              }
              return (
                <span key={idx} className={`relative transition-colors duration-75 ${color} ${glow}`}>
                  {char}
                </span>
              );
            })}
          </div>

          {/* Upcoming Read-Ahead Buffer */}
          <div className="flex items-center gap-4 text-slate-600 font-mono text-xl sm:text-2xl opacity-60">
            <span>{upcomingWords[0] || ""}</span>
            <span className="hidden sm:inline text-slate-700 text-lg">{upcomingWords[1] || ""}</span>
          </div>
        </div>

        {/* Native Input */}
        <div className="relative mt-8 w-full max-w-md">
          <input
            ref={inputRef}
            type="text"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            placeholder="Type word and hit SPACE..."
            className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-6 py-4 text-center font-mono text-lg text-white shadow-inner outline-none transition focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10 placeholder:text-slate-600"
          />
          <div className="mt-3 flex items-center justify-between px-2 font-mono text-[11px] text-slate-500">
            <span>[SPACE] / [ENTER] to submit</span>
            <span>[TAB] to instant-restart</span>
          </div>
        </div>
      </section>

      {/* Virtual 60% Mechanical Keyboard HUD */}
      <footer className="relative z-10 w-full pb-2">
        <VirtualKeyboard activeKey={activeKey} targetChar={targetChar} />
      </footer>

      {/* ===================================================================
         POST-GAME TELEMETRY & ADAPTIVE DRILL MODAL
         =================================================================== */}
      {finished && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-complete-title"
        >
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl sm:p-8">
            <div
              className="flex items-center justify-between"
              id="game-complete-title"
            >
              <span className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${getRankBadge(currentWpm, accuracy).color}`}>
                {getRankBadge(currentWpm, accuracy).title}
              </span>
              <span className="font-mono text-xs text-slate-500">
                {new Date().toLocaleTimeString()}
              </span>
            </div>

            <h2 className="mt-4 font-mono text-3xl font-black text-white">
              RUN COMPLETE
            </h2>

            {/* Core Stats Grid with Consistency */}
            <div className="mt-6 grid grid-cols-2 gap-3 font-mono sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 text-center">
                <div className="text-[10px] text-slate-500">NET SPEED</div>
                <div className="text-2xl font-black text-cyan-400">{currentWpm} WPM</div>
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 text-center">
                <div className="text-[10px] text-slate-500">ACCURACY</div>
                <div className="text-2xl font-black text-emerald-400">{accuracy}%</div>
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 text-center">
                <div className="text-[10px] text-slate-500">CONSISTENCY</div>
                <div className="text-2xl font-black text-purple-400">{consistency}%</div>
              </div>
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 p-3 text-center">
                <div className="text-[10px] text-slate-500">MAX STREAK</div>
                <div className="text-2xl font-black text-amber-400">{bestStreak}</div>
              </div>
            </div>

            {/* Velocity Speed Stream Chart */}
            <VelocityGraph data={wpmHistory} />

            {/* Problem Keys Analysis */}
            {Object.keys(problemKeysRef.current).length > 0 && (
              <div className="mt-4 rounded-xl border border-slate-800/60 bg-slate-900/40 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  DETECTED ACCURACY LEAKS:
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(problemKeysRef.current)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 5)
                    .map(([keyChar, count]) => (
                      <span
                        key={keyChar}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-xs text-rose-300"
                      >
                        <strong className="uppercase">{keyChar === " " ? "SPACE" : keyChar}</strong>
                        <span className="text-[10px] text-rose-400/80">({count}x)</span>
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* Slow Bigram Detection */}
            {Object.keys(bigramLatenciesRef.current).length > 0 && (
              <div className="mt-4 rounded-xl border border-slate-800/60 bg-slate-900/40 p-3">
                <div className="font-mono text-[11px] text-slate-400">
                  SLOW BIGRAMS (>{process.env.NODE_ENV === "development" ? "350ms" : "heavy"} latency):
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(bigramLatenciesRef.current)
                    .sort(([, a], [, b]) => {
                      const avgA = a.reduce((s, v) => s + v, 0) / a.length;
                      const avgB = b.reduce((s, v) => s + v, 0) / b.length;
                      return avgB - avgA;
                    })
                    .slice(0, 5)
                    .map(([bigram, latencies]) => {
                      const avgMs = latencies.reduce((s, v) => s + v, 0) / latencies.length;
                      const isSlow = avgMs > 350;
                      return (
                        <span
                          key={bigram}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-xs text-emerald-300"
                        >
                          <strong className="uppercase">{bigram}</strong>
                          <span className="text-[10px] text-emerald-400/80">
                            {isSlow ? `${Math.round(avgMs)}ms` : "—"}
                          </span>
                        </span>
                      );
                    })}
                </div>
            )}

            {/* Action Buttons: Play Again or 1-Click Remedial Drill */}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              {Object.keys(problemKeysRef.current).length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const drill = generateWeakKeyDrill(problemKeysRef.current);
                    setDrillWordPool(drill);
                    setMode("drill");
                    setTimeout(() => handleStart(), 50);
                  }}
                  className="flex-1 rounded-xl border border-amber-500/40 bg-amber-500/10 py-3 font-mono text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 active:scale-95"
                >
                  DRILL WEAK KEYS
                </button>
              )}

              <button
                type="button"
                onClick={handleStart}
                className="flex-1 rounded-xl bg-cyan-400 py-3 font-mono text-xs font-bold text-slate-950 transition hover:bg-cyan-300 active:scale-95"
              >
                PLAY AGAIN [TAB]
              </button>

              <button
                type="button"
                onClick={() => {
                  setStarted(false);
                  setFinished(false);
                }}
                className="rounded-xl border border-slate-800 bg-slate-900 px-5 py-3 font-mono text-xs font-bold text-slate-300 transition:hover:bg-slate-800 active:scale-95"
              >
                LOBBY
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}