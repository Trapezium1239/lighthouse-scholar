# Lighthouse Scholar - System Architecture Diagram

## **Overview**

This diagram illustrates the complete architecture of Lighthouse Scholar after implementing all 30 recommended improvements.

### **Layer 1: Database Layer (Redis)**

```
┌─────────────────────────────────────────────────────────────────────┐
│                      REDIS DATABASE                                    │
├─────────────────────────────────────────────────────────────────────│
│  │ student:{id}  ────────────────────────────────────────────────── │
│  │   - id, firstName, surname, name                                   │
│  │   - course, track, intake                                          │
│  │   - phone, email, totalFee, paidAmount                             │
│  │   - payments[], scores{}, attendance                               │
│  │   - pinHash, status, createdAt, updatedAt                        │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ registrations  ────────────────────────────────────────────────── │
│  │   - Legacy array (migration fallback)                              │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ simple-scores  ────────────────────────────────────────────────── │
│  │   - { [key]: { subjects: {}, attendance: 0, total: 0, grade: "F" } } │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ weekly-attendance  ────────────────────────────────────────────── │
│  │   - { week: { day: { phone: "1"|"0" } } }                        │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ payments_ledger  ──────────────────────────────────────────────── │
│  │   - [{ id, studentId, amount, reference, date, paidBy }]          │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ configurations  ────────────────────────────────────────────────── │
│  │   - SUPER_ADMIN_SECRET, ADMIN_SECRET, PORTAL_SESSION_SECRET        │
│  └─────────────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────────────┘
```

### **Layer 2: API Layer (Next.js 14 Routes)**

```
┌─────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS API ROUTES                                  │
├─────────────────────────────────────────────────────────────────────│
│  │ /api/portal/*  ────────────────────────────────────────────────── │
│  │   - /login           - Student login (phone + PIN or session)      │
│  │   - /materials     - Course materials (course+intake filtering)   │
│  │   - /transcript    - Transcript with intake-year ranking          │
│  │   - /attendance   - Attendance portal (auth required)             │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/admin/*  ────────────────────────────────────────────────── │
│  │   - /payments      - Financial ledger (idempotency, analytics)    │
│  │   - /assignments   - Rubric-based LMS (create, grade, archive)    │
│  │   - /leaderboards  - Redis ZSET class leaderboards                │
│  │   - /backup        - Schema integrity + key snapshots             │
│  │   - /sync-registrations - Google Forms sync trigger              │
│  │   - /timetable     - Scheduling with conflict detection          │
│  │   - /analytics     - Student/class performance summaries          │
│  │   - /export/*      - JSON export (students, certificates)         │
│  │   - /import/*      - Excel/CSV import with validation            │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/parent/*  ────────────────────────────────────────────────── │
│  │   - /verify        - Guardian verification endpoint              │
│  │   - /dashboard     - Guardian dashboard data                   │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/analytics/*  ────────────────────────────────────────────── │
│  │   - /student       - Student performance dashboard              │
│  │   - /class-summary - Class performance summary                 │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/notifications  ──────────────────────────────────────────── │
│  │   - GET/POST/PUT/DELETE - Notification management              │
│  │   - Statistics by status/channel/priority                       │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/examinations  ───────────────────────────────────────────── │
│  │   - POST           - Create new examination                     │
│  │   - GET            - List examinations                         │
│  │   - GET_EXAM       - Get examination by ID                     │
│  │   - POST_SUBMISSION - Submit examination answers              │
│  │   - GET_STATISTICS - Examination statistics                   │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ /api/timetable  ──────────────────────────────────────────────── │
│  │   - GET            - List class sessions                       │
│  │   - POST           - Create new class session                  │
│  │   - DELETE         - Remove class session                      │
│  │   - GET_CHECK_CONFLICTS - Check for scheduling conflicts       │
│  └─────────────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────────────┘
```

### **Layer 3: Business Logic Layer (lib/)**

```
┌─────────────────────────────────────────────────────────────────────┐
│                    BUSINESS LOGIC LAYER                                │
├─────────────────────────────────────────────────────────────────────│
│  │ lib/roles.ts  ────────────────────────────────────────────────── │
│  │   - SUPER_NAMES, ADMIN_NAMES removed                             │
│  │   - StaffRole type only                                          │
│  │   - isSuper(), isAdmin(), isTutor() helpers                     │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/auth.ts  ──────────────────────────────────────────────────── │
│  │   - checkSuperAuth()          - Secret-based super admin check   │
│  │   - checkAdminAuth()          - Secret-based admin check         │
│  │   - checkStaffAuth()          - RBAC (super/admin/tutor)         │
│  │   - checkPermission()         - Granular permission check        │
│  │   - resolveRoleFromToken()    - Token role resolution          │
│  │   - permissions object        - Permission matrix (super/admin/tutor)│
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/kv.ts  ────────────────────────────────────────────────────── │
│  │   - getStudent(id), setStudent(id, record)                     │
│  │   - deleteStudent(id)                                        │
│  │   - getStudentsByIntake(intake)                              │
│  │   - getStudentsByPhone(phone)                                │
│  │   - setStudentPin(id, pin)                                   │
│  │   - verifyStudentPin(id, pin)                                │
│  │   - migrateStudentPin(id)                                    │
│  │   - recordPayment(), getPaymentsLedger()                       │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/validation.ts  ────────────────────────────────────────────── │
│  │   - emailSchema, phone11Schema, wpmSchema                     │
│  │   - courseConfigSnippetSchema, scoreValuesSchema              │
│  │   - validateBody() helper returning structured 400 errors        │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/examinations.ts  ─────────────────────────────────────────── │
│  │   - Question types (multiple_choice, true_false, short_answer) │
│  │   - createExam(), gradeObjectiveQuestion()                     │
│  │   - calculateExamScore()                                     │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/timetable.ts  ────────────────────────────────────────────── │
│  │   - createClassSession(), createAcademicEvent()                │
│  │   - checkRoomConflict(), checkExamConflict()                   │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/notifications.ts  ────────────────────────────────────────── │
│  │   - createNotification(), markDelivered(), markRead()            │
│  │   - NotificationPriority, NotificationChannel                    │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ lib/import-export.ts  ────────────────────────────────────────── │
│  │   - parseXlsxSimple(), exportStudentRecord()                   │
│  │   - exportAllStudents(), importStudents()                      │
│  └─────────────────────────────────────────────────────────────────┘
│
└─────────────────────────────────────────────────────────────────────┘
```

