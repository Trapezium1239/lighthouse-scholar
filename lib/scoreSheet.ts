import type * as XLSX from "xlsx";

export interface ScoreSheetStudent {
  name: string;
  sheetSerial: string;
  marks: Record<string, Record<string, number>>;
  average: number | null;
  typingSpeed?: string | null;
  typingAccuracy?: string | null;
  position?: number | null;
}

const MODULE_H = /module\s*\d/i;
// Component column headers: "BMS (100)", "MSW 2", "EXCEL /40", "WORD (30)"…
const COMP_HEAD = /^(MSW|PPT|PPTX|EXCL|WORD|POWERPOINT|EXCEL|BMS|COMP)\b/i;
// Test / exam columns: "TEST (40)", "EXAM (/60)", "BMS 100".
const TEST_EXAM_H = /^(TEST|EXAM|BMS)\b[^\d]*(\d+)?/i;
const AVG_H = /^average$/i;

type ColMap = { subject: string; key: string; max: number } | null;

/** Last number in a header is its maximum mark ("BMS (100)" → 100). */
function headerMax(h: string, fallback: number): number {
  const nums = String(h || "").match(/\d+/g);
  const n = nums && nums.length ? Number(nums[nums.length - 1]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Map a sheet label ("BMS", "MODULE 2 (MS WORD)", "WORD (100)") to the subject
 * names the app's score configs use. */
function mapSubjectLabel(above: string): string {
  const a = String(above || "").toLowerCase();
  if (!a) return "Other";
  if (a.includes("bms") || a.includes("basic computer") || a.includes("management")) return "Computer & File Management";
  if (a.includes("word") || a.includes("msw")) return "Microsoft Word";
  if (a.includes("power") || a.includes("ppt")) return "PowerPoint";
  if (a.includes("excel") || a.includes("excl")) return "Excel";
  if (a.includes("attend")) return "Attendance";
  if (a.includes("cumul")) return "Cumulative";
  return "Other";
}

function modSubject(row: string): string {
  if (!row || !MODULE_H.test(row)) return "Other";
  // "MODULE 1 (BMS)" → "BMS"; "MODULE 2 MS WORD" → "MS WORD"
  const inner = row.match(/\(([^)]+)\)/);
  const label = (inner ? inner[1] : row.replace(/^module\s*\d+/i, "")).trim();
  return mapSubjectLabel(label);
}

function compKey(h: string): string {
  const low = String(h || "").toLowerCase();
  // Drop the "(100)" / "/40" maximum so it is never mistaken for a part number.
  const bare = low.replace(/\([^)]*\)/g, " ").replace(/\/\s*\d+/g, " ").trim();
  if (/exam/.test(bare)) return "exam";
  if (/bms|basic|management|file/.test(bare)) return "test";
  // "MSW 2/30" — the part index sits before the slash.
  const slash = low.match(/\b(\d)\s*\/\s*\d+/);
  if (slash) return `component${slash[1]}`;
  // "MSW 2" — a lone single digit is the part index.
  const single = bare.match(/\b(\d)\b/);
  if (single) return `component${single[1]}`;
  // "MSW 30" — a bare mark total (10+) in the header means the first test;
  // a plain subject column ("WORD (100)") is the whole module mark.
  const trail = bare.match(/(\d+)\s*$/);
  if (trail) return Number(trail[1]) > 9 ? "component1" : `component${trail[1]}`;
  return "total";
}

/** Subject for a column: the module label above it, else the header itself
 * (many sheets label columns "BMS (100)", "WORD (100)", …). */
function subjectName(above: string, header: string): string {
  const fromModule = modSubject(above);
  if (fromModule !== "Other") return fromModule;
  return mapSubjectLabel(header);
}

function colMap(raw: string, above: string): ColMap {
  const h = String(raw || "").trim();
  if (AVG_H.test(h)) return null;
  const comp = h.match(COMP_HEAD);
  if (comp) {
    const max = headerMax(h, 100);
    let key = compKey(h);
    // "BMS (100)" is the whole module out of 100: store it as the subject total
    // so transcripts show one TOTAL MARK row instead of a bare Test row.
    if (key === "test" && max >= 100) key = "total";
    return { subject: subjectName(above, h), key, max };
  }
  const te = h.match(TEST_EXAM_H);
  if (te) {
    const low = h.toLowerCase();
    const fallback = low.includes("exam") ? 60 : 100;
    return {
      subject: subjectName(above, h),
      key: low.includes("exam") ? "exam" : "test",
      max: headerMax(h, fallback),
    };
  }
  return null;
}

