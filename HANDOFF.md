# Handoff — lighthouse-scholar

---

## Repo & deploy

| Item | Value |
|---|---|
| Local path | `C:\Users\henry\Desktop\Web\lighthouse-scholar` |
| Branch | `main` → `origin` `https://github.com/Trapezium1239/lighthouse-scholar.git` |
| Last known commit | `369e4a2` (fully pushed; working tree now has uncommitted changes — see Git section) |
| Production URL | https://lighthouse-scholar.vercel.app (deployed via `npx vercel --prod`) |

> **Concurrent-actor rule**: always `git fetch` + `git rebase origin/main` before pushing. Never fast-forward. Watch for conflicts on `app/tutor/page.tsx`, `app/admin/page.tsx`, `lib/api.ts`, `lib/auth.ts`, and the three record-keeping routes.

---

## Stack & data model

| Layer | Detail |
|---|---|
| Framework | Next.js 14, App Router |
| Database | Upstash Redis (DB `lighthouse-scholar`) |
| Students | Redis key `registrations` — array of student objects |
| Student ID | 11-digit phone number |
| Scores (legacy) | `student.scores[subject][component]` — used by Transcripts |
| Scores (new) | Redis key `simple-scores` — flat `{ phone: { subjects, attendance, total, grade } }` |
| Attendance | Redis key `weekly-attendance` — `{ "Week N": { "Saturday": { phone: "1"\|"0" } } }` |
| Port | 3000 |

### Roles (case-sensitive names)

| Role | Name / Secret |
|---|---|
| Super | `Elected` or `SUPER_ADMIN_SECRET` env |
| Admin | `Mary`, `Esther` or `ADMIN_SECRET` env |
| Tutor | `Israel`, `Similoluwa`, `Samuel`, `Moyosore` (live whitelist in `tutors_whitelist` Redis key) |

Auth helpers: `checkAuth` (admin+super), `checkSuperAuth` (super only), `checkStaffAuth` (admin+super+tutors, async).

### Score configs (`lib/scores.ts`)

| Course | Subjects | Total max | Grade basis |
|---|---|---|---|
| Basic Class | Computer (test 40 + exam 60) · Word (c1+c2+c3=100) · PowerPoint (c1+c2+c3=100) · Excel (c1+c2+c3=100) · Attendance (100) | 500 | % of 500 |
| Master Class | Cumulative (100) · Attendance (100) | 200 | % of 200 |
| Professional Class | Cumulative (100) · Attendance (100) | 200 | % of 200 |

Grade scale (`lib/grading.ts`): **A** ≥70 · **B** ≥60 · **C** ≥50 · **D** ≥40 · **F** <40

---

## Unified records system (latest batch — uncommitted at time of writing)

There is **ONE record set**; each tab just renders a different view of it. Picking a year once
(e.g. 2023) makes the roster/payment sheet, the attendance register and the score sheet all show
the exact same 2023 students, in the exact same order.

| File | Role |
|---|---|
| `lib/students.ts` | Shared `Student`/`Payment` types, `recKeyOf()` (sibling-safe record keys), `sortStudents()`, `intakeYears()`, `filterByIntake()`, `studentByKey()`, and the **shared year engine**: `setUnifiedYear()`, `useUnifiedYear()`, `unifiedRoster()` |
| `components/admin/YearFilterSelect.tsx` | The single year dropdown — one `<select>` reused by every records tab |
| `components/admin/RosterPaymentTab.tsx` | Roster + payments, driven by `useUnifiedYear` + `unifiedRoster` (filter state is shared, not local) |
| `components/admin/AttendanceTrackerTab.tsx` | Attendance grid — same shared year state, same student order |
| `components/admin/ScoreSheetTab.tsx` | Score sheet — same shared year state, same student order |
| `app/admin/page.tsx` | Old `Students` / `Past Students` tabs REMOVED — the unified year-filtered roster replaces them |

Year selection persists in `localStorage` (`YEAR_FILTER_KEY`) and is broadcast via a custom
window event + `storage` events, so switching tabs — or another browser tab entirely — stays in
lock-step. Start state is `"all"` to avoid hydration mismatches.

### Assignments feature (same batch)
| File | Role |
|---|---|
| `lib/assignments.ts` | Assignment/submission types + KV helpers (Redis key `assignments`) |
| `app/api/admin/assignments/route.ts` + `submissions/route.ts` | Admin CRUD + grading |
| `components/admin/AssignmentsTab.tsx` | Admin "Assignments" tab (🗒️, Records group) |
| `app/api/portal/assignments/route.ts` + `app/portal/assignments/page.tsx` | Student view + submit |
| `app/api/portal/data/route.ts` | One consolidated token-scoped payload: profile, scores, payments, attendance, materials |
| `app/api/portal/materials/route.ts` + `lib/materialsTheme.ts` | Token-scoped materials + per-class theming |
| `app/portal/materials/page.tsx` | Now calls token-scoped `/api/portal/materials` (falls back to public `/api/course-materials`) |