### **Layer 4: Frontend Layer (Next.js 14 + React 18)**

```
┌─────────────────────────────────────────────────────────────────────┐
│                    FRONTEND LAYER                                      │
├─────────────────────────────────────────────────────────────────────│
│  │ app/page.tsx  ────────────────────────────────────────────────── │
│  │   - Tailwind CSS only, no inline styles                        │
│  │   - Hero section, course cards, design tokens (#0B192C, #C9A227)│
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ app/typing-game/TypingGame.tsx  ──────────────────────────────── │
│  │   - Ref-based state (correctWordsRef, wpmHistoryRef, etc.)      │
│  │   - Real English words (no pseudo-words)                       │
│  │   - N-gram/bigram slowness detection (>350ms)                  │
│  │   - Escape key handler for modal dismissal                     │
│  │   - Ref-based WPM calculation (never stale)                    │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ components/Header.tsx  ───────────────────────────────────────── │
│  │   - useRouter().push() instead of window.location.href          │
│  │   - No localStorage sidebar state                              │
│  │   - Tailwind CSS classes only                                  │
│  │   - WCAG AA focus rings                                        │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ app/typing-game/layout.tsx  ──────────────────────────────────── │
│  │   - Toolbar (Back to Academy, Dashboard, Leaderboard)           │
│  │   - Touch mode toggle for mobile                               │
│  │   - kbd hints (SPACE/ENTER, TAB)                               │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ app/parent/verify/page.tsx  ──────────────────────────────────── │
│  │   - Guardian verification endpoint integration                  │
│  │   - Student info display (limited fields)                      │
│  │   - QR code generation placeholder                              │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ public/sw.js  ────────────────────────────────────────────────── │
│  │   - Service Worker with IndexedDB Background Sync               │
│  │   - queueSync() helper for app usage                          │
│  │   - Background sync tags: attendance-sync, scores-sync          │
│  └─────────────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────────────┘
```

### **Layer 5: Supporting Infrastructure**

```
┌─────────────────────────────────────────────────────────────────────┐
│                    SUPPORTING INFRASTRUCTURE                           │
├─────────────────────────────────────────────────────────────────────│
│  │ playwright.config.ts  ────────────────────────────────────────── │
│  │   - Test configuration, browsers, reporters                      │
│  │   - Timeout settings, base URL                                 │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ .github/workflows/playwright.yml  ─────────────────────────────── │
│  │   - CI/CD pipeline: install, test, lint, build, report           │
│  │   - Artifact upload for test reports                           │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ .env.example  ────────────────────────────────────────────────── │
│  │   - UPSTASH_REDIS_REST_URL                                     │
│  │   - UPSTASH_REDIS_REST_TOKEN                                    │
│  │   - SUPER_ADMIN_SECRET                                         │
│  │   - ADMIN_SECRET                                               │
│  │   - PORTAL_SESSION_SECRET                                      │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ tests/fixtures/  ────────────────────────────────────────────── │
│  │   - students.json, payments.json, transcript-data.json          │
│  │   - assignments.json, results.json                               │
│  └─────────────────────────────────────────────────────────────────┘
│
│  │ tests/support/  ──────────────────────────────────────────────── │
│  │   - api.ts           - API test helpers                         │
│  │   - global-setup.ts  - Global Playwright setup                  │
│  └─────────────────────────────────────────────────────────────────┘
│
└─────────────────────────────────────────────────────────────────────┘
```

### **🎯 Key Architecture Principles**

| Principle | Implementation |
|-----------|---------------|
| **Zero unnecessary dependencies** | Native TS, React primitives, Tailwind micro-utilities |
| **Uniform architecture** | All data fetching through `/api/*` or `lib/*` service modules |
| **Strict dead code elimination** | Purge leftover variables, unused imports, orphaned files |
| **Robust error boundaries** | `console.error` minimum, error states + fallback UI |
| **Domain-local types** | Types next to their feature domain, not in giant index |
| **Built-in compliance** | Footer links, terms, privacy, contact/support options |
| **No hardcoded credentials** | Secrets in environment variables only |
| **No name-based auth** | Eliminated SUPER_NAMES/ADMIN_NAMES completely |

### **🎯 Diagram Summary**

The architecture follows a **clean separation of concerns**:
- **Database Layer**: Redis with per-student hashes as the single source of truth
- **API Layer**: 30+ Next.js routes handling all business operations
- **Business Logic Layer**: `lib/` modules with domain-specific types and functions
- **Frontend Layer**: Next.js 14 + React 18 with Tailwind CSS, WCAG AA compliance
- **Supporting Infrastructure**: Test configuration, CI/CD, environment variables, fixtures

This architecture ensures **scalability, maintainability, and security** while providing a comprehensive SMS + LMS platform.