function isName(v: string): boolean {
  return /[A-Za-z]{3,}/.test(v) && /^\s*[A-Za-z][ A-Za-z\.\-']{2,}/.test(v);
}
function isNum(v: string): boolean {
  return /^-?\d+(\.\d+)?%?$/.test(v.trim());
}

export function tryParseScoreSheet(rows: (string | number | boolean)[][]): ScoreSheetStudent[] | null {
  if (!rows || rows.length < 3) return null;
  const r = rows.map(row => row.map(c => c === null || c === undefined ? "" : String(c)));
  const row1 = r[1] || [], row2 = r[2] || [];
  if (!row1.some(c => MODULE_H.test(c)) || !row2.some(c => COMP_HEAD.test(c) || TEST_EXAM_H.test(c))) return null;
  const cmap: (ColMap | null)[] = row2.map((h, i) => colMap(h, (row1[i] ?? "")));
  let nameCol = 0;
  if (row2[0] && /^name/i.test(row2[0])) nameCol = 0;
  else {
    const row3 = r[3] || [];
    for (let i = 0; i < Math.min(row3.length, 6); i++) if (isName(row3[i]) && !isNum(row3[i])) { nameCol = i; break; }
  }
  // Some sheets keep the serial in its own "S/N" column next to the name.
  let serialCol = -1;
  if (nameCol > 0) {
    const cell = String((r[3] || [])[0] ?? "").trim();
    if (!cell || isNum(cell) || /^\d+\s*[.)]?$/.test(cell)) serialCol = 0;
  }
  let avgCol = -1;
  for (let i = row2.length - 1; i >= 0; i--) {
    const h = String(row2[i] || "").trim().toLowerCase();
    if (AVG_H.test(h) || /average|overall|final/i.test(h)) { avgCol = i; break; }
  }
  if (avgCol === -1 && r.length > 3) {
    const row3 = r[3] || [];
    for (let i = row3.length - 1; i >= 0; i--) if (isNum(row3[i])) { avgCol = i; break; }
  }
  const out: ScoreSheetStudent[] = [];
  for (let ri = 3; ri < r.length; ri++) {
    const row = r[ri];
    if (!row || row.every(c => !c.trim())) continue;
    const nameRaw = (row[nameCol] || "").trim();
    if (!nameRaw || isNum(nameRaw)) continue;
    const m = nameRaw.match(/^\s*(\d+)\s*[\.\)]\s*/);
    let sheetSerial = m ? m[1] : "";
    if (!sheetSerial && serialCol >= 0) {
      const sc = String(row[serialCol] ?? "").match(/\d+/);
      if (sc) sheetSerial = sc[0];
    }
    const name = m ? nameRaw.slice(m[0].length).trim() : nameRaw;
    const marks: Record<string, Record<string, number>> = {};
    for (let c = 0; c < cmap.length; c++) {
      const cm = cmap[c];
      if (!cm) continue;
      const v = Number(row[c]);
      if (!Number.isFinite(v) || v < 0) continue;
      const sub = marks[cm.subject] || (marks[cm.subject] = {});
      sub[cm.key] = Math.min(v, cm.max);
    }
    let average: number | null = null;
    if (avgCol >= 0) {
      const av = Number(row[avgCol]);
      if (Number.isFinite(av) && av >= 0) average = Math.round(av * 100) / 100;
    }
    out.push({ name, sheetSerial, marks, average });
  }
  return out.length ? out : null;
}

export function splitSheetSerial(raw: string): { name: string; sheetSerial: string } {
  const m = String(raw || "").match(/^\s*(\d+)\s*[\.\)]\s*/);
  if (m) return { name: raw.slice(m[0].length).trim(), sheetSerial: m[1] };
  return { name: raw.trim(), sheetSerial: "" };
}
