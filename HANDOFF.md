# Handoff — lighthouse-scholar

## Repo & Git state
- `C:\Users\henry\Desktop\Web\lighthouse-scholar` · branch `main` · origin `https://github.com/Trapezium1239/lighthouse-scholar.git`
- **Fully pushed and synced**: local == `origin/main` at commit `369e4a2`, working tree clean, lint 0 errors, clean build.
- Concurrent actors push frequently — always `git fetch` + `git rebase origin/main` before pushing (never fast-forward). Watch for transcript/ScoresTab conflicts.

## App context
- Next.js 14 + Upstash Redis (DB `lighthouse-scholar`). Students in Redis `registrations`; scores `student.scores[subject][component]`; student unique ID = 11-digit phone. Port 3000.
- Name-based roles (case-sensitive): Super `Elected`; Admins `Mary`/`Esther`; Tutors `Israel`/`Similoluwa`/`Samuel`/`Moyosore`. `/api/admin/*` uses `checkAuth`; some `checkSuperAuth`.
- Score configs in `lib/scores.ts`: Basic = test(40)+exam(60) etc. (total 500 incl. Attendance 100); Master/Pro = `Cumulative(total 100)` + `Attendance(total 100)` = 200. Nigerian grading (A≥70, B≥60, C≥50, D≥40, F<40).

## What was just shipped (commit `369e4a2`, rebased onto 6 concurrent commits)
1. **CRITICAL `lib/transcript.ts`**: was hardcoded to test/exam/component1/2/3 so Master/Pro `Cumulative` always showed 0/F. Now iterates `subject.components` dynamically. Merged with concurrent features: subject-level-total import fallback (`typeof subjectScores.total`) + `round2()` 2-decimal rounding. Verified by 9-case standalone logic test, no Basic regression.
2. **New certificate feature** (fixed permanently-broken `/verify`): `app/api/admin/certificates/route.ts` + `components/admin/CertificatesTab.tsx`, registered in `app/admin/page.tsx` (id `certificates`, icon 🏅). Runtime-verified issue→verify→list→revoke.
3. **ScoresTab** `calcStudentTotal` clamps components to `comp.max`.
4. **Stats route** (`/api/admin/stats`): removed phantom `tutor_materials` read; `pendingTutors` counts real `tutors_whitelist` non-admins; tutors chart = Admins/Tutors.
5. **Tutor video/audio**: dead inputs wired through `/api/materials/upload` → `videoLink`/`audioLink` stored; shown as Video/Audio chips on `app/materials/page.tsx` + `app/portal/materials/page.tsx`.
6. **Promote button** gated to supers (`TutorsTab` gets `isSuper` prop).
7. **`app/sitemap.ts`**: removed dead `/courses/{slug}` and `/{slug}` URLs.
8. Removed unused `isDefaultTutorName` import in `lib/auth.ts`.

## Environment gotchas
- `Get-Content`/PowerShell console mangles UTF-8 (emojis/em-dashes) → false "corruption"; verify with the `read` tool.
- Dev server persists via `Start-Process cmd /c npx next dev > log 2>&1`; `Start-Job` doesn't survive tool calls. `Stop-Process -Name node` to kill.
- Temp scratch dir: `C:\Users\henry\AppData\Local\Temp\opencode`.
- Slow recursive PowerShell greps time out; use the `grep`/`glob` tools instead.

## Open items / next candidates
- **Portal phone-only auth** (no password/PIN) — a real security gap but a multi-file redesign with UX impact (students log in with just phone). Held off; needs a product decision before implementing.
- Dead exports remain: `ROLE_HINTS` (roles.ts:44), `positionLabel` (grading.ts:48), `clearLog` (log.ts:47, no callers), `export` on `classLabel`/`courseTitle`/`COURSE_CONFIGS` (internal-only). Low value; optional cleanup.
- Runtime smoke test of transcript Master/Pro end-to-end via a temp student (a standalone logic test passed, but no live Master student exists — all 26 students are Basic).
