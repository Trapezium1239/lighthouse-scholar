/**
 * One-shot importer: infuses the 2023 and 2025 past-student workbooks into the
 * production site via the admin API.
 *
 *   2023  LIGHTHOUSE INTEL ACADEMY RESULTS 2023.xlsx  — Basic Class, 18 students
 *         (Sheet2 = full marks breakdown, Sheet4 = averages + totals)
 *   2025  Lighthouse Score Sheet 2025.xlsx            — Basic Class, 8 students
 *
 * For every student it:
 *   1. creates the record for that year (phone inherited only when the same
 *      person is already on file, otherwise blank — phones are added later),
 *   2. attaches the module marks, overall average, position and typing stats,
 *      which drive the automatic transcript.
 *
 * Run: node scripts/import-past-students.mjs
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

const BASE = "https://lighthouse-scholar.vercel.app";
const TOKEN = "Esther"; // admin name (see lib/roles.ts)
const HEADERS = { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" };

const F2023 = "C:/Users/henry/Documents/Lighthouse Intel Academy/LIGHTHOUSE INTEL ACADEMY RESULTS 2023.xlsx";
const F2025 = "C:/Users/henry/Desktop/Web/Lighthouse Score Sheet 2025.xlsx";

const num = (v) => (v === "" || v === undefined || v === null ? null : Math.round((Number(v) || 0) * 100) / 100);

/** "7th" → 7, "1st" → 1 */
const ord = (v) => {
  const m = String(v || "").match(/(\d+)\s*(st|nd|rd|th)?/i);
  return m ? Number(m[1]) : null;
};

/** "0.98" → "98%", "17wpm" → "17wpm" */
const acc = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? `${Math.round(n * 100)}%` : null;
};
const wpm = (v) => {
  const s = String(v || "").trim();
  return s || null;
};

const marksOf = (r) => ({
  "Computer & File Management": { test: num(r[1]), exam: num(r[2]) },
  "Microsoft Word": { component1: num(r[4]), component2: num(r[5]), component3: num(r[6]) },
  PowerPoint: { component1: num(r[8]), component2: num(r[9]), component3: num(r[10]) },
  Excel: { component1: num(r[12]), component2: num(r[13]), component3: num(r[14]) },
});

function read2023() {
  const wb = XLSX.readFile(F2023);
  const full = XLSX.utils.sheet_to_json(wb.Sheets["Sheet2"], { header: 1, defval: "" });
  const out = [];
  for (const r of full.slice(2)) {
    const name = String(r[0] || "").trim();
    if (!name) continue;
    const parts = name.split(/\s+/);
    out.push({
      surname: parts[0],
      firstName: parts.slice(1).join(" "),
      name,
      marks: marksOf(r),
      typingSpeed: wpm(r[16]),
      typingAccuracy: acc(r[17]),
      resultsTotal: num(r[18]),
      position: ord(r[19]),
    });
  }
  return out;
}

function read2025() {
  const wb = XLSX.readFile(F2025);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets["Sheet1"], { header: 1, defval: "" });
  const out = [];
  for (const r of rows) {
    const name = String(r[0] || "").trim();
    if (!/^\d+\./.test(name)) continue; // data rows start with "N. Name"
    const clean = name.replace(/^\d+\s*\.\s*/, "").replace(/\s+/g, " ").trim();
    const parts = clean.split(" ");
    out.push({
      surname: parts[0],
      firstName: parts.slice(1).join(" "),
      name: clean,
      marks: marksOf(r),
      typingSpeed: null,
      typingAccuracy: null,
      resultsTotal: num(r[17]),
      position: null,
    });
  }
  return out;
}

const lev1 = (a, b) => {
  a = String(a || "").trim().toLowerCase();
  b = String(b || "").trim().toLowerCase();
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let diff = 0;
  for (let i = 0, j = 0; i < a.length || j < b.length; ) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length >= b.length) i++; else j++;
  }
  return true;
};

async function api(body) {
  const res = await fetch(`${BASE}/api/admin/past-students`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify(body),
  });
  const j = await res.json();
  if (!res.ok) throw new Error(`${body.action}: ${j.error || res.status}`);
  return j;
}

(async () => {
  // Everything already on file, across all years + courses.
  const existing = [];
  const base = await api({ action: "roster", intake: "", course: "Basic Class" });
  for (const intake of new Set([...(base.intakes || []), ""])) {
    for (const course of ["Basic Class", "Master Class", "Professional Class"]) {
      const j = await api({ action: "roster", intake, course }).catch(() => null);
      if (j) existing.push(...j.students);
    }
  }
  console.log("records on file:", existing.length);

  // Match an incoming student to someone already on file:
  // surname within one letter + any shared first-name token.
  const match = (st) =>
    existing.find((e) => {
      const et = `${e.firstName} ${e.surname}`.toLowerCase().split(/\s+/).filter(Boolean);
      const stt = `${st.firstName} ${st.surname}`.toLowerCase().split(/\s+/).filter(Boolean);
      return lev1(et[0], stt[0]) && et.slice(1).some((t) => stt.slice(1).includes(t));
    });

  const importYear = async (year, students) => {
    console.log(`\n=== ${year} — importing ${students.length} students`);
    const text = students.map((s) => `${s.surname} ${s.firstName}`).join("\n");
    const j = await api({ action: "paste", intake: year, course: "Basic Class", text });
    console.log(`  created=${j.created} extended=${j.extended}`);

    const roster = await api({ action: "roster", intake: year, course: "Basic Class" });
    for (const src of students) {
      const key = `${src.surname} ${src.firstName}`.toLowerCase();
      const hit = roster.students.find((r) => `${r.surname} ${r.firstName}`.toLowerCase() === key);
      if (!hit) {
        console.log(`  !! no record found for ${key}`);
        continue;
      }
      const m = match(src);
      const patch = { scores: src.marks, resultsTotal: src.resultsTotal, position: src.position };
      if (src.typingSpeed !== null) patch.typingSpeed = src.typingSpeed;
      if (src.typingAccuracy !== null) patch.typingAccuracy = src.typingAccuracy;
      if (m && m.phone) patch.phone = m.phone; // inherit the portal login
      await api({ action: "update", id: hit.id, patch });
      console.log(
        `  OK ${hit.serial} ${src.name.padEnd(32)} avg=${src.resultsTotal ?? "-"} pos=${src.position ?? "-"} phone=${m && m.phone ? m.phone : "-"}`
      );
    }
  };

  const y2023 = read2023();
  const y2025 = read2025();
  console.log(`parsed 2023: ${y2023.length} students; 2025: ${y2025.length} students`);
  await importYear("2023", y2023);
  await importYear("2025", y2025);

  const cov = await (await fetch(`${BASE}/api/admin/past-students`, { headers: HEADERS })).json();
  console.log("\ncoverage after import:", JSON.stringify(cov));
  console.log("DONE");
})().catch((e) => {
  console.error("IMPORT FAILED:", e.message);
  process.exit(1);
});