⚠️ **KV key gotcha (fixed):** portal materials routes read the SAME key the admin route writes —
`course_materials` (underscore). Do not "fix" it back to a hyphenated key.

### Known gaps
- Registrations submitted via the public form land in Google Sheets/Drive, not the KV `registrations`
  roster — bring them in via `/api/admin/import-students` or the Google Forms sync route.

---

## What was just shipped

### Batch 3 — commit `bd49945`
- `app/page.tsx` was converted to a `'use client'` page but left with broken JSX nesting (a missing
  `</div>` before the "How it works" `</section>`, an extra trailing `</div>`, and a dropped `<Footer />`),
  which made `next build` fail with a confusing SWC `Unexpected token div` error. Nesting repaired and
  `<Footer />` restored. Verified with `next build`, `tsc --noEmit`, `next lint`, and a `next start`
  smoke test (200, hero/quick-links/footer present).
- `next.config.mjs`: removed the dead `exportPathMap` (no `output: 'export'`; the typing-game routes
  render fine as static `○`).
- `tests/typing-game.spec.ts`: fixed `window.__TEST_TELEMETRY_QUEUE` type errors (cast + `?? 0`).
- Removed debug scratch routes (`app/test-*.tsx`, `app/minimal-test.tsx`) and one-off scripts
  (`fix-*.js`, `write-page.js`, `add-react-import.js`).

### Batch 1 — commit `369e4a2`
- `lib/transcript.ts`: fixed hardcoded `test/exam/component1/2/3` — now iterates `subject.components` dynamically so Master/Pro Cumulative no longer shows 0/F. Includes subject-level-total fallback + `round2()` rounding. Verified with 9-case logic test.
- Certificates: new `app/api/admin/certificates/route.ts` + `CertificatesTab.tsx`, fixes permanently-broken `/verify`.
- `ScoresTab`: `calcStudentTotal` now clamps components to `comp.max`.
- Stats route: removed phantom `tutor_materials` read; `pendingTutors` counts real whitelist non-admins.
- Tutor materials: `videoLink`/`audioLink` now stored and shown as chips on `/materials` and `/portal/materials`.
- Promote button gated to supers only.
- `sitemap.ts`: removed dead `/courses/{slug}` and `/{slug}` routes.

### Batch 2 — UNCOMMITTED (Vercel-deployed directly)

