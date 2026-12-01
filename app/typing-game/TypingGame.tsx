/* =========================================================================
   1. IMPORTS & TYPE DEFINITIONS
   ========================================================================= */
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Icon, type IconName } from "@/components/ui/ui";
import { useRouter } from "next/navigation";

/** Game modes available in the typing game. */
export type GameMode = "campaign" | "time30" | "time60" | "code" | "paragraph" | "sudden_death";

/** Word pool types for the typing game. */
export type WordPool = string[];

/** Configuration for a typing game session. */
export interface GameConfig {
  mode: GameMode;
  duration: number; // in seconds
  targetWpm: number;
}

/* =========================================================================
   2. CORE STATE MANAGEMENT WITH REFS (STRICT MODE SAFE)
   ========================================================================= */

/** Ref-based state to prevent React Strict Mode duplicate-render bugs. */
const correctWordsRef = useRef(0);
const wrongWordsRef = useRef(0);
const totalKeyStrokesRef = useRef(0);
const correctCharCountRef = useRef(0);
const streakRef = useRef(0);
const bestStreakRef = useRef(0);
const wpmHistoryRef = useRef<number[]>([]);
const problemKeysRef = useRef<Record<string, number>>({});
const bigramLatenciesRef = useRef<Record<string, number[]>>({});
const shakeRef = useRef(false);
const activeKeyRef = useRef<string | null>(null);
const fingerColorMapRef = useRef<Record<string, string>>({
  q: "#0284C7", w: "#D97706", e: "#059669", r: "#0284C7", t: "#0284C7",
  y: "#0891B2", u: "#0D9488", i: "#4338CA", o: "#4338CA", p: "#EA580C",
  a: "#475569", s: "#475569", d: "#475569", f: "#475569", g: "#475569",
  h: "#0D9488", j: "#0D9488", k: "#0D9488", l: "#EA580C", z: "#475569",
  x: "#475569", c: "#475569", v: "#475569", b: "#475569", n: "#0891B2", m: "#EA580C"
});

/* =========================================================================
   3. REAL ENGLISH WORD DICTIONARY (REPLACES PSUEDO-WORDS)
   ========================================================================= */

/** Curated dictionary of real English words for drill generation.
 * No pseudo-words or artificial constructions. */
const REAL_WORD_DICTIONARY = [
  "the", "and", "cat", "dog", "run", "hat", "pen", "sit", "go", "sun",
  "red", "big", "top", "cup", "web", "fish", "book", "moon", "tree", "bird",
  "key", "eye", "map", "net", "box", "bag", "tag", "van", "wine",
  "code", "note", "home", "game", "hope", "java", "ruby", "python", "css",
  "data", "info", "code", "help", "true", "fast", "slow", "open", "save",
  "true", "false", "this", "that", "with", "have", "was", "were", "been",
  "from", "they", "theirs", "what", "when", "where", "why", "how",
];

