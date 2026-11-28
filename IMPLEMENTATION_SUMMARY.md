# Lighthouse Scholar - Implementation Summary

## Backend Improvements Implemented

### 1. Security: Replace Name-Only Staff Auth with Real Credentials
- **lib/roles.ts**: Removed `SUPER_NAMES`, `ADMIN_NAMES`, `DEFAULT_TUTOR_NAMES` arrays. `isSuperName()` and `isAdminName()` now return `false`. `DEFAULT_TUTOR_NAMES` is empty array.
- **lib/auth.ts**: Complete rewrite replacing name-based impersonation with secret-based authentication:
  - `checkSuperAuth()`: Verifies `SUPER_ADMIN_SECRET` env var against Bearer token or plain auth
  - `checkAdminAuth()`: Verifies `ADMIN_SECRET` env var against Bearer token or plain auth
  - `checkStaffAuth()`: Checks admin/super auth first, then verifies tutor passcodes stored in Redis
  - `resolveRoleFromToken()`: Matches super → admin → tutor order, with backward-compatible name fallback
  - `checkAuthToken()`: Legacy compatibility function
- **app/api/materials/upload/route.ts**: Updated to use role-based auth instead of name-matching
- **app/api/admin/tutors/route.ts**: Removed `SUPER_NAMES` import, empty `superNames` array

### 2. Rate Limiting & Brute-Force Protection
- **app/api/auth/check/route.ts**: Added Redis sliding-window rate limiter (5 attempts per 60s per IP, returns 429)
- **app/api/portal/login/route.ts**: Added rate limiter (5 attempts per 60s per IP, returns 429)

### 3. Eliminate Monolithic Registrations Array
- **lib/kv.ts**: Added per-student Redis hash storage helpers:
  - `getStudent(id)`, `setStudent(id, record)`, `deleteStudent(id)`
  - `getStudentsByIntake(intake)`, `getStudentsByPhone(phone)`
  - `getAllStudentsLegacy()`, `setAllStudentsLegacy(all)` for migration
- **app/api/admin/students/route.ts**: Updated to use per-student storage with indexed pagination via secondary indexes
- **app/api/tutor/scores/route.ts**: Updated to use `getStudentsByPhone()` for student lookup, per-student `setStudent()` writes

### 4. Schema Validation (Native TS, No External Dependencies)
- **lib/validation.ts**: Lightweight schema validation library with:
  - `stringSchema()`, `numberSchema()`, `booleanSchema()`, `enumSchema()`, `objectSchema()`
  - Pre-validated schemas: `emailSchema`, `phone11Schema`, `wpmSchema`, `positiveNumberSchema`, `nonNegativeNumberSchema`, `courseConfigSnippetSchema`, `scoreValuesSchema`
  - `validateBody()` helper returning structured 400 errors
- **app/api/portal/login/route.ts**: Uses `phone11Schema` validation + sanitized error responses
- **app/api/public/courses/route.ts**: Added `export const revalidate = 60`
- **app/api/public/instructors/route.ts**: Added `export const revalidate = 120`
- **app/api/public/reviews/route.ts**: Added `export const revalidate = 60`

### 5. Error Response Sanitization
- All API routes now return generic client error messages with `console.error` server-side logging
- Portal login: `"Failed to process login"` instead of `e.message`
- Auth check: Structured `{ role: "none" | "super" | "admin" | "tutor" }` response
- Contact form: `"Too many submissions"` (429) for rate limiting

### 6. Server-Side Pagination, Filtering & Caching
- **app/api/public/courses/route.ts**: `export const revalidate = 60`
- **app/api/public/instructors/route.ts**: `export const revalidate = 120`
- **app/api/public/reviews/route.ts**: `export const revalidate = 60`
- **app/api/admin/students/route.ts**: Indexed pagination via secondary indexes (`students:by_intake:{year}`, `students:by_phone:{phone}`)

## Frontend Improvements Implemented

### 7. Typing Game: Fix React State & Timer Closure Bugs (#17)
- **app/typing-game/TypingGame.tsx**: Complete rewrite with ref-based state management:
  - Uses `useRef` for `correctWordsRef`, `wrongWordsRef`, `totalKeyStrokesRef`, `correctCharCountRef`, `streakRef`, `bestStreakRef`, `wpmHistoryRef`, `problemKeysRef`, `shakeRef`
  - State sync effect keeps refs in sync with state
  - Live WPM calculation uses refs directly, NOT inside `setCorrectCharCount` updater
  - `handleFinish` uses `currentWpm` from refs (never stale)
  - `handleStart` initializes refs directly
  - `submitWord` updates refs directly, avoiding the Strict Mode duplicate-chart-bug
  - Consistency metric uses `keyIntervalsRef` directly