#### New files
| File | What it does |
|---|---|
| `scripts/seed-students.cjs` | Seeds 14 students into `registrations`. Safe to re-run (merges by firstName\|surname\|course). No extra deps — uses raw Upstash REST fetch. **Run with `node scripts/seed-students.cjs`**. Env parser made BOM/CRLF-robust (original `split("\n")` parser silently failed on this machine's `.env.local` line endings). `kvGet` now `JSON.parse`s string results (raw Upstash REST GET returns JSON as string — without this, a re-run would treat existing records as empty and OVERWRITE them). Student #14 is **Ojo** Maranatha (was typo "Odo" — renamed live in Redis via one-off patch, script deleted) |
| `app/api/admin/weekly-attendance/route.ts` | GET: all weeks + student list. POST: merge `{ week, day, records:{phone:value} }` into store. Auth: `checkStaffAuth` |
| `app/api/admin/simple-scores/route.ts` | GET: all scores + students, totals recomputed on read. POST: single-component, bulk-subject, or attendance-% update. Auth: `checkStaffAuth` |
| `components/admin/RosterPaymentTab.tsx` | Inline-edit roster table. Expand row → Record Payment (POST `/api/admin/payments`). Undo (10 states), toast, + Add Student, delete |
| `components/admin/AttendanceTrackerTab.tsx` | 12-week × Sat+Sun grid, pre-filled "1". Inline-edit cells, debounced auto-save, sticky name column, + Add Week, undo |
| `components/admin/ScoreSheetTab.tsx` | Course-aware via `getCourseConfig()`. Attendance read-only (auto from `weekly-attendance`). Grades via `lib/grading.ts`. Expand row → per-component inline edit. Undo |

#### Modified files
| File | Change |
|---|---|
| `app/api/admin/students/route.ts` | Added `totalFee`, `paidAmount`, `fee` to PUT `allowedFields` |
| `app/admin/page.tsx` | New tabs: `roster`, `tracker`, `scoresheet` replace old `students`/`scores`/`payments`/`attendance` (old tab entries + render cases + imports REMOVED — StudentsTab/ScoresTab/PaymentsTab/AttendanceTab no longer imported here). Quick actions point at new tabs |
| `app/tutor/page.tsx` | Tab bar: Materials / Roster & Pay / Attendance / Scores. New components wired |

#### Auth changes (Batch 2 prereq, also uncommitted)
- `lib/auth.ts`: `checkStaffAuth(request)` — async, accepts admin + super + live tutor whitelist.
- `lib/api.ts`: `getAuthHeaders` falls back to `localStorage.lia_tutor_name` so tutor-signed-in components authenticate correctly.
- `/api/admin/attendance|payments|scores` routes: switched from `checkAuth` → `await checkStaffAuth`.
- `/api/admin/students` route: GET/PUT also moved to `checkStaffAuth` (roster is tutor-accessible).

#### Record-key change (recKey) — important
Attendance & score records are keyed by **`student.phone || student.id`** (not bare phone), so the 5 seeded students WITHOUT phone numbers (George Rachael, Adeleke Blessing, Adeyinka Grace, Peter Ezekiel, Odo Maranatha) are fully trackable:
- `AttendanceTrackerTab` + `ScoreSheetTab`: every lookup/save uses `const recKey = s.phone || s.id`.
- `simple-scores` route: `computeTotals` + POST logging find students via `(s.phone || s.id) === key`.
- `weekly-attendance` route: key-agnostic (stores whatever key the client sends).
- `payments` route POST: finds students via `(r.phone || r.id) === phone` so phoneless students can receive payments; roster sends `student.phone || student.id`.
- `students` route: **GET/DELETE/PUT all on `checkStaffAuth`** (was checkAuth — tutors got 401) and **POST (create) added** — `RosterPaymentTab.addStudent` now uses it (it previously posted JSON to `/api/admin/import-students`, a multipart Excel endpoint, so "+ Add Student" ALWAYS failed).

---

## Git — available now ✅

`git` works on this machine now. Batch 2 (roster/attendance/scores) has been committed in subsequent
commits (`d3148ab`, `7bf4b96`, …) and pushed to `origin/main`. Keep the **concurrent-actor rule**:
`git fetch && git rebase origin/main` before pushing.

**Latest commit:** `bd49945` — restored the homepage build (see Batch 3 below).

---

## Validation state

| Check | Result |
|---|---|
| `npx tsc --noEmit` | ✅ exit 0 (as of `bd49945`) |
| `npm run build` | ✅ Compiled successfully, all routes emitted (as of `bd49945`) |
| `npx next lint` | ✅ 0 errors (page.tsx clean; only pre-existing warnings elsewhere) |
| Seed script | ✅ **RUN** — 14 students live in Redis `registrations` (LIA-001…LIA-014). Safe to re-run (merge-on-name-key) |
| Dev server smoke test | ⚠️ Not run (`next dev` hung at "Starting…" — env flake). Production build is the validated artifact |

---

## Environment gotchas

- PowerShell/`Get-Content` mangles UTF-8 (emojis, em-dashes) → use the `read` tool to verify file content, not the terminal.
- Dev server: `Start-Process cmd /c npx next dev > log 2>&1`. Kill with `Stop-Process -Name node`. `Start-Job` doesn't survive tool calls.
- Slow recursive PowerShell greps time out — use the `grep`/`glob` tools instead.

---

## Open items

| Priority | Item |
|---|---|
| ~~Medium~~ | ~~simple-scores → transcript bridge~~ — **already shipped & verified**: `scoresFromSimpleStore()` is wired into `app/api/admin/transcripts`, `app/api/portal/transcript`, `app/api/portal/scores`, `app/api/portal/data`. Validated via a 17-case pure-logic run of `computeTranscript` (free-mode Master/Pro with/without marks, Basic component paths, phone-vs-id key resolution, `resultsTotal` precedence) plus a live HTTP smoke test against the built app (40 students render, release→fetch→revoke round-trip, gating works). Seeded Master/Pro currently have **no entered marks**, so their 0/F is correct; add marks on the Scores tab and transcripts reflect them. |
| Low | **Portal auth**: leave **phone-only login** for now — owner decision on 2026-10-06 (optional per-student PIN is the recommended future path if this is revisited). |
| ~~Low~~ | ~~Dead exports~~ — already removed in earlier commits (`ROLE_HINTS`/`positionLabel`/`clearLog` gone; `classLabel`/`courseTitle`/`COURSE_CONFIGS` are internal-only). |
| Low | Stray `total` note: `lib/transcript.ts` shows a stored per-subject `total` as a single SCORE row even if components also exist (Google Forms sync writes totals; imports write components — the two never mix). Documented behavior, not a bug. |