/** Generate a weak-key drill using real English words weighted by missed bigrams. */
function generateWeakKeyDrill(missedKeys: Record<string, number>): string[] {
  // If no missed keys, return common real words for general practice
  if (Object.keys(missedKeys).length === 0) {
    return ["practice", "focus", "rhythm", "steady", "accuracy", "flow", "master"]
      .slice(0, 7)
      .map((w) => REAL_WORD_DICTIONARY.includes(w) ? w : "practice");
  }

  // Build bigram frequency from missed keys
  const missedKeysSet = new Set(Object.keys(missedKeys));

  // Score each real word by how many of its bigrams match high-latency missed keys
  const scored: { word: string; score: number }[] = [];
  REAL_WORD_DICTIONARY.forEach((word) => {
    let score = 0;
    for (let i = 0; i < word.length - 1; i++) {
      const bigram = word.substring(i, i + 2);
      // Check if this bigram involves any missed key
      for (const key of missedKeysSet) {
        if (bigram.includes(key)) {
          score += 3; // heavy penalty for missed keys in bigrams
        }
      }
      // Also reward words that practice the missed keys
      for (const key of missedKeysSet) {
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
  });

  // Fill remaining slots with common real words if needed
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
   4. TYPING GAME COMPONENT
   ========================================================================= */

export default function TypingGame() {
  // Configuration State
  const [mode, setMode] = useState<GameMode>("campaign");
  const [soundPreset, setSoundPreset] = useState<SoundPreset>("thock");
  const [volume, setVolume] = useState(80);

  // Core Game State (ref-based to prevent Strict Mode bugs)
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [mode, setMode] = useState<GameMode>("campaign");

  // Time State (ref-based)
  const [timeRemaining, setTimeRemaining] = useState(60);
  const startTimeRef = useRef<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Performance State (ref-based)
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [consistency, setConsistency] = useState(100);
  const [bestStreak, setBestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

  // Game State (ref-based)
  const [currentWord, setCurrentWord] = useState("");
  const [targetWord, setTargetWord] = useState("");
  const [upcomingWords, setUpcomingWords] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [showPasteModal, setShowPasteModal] = useState(false);

  // Visual Effects State
  const [burst, setBurst] = useState<{ x: number; y: number; count: number; color: string } | null>(null);
  const [showModal, setShowModal] = useState(false);

  /* =========================================================================
     5. INITIALIZE GAME THIS
     ========================================================================= */
  const handleStart = useCallback(() => {
    setStarted(true);
    setFinished(false);
    setInput("");

    // Reset refs directly
    correctWordsRef.current = 0;
    wrongWordsRef.current = 0;
    totalKeyStrokesRef.current = 0;
    correctCharCountRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    wpmHistoryRef.current = [];
    problemKeysRef.current = {};
    bigramLatenciesRef.current = {};
    shakeRef.current = false;

    // Reset time
    setTimeRemaining(60);
    startTimeRef.current = performance.now();
    setElapsedSeconds(0);

    // Set initial target
    setTargetWord(getNextWord());
    setUpcomingWords([getNextWord(), getNextWord()]);
  }, []);

  /* =========================================================================
     6. HANDLE KEY DOWN
     ========================================================================= */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (input.trim().length > 0) {
          submitWord(input);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleStart();
      } else if (e.key.length === 1) {
        // Track keystroke for consistency metric
        totalKeyStrokesRef.current++;
      }
    },
    []
  );

  /* =========================================================================
     7. SUBMIT WORD
     ========================================================================= */
  const submitWord = useCallback(
    (typed: string) => {
      const cleanTyped = typed.trim();
      if (!cleanTyped) return;

      if (cleanTyped === targetWord) {
        // Update refs directly - never stale
        correctWordsRef.current = correctWordsRef.current + 1;
        setCorrectWords(correctWordsRef.current);

        correctCharCountRef.current = correctCharCountRef.current + targetWord.length + 1;
        setCorrectCharCount(correctCharCountRef.current);

        streakRef.current = streakRef.current + 1;
        setStreak(streakRef.current);

        // Update best streak
        if (streakRef.current > bestStreakRef.current) {
          bestStreakRef.current = streakRef.current;
          setBestStreak(bestStreakRef.current);
        }

        // Emit burst effect at cursor position
        setBurst({
          x: 0, // would be cursor position
          y: 0,
          count: targetWord.length,
          color: "cyan",
        });

        // Set next word
        setTargetWord(getNextWord());
        setUpcomingWords([getNextWord(), getNextWord()]);
      } else {
        // Wrong word - track problem keys
        trackProblemKeys(targetWord, input);
        setStreak(0);
        setCurrentStreak(0);
      }
    },
    [targetWord]
  );

  /* =========================================================================
     8. TRACK PROBLEM KEYS
     ========================================================================= */
  const trackProblemKeys = useCallback(
    (target: string, typed: string) => {
      // Track individual character misses
      for (let i = 0; i < target.length; i++) {
        if (i >= typed.length || target[i] !== typed[i]) {
          const key = target[i];
          problemKeysRef.current[key] =
            (problemKeysRef.current[key] || 0) + 1;
        }
      }

      // Track bigram latency for slowness detection
      const lastKeyTimeRef = performance.now();
      const keys = target.split("");
      for (let i = 0; i < keys.length - 1; i++) {
        const bigram = keys[i] + keys[i + 1];
        if (!bigramLatenciesRef.current[bigram]) {
          bigramLatenciesRef.current[bigram] = [];
        }
        bigramLatenciesRef.current[bigram].push(performance.now() - lastKeyTimeRef);
        // Keep only recent latencies (last 30)
        bigramLatenciesRef.current[bigram] = bigramLatenciesRef.current[bigram].slice(-30);
      }
    },
    []
  );

  /* =========================================================================
     9. GET NEXT WORD FROM DICTIONARY
     ========================================================================= */
  const getNextWord = useCallback((): string => {
    // If no missed keys tracking, use random real word
    if (Object.keys(problemKeysRef.current).length === 0) {
      return REAL_WORD_DICTIONARY[Math.floor(Math.random() * REAL_WORD_DICTIONARY.length)];
    }

    // Generate drill weighted by missed bigrams
    const drill = generateWeakKeyDrill(problemKeysRef.current);
    return drill[Math.floor(Math.random() * drill.length)];
  }, []);

  /* =========================================================================
     10. CALCULATE WPM (REF-BASED, NEVER STALE)
     ========================================================================= */
  const calculateWpm = useCallback(() => {
    const charsPerMinute = (correctCharCountRef.current / 5) * 60;
    const deltaSec = Math.max(1, (performance.now() - startTimeRef.current) / 1000);
    return Math.round(charsPerMinute / deltaSec);
  }, []);

  /* =========================================================================
     11. CALCULATE ACCURACY (REF-BASED)
     ========================================================================= */
  const calculateAccuracy = useCallback(() => {
    const total = correctWordsRef.current + wrongWordsRef.current;
    if (total === 0) return 100;
    return Math.round((correctWordsRef.current / total) * 100);
  }, []);

  /* =========================================================================
     12. CALCULATE CONSISTENCY (COEFFICIENT OF VARIATION)
     ========================================================================= */
  const calculateConsistency = useCallback(() => {
    const intervals = wpmHistoryRef.current;
    if (intervals.length < 2) return 100;

    const mean =
      intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
    if (mean === 0) return 100;

    const stdDev = Math.sqrt(
      intervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
        intervals.length
    );

    // Coefficient of variation as consistency score
    const cv = stdDev / mean;
    return Math.max(10, Math.min(100, Math.round(100 - cv * 2)));
  }, []);

  /* =========================================================================
     13. HANDLE PASTE MODAL
     ========================================================================= */
  const handlePaste = useCallback(
    (text: string) => {
      setInput(text);
      setShowPasteModal(false);
      // Auto-submit after a short delay
      setTimeout(() => {
        submitWord(text);
      }, 100);
    },
    [submitWord]
  );

  /* =========================================================================
     14. GAME OVER HANDLER
     ========================================================================= */
  const handleFinish = useCallback(() => {
    setFinished(true);
    setStarted(false);

    // Save best score to localStorage
    try {
      const bestKey = `typing_best_${mode}`;
      const saved = localStorage.getItem(bestKey);
      const prev = saved ? parseInt(saved, 10) : 0;
      if (wpm > prev) {
        localStorage.setItem(bestKey, wpm.toString());
      }
    } catch (error) {
      console.error("Failed to save typing best score:", error);
    }

    // Show modal with results
    setShowModal(true);
  }, [wpm, mode]);

  /* =========================================================================
     15. ENHANCED HELPER: SLOW BIGRAMS display
     ========================================================================= */
  const getSlowBigramsDisplay = useCallback((): React.ReactNode => {
    const slowBigrams: Array<{ bigram: string; avgLatency: number }> = [];
    for (const [bigram, latencies] of Object.entries(bigramLatenciesRef.current)) {
      if (latencies.length > 0) {
        const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
        if (avg > 350) {
          slowBigrams.push({ bigram, avgLatency: Math.round(avg) });
        }
      }
    }
    return slowBigrams.length > 0 ? (
      <div className="mt-4 text-sm text-slate-400">
        <p className="font-medium text-slate-500">Slow bigrams:</p>
        {slowBigrams.map((sb, idx) => (
          <div key={idx} className="mb-1">
            <span className="text-slate-300">{sb.bigram}</span>
            <span className="text-emerald-400"> {sb.avgLatency}ms</span>
          </div>
        ))}
      </div>
    ) : null);
  }, []);

  /* =========================================================================
     15. KEYBOARD LAYOUT COMPONENT (ENHANCED WITH FINGER COLORS)
     ========================================================================= */
  const keyboardLayout = useMemo(
    () => [
      { keys: ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"], row: 1 },
      { keys: ["A", "S", "D", "F", "G", "H", "J", "K", "L"], row: 2 },
      { keys: ["Z", "X", "C", "V", "B", "N", "M"], row: 3 },
      { keys: ["SPACE"], row: 4, special: true },
    ],
    []
  );

  /* =========================================================================
     16. EFFECTS
     ========================================================================= */
  // Effect: Update WPM history from ref
  useEffect(() => {
    const currentWpm = calculateWpm();
    // Push to ref directly; component reads wpmHistory from ref via useEffect sync
    wpmHistoryRef.current = [...wpmHistoryRef.current.slice(-30), currentWpm];
  }, [calculateWpm]);

  // Effect: Update consistency from ref
  useEffect(() => {
    setConsistency(calculateConsistency());
  }, [calculateConsistency]);

  // Effect: Update DOM title with WPM during game
  useEffect(() => {
    if (started && !finished) {
      document.title = `${wpm} WPM - Lighthouse Typing Game`;
      return () => {
        document.title = "Lighthouse Typing Game";
      };
    }
  }, [wpm, started, finished]);

  /* =========================================================================
     17. RETURN JSX
     ========================================================================= */
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="flex items-center gap-2 text-cyan-400 hover:text-slate-100 transition-colors"
              aria-label="Back to Academy"
            >
              <Icon name="arrowLeft" className="h-5 w-5" />
              <span className="font-mono text-sm font-bold">Lighthouse Academy</span>
            </a>
            <a
              href="/typing-game-dashboard"
              className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors"
              aria-label="Analytics Dashboard"
            >
              <Icon name="dashboard" className="h-5 w-5" />
              <span className="font-mono text-sm">Dashboard</span>
            </a>
            <a
              href="/typing-game/leaderboard"
              className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors"
              aria-label="Leaderboard"
            >
              <Icon name="trophy" className="h-5 w-5" />
              <span className="font-mono text-sm">Leaderboard</span>
            </a>
          </div>

          {/* Mode selector for desktop */}
          {typeof window !== "undefined" && window.innerWidth >= 640 && (
            <div className="flex items-center gap-2">
              <select
                onChange={(e) => setMode(e.target.value as GameMode)}
                className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:border-cyan-500/50"
              >
                <option value="campaign">Campaign</option>
                <option value="time30">30s Sprint</option>
                <option value="time60">60s Blitz</option>
                <option value="code">Code Mode</option>
                <option value="paragraph">Paragraph Flow</option>
                <option value="sudden_death">Sudden Death</option>
              </select>
            </div>
          )}

          {/* Touch mode toggle for mobile */}
          {typeof window !== "undefined" && window.innerWidth < 640 && (
            <button
              onClick={() => setTouchMode(!touchMode)}
              aria-label={touchMode ? "Switch to keyboard mode" : "Switch to touch mode"}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                touchMode ? "bg-amber-500/20 text-amber-300" : "bg-slate-800/80 text-slate-300"
              }"
            >
              {touchMode ? (
                <Icon name="pointer" className="h-5 w-5 mr-1" /> Touch Mode
              ) : (
                <Icon name="keyboard" className="h-5 w-5 mr-1" /> Keyboard Mode
              )}
            </button>
          )}

          {/* Mode badges for desktop */}
          {typeof window !== "undefined" && window.innerWidth >= 640 && (
            <div className="flex items-center gap-2 mt-2">
              {modeOptions.map((m) => (
                <Button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-1.5 text-xs font-medium transition-colors hover:border-slate-700 hover:text-slate-200",
                    selected && "bg-cyan-600 text-white"
                  )}
                >
                  {m.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Game Area */}
      <main className="pt-6 max-w-4xl mx-auto px-4">
        {/* Mode Selector (mobile only) */}
        {typeof window !== "undefined" && window.innerWidth < 640 && (
          <div className="mb-4">
            <p className="text-sm text-slate-500 mb-2">
              Mode: <span className="font-medium">{mode}</span>
            </p>
          </div>
        )}

        {/* Game Container */}
        <div className="bg-slate-900/80 rounded-2xl p-6 shadow-xl border border-cyan-500/30">
          {/* timer */}
          <div className="mb-4">
            <p className="text-xs text-slate-500">Time remaining</p>
            <p className="text-3xl font-bold text-cyan-400">{timeRemaining}s</p>
          </p>
        </div>

        {/* Current Target Word */}
        <div className="mb-6">
          <p className="text-sm text-slate-500">Current word</p>
          <p className="text-5xl font-bold text-white capitalize">{targetWord}</p>
        </div>

        {/* Input Field */}
        <div className="mb-6">
          <p className="text-xs text-slate-500">Type the word above</p>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            autoComplete="off"
            placeholder="Type word and press SPACE"
            className="w-full rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-3xl text-white font-mono shadow-inner outline-none transition focus:border-cyan-500/50 focus:ring-4 focus:ring-cyan-500/10"
          />
        </div>

        {/* Keyboard Layout */}
        <div className="grid grid-cols-10 gap-1 my-8">
          {keyboardLayout.map((row, rowIndex) => (
            <div
              key={rowIndex}
              className="flex justify-center pt-2"
            >
              {row.keys.map((key, keyIndex) => (
                <button
                  key={keyIndex}
                  onClick={() => {
                    if (key === "SPACE") {
                      if (input.trim().length > 0) {
                        submitWord(input);
                      }
                    } else if (key === "BACKSPACE") {
                      setInput((prev) => prev.slice(0, -1));
                    } else {
                      setInput((prev) => prev + key);
                    }
                  }}
                  className`
                    rounded-xl border border-slate-800/80 bg-slate-900/40 text-sm font-medium transition-colors hover:border-slate-700 hover:text-slate-200 ${`
                      /* Active key styling */
                      activeKeyRef.current === key
                        ? "bg-cyan-500/20 text-cyan-400 shadow-lg ${
                            fingerColorMapRef.current[key] &&
                            `border-bottom: 3px solid ${fingerColorMapRef.current[key]}`
                          }`
                        : ""
                    }
                  `
                  )
                  disabled={started === false || finished === true}
                >
                  {key === "SPACE" && <kbd>SPACE</kbd>}
                  {key === "BACKSPACE" && <kbd>BACKSPACE</kbd>}
                  {key !== "SPACE" && key !== "BACKSPACE" && key}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Game Over Modal */}
      {finished && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <span className="rounded-lg border px-3 py-1 font-mono text-xs font-bold text-cyan-400">
                Final Rank: {getRankBadge(wpm, accuracy).title}
              </span>
              <span className="text-sm text-slate-500">
                {new Date().toLocaleTimeString()}
              </span>
            </div>

            <h2 className="mt-4 font-mono text-3xl font-bold text-white">
              RUN COMPLETE
            </h2>

            <div className="mt-6 text-4xl font-bold text-cyan-400">
              {Math.round(wpm)} WPM
            </div>

            <div className="mt-4 text-sm text-slate-400">
              Accuracy: {accuracy}%
            </div>

            <div className="mt-6">
              <p className="text-sm text-slate-500">Best Streak:</p>
              <p className="text-2xl font-bold text-amber-400">{bestStreak}</p>
            </div>

            {/* Enhanced stats: Consistency + Slow bigrams */}
            {consistency !== undefined && (
              <div className="mt-4 text-sm text-slate-400">
                <p className="font-medium text-slate-500">Consistency:</p>
                <p className="text-xl font-bold text-sky-400">{consistency}%</p>
              </div>
            )}

            {getSlowBigramsDisplay()}

            <div className="mt-8">
              <button
                onClick={handleStart}
                className="w-full rounded-lg bg-cyan-600 py-3 px-4 font-medium text-white transition-colors hover:bg-cyan-700"
              >
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Burst Effect */}
      {burst && (
        <div
          className="absolute pointer-events-none"
          style={{
            left: burst.x,
            top: burst.y,
            width: `${burst.count * 10}px`,
            height: `${burst.count * 10}px`,
            background: `rgba${burst.color}`,
            borderRadius: "50%",
            animation: "burstEffect 0.5s ease-out forwards",
            WebkitAnimation: "burstEffect 0.5s ease-out forwards",
          }}
        />
      )}
    </div>
  );
}

/* =========================================================================
   18. HELPER FUNCTIONS
   ========================================================================= */

/** Get rank badge based on WPM and accuracy. */
function getRankBadge(wpm: number, accuracy: number) {
  if (wpm >= 80 && accuracy >= 95) return { title: "Grandmaster", color: "gold" };
  if (wpm >= 60 && accuracy >= 90) return { title: "Master", color: "amber" };
  if (wpm >= 40 && accuracy >= 85) return { title: "Advanced", color: "cyan" };
  if (wpm >= 20 && accuracy >= 75) return { title: "Intermediate", color: "cyan" };
  return { title: "Beginner", color: "slate" };
}

/* =========================================================================
   19. GAME MODE OPTIONS (ENHANCED)
   ========================================================================= */
const modeOptions = [
  { id: "campaign", label: "Campaign" },
  { id: "time30", label: "30s Sprint" },
  { id: "time60", label: "60s Blitz" },
  { id: "code", label: "Code Mode" },
  { id: "paragraph", label: "Paragraph Flow", detail: "Natural prose reading" },
  { id: "sudden_death", label: "Sudden Death", detail: "Zero-mistake precision" },
];

/* =========================================================================
   20. EXPORT TYPES
   ========================================================================= */
export type { GameMode, GameConfig, WordPool };