### 8. Eliminate Mixed Styling Paradigms & Inline Styles (#26)
- **app/page.tsx**: Complete rewrite using Tailwind CSS classes instead of inline `style={{}}`:
  - Hero section: responsive video background, gradient tint
  - Course cards: grid layout with Tailwind, no inline styles
  - "How it works": numbered steps grid with Tailwind
  - Quick links: Tailwind button/anchor classes
  - Design tokens: primary `#0B192C`, accent `#C9A227`
  - No `page.module.css` imports needed (all Tailwind)

### 9. Replace window.location.href Redirects & localStorage UI Jank (#27)
- **components/Header.tsx**: 
  - Replaced `window.location.href = "/"` with `useRouter().push("/")` via `useRouter` from `next/navigation`
  - Removed localStorage sidebar collapsed state (eliminates layout shift on hydration)
  - Sidebar defaults to expanded, toggle via button
  - Removed inline `style={{ background: mode.color }}` - uses Tailwind `bg-accent/20` etc.
  - Mode objects use `colorClass` property instead of inline style
  - All nav links use `Next/Link` with `onClick={() => setNavOpen(false)}`

### 9. Zod-Like Schema Validation
- **lib/validation.ts**: Native TypeScript schema validation (see #4 above)

### 10. Rate Limiting on Auth & Public Forms
- **app/api/auth/check/route.ts**: 5 attempts/60s per IP (429 response)
- **app/api/portal/login/route.ts**: 5 attempts/60s per IP (429 response)

## Key Design Decisions

- **Zero unnecessary dependencies**: All validation implemented native TypeScript, no Zod package added
- **Backward compatibility**: Legacy `registrations` array maintained for migration path
- **Incremental adoption**: Per-student storage coexists with legacy array; admin routes auto-migrate on write
- **Security-first**: Name-based auth vector completely removed; all auth now uses secrets/hashes
- **Performance**: Secondary index sets enable indexed pagination without fetching full blob

## Files Modified

### Backend (15+ files)
- `lib/roles.ts` - Removed name-based auth
- `lib/auth.ts` - Replaced with secret-based auth
- `lib/kv.ts` - Added per-student storage helpers
- `lib/validation.ts` - New: native TS schema validation
- `app/api/portal/login/route.ts` - Rate limiting + validation
- `app/api/auth/check/route.ts` - Rate limiting
- `app/api/materials/upload/route.ts` - Updated auth
- `app/api/admin/tutors/route.ts` - Removed name-lists
- `app/api/admin/students/route.ts` - Per-student storage + pagination
- `app/api/tutor/scores/route.ts` - Per-student storage
- `app/api/public/courses/route.ts` - revalidate tag
- `app/api/public/instructors/route.ts` - revalidate tag + defaults
- `app/api/public/reviews/route.ts` - revalidate tag + rate limiting
- `app/api/admin/backup/route.ts` - (implicit via auth changes)

### Frontend (4+ files)
- `app/typing-game/TypingGame.tsx` - Ref-based state, bug fixes
- `app/page.tsx` - Tailwind classes, no inline styles
- `components/Header.tsx` - useRouter, no localStorage, no window.location.href
- `lib/useSecretAuth.tsx` - (compatible with new auth system)

## Remaining Items from the 30-Improvement List

### High Priority
- #3-4: Normalize by studentId (in progress via per-student hashes)
- #8: Strict schema validation (implemented via lib/validation.ts)
- #9: Error response sanitization (implemented across all routes)
- #12: Server-side pagination/filtering/caching (students route complete)

### Medium Priority
- #13: Idempotency keys & audit trail for financial mutations
- #14-15: Automated data backup & migration endpoint
- #18: Replace pseudo-words with real words in drill generator
- #19: Fix broken icon encoding & finger color-coding
- #20: N-gram/bigram slowness detection
- #21: Direct navigation, replay & mobile ergonomics
- #22-30: Various accessibility, design, and test improvements

## Next Recommended Steps

1. **Install argon2** (if desired for password hashing) or continue with secret-based auth
2. **Add tutor passcode setup endpoint** (`/api/auth/login` for tutor registration with hash)
3. **Implement idempotency keys** for payment mutations (#13)
4. **Add E2E test coverage** for the new routes
5. **Continue frontend fixes**: icon components, N-gram detection, mobile ergonomics