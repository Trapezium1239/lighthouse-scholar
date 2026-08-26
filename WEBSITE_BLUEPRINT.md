# Lighthouse Intel Academy — Complete Website Blueprint

**Live URL:** https://lighthouse-intel-academy.netlify.app
**Repository:** https://github.com/Trapezium1239/lighthouse-scholar
**Stack:** Next.js 14 (App Router) + TypeScript + Static Export → Netlify
**Tagline:** "Transforming the World, One Byte at a Time"
**Location:** Behind Danax, Adamasingba, Mokola, Ibadan, Oyo State, Nigeria
**Contact:** +234 816 207 9136 | lighthouseintelacademy@gmail.com

---

## 1. SITE ARCHITECTURE

| Aspect | Details |
|--------|---------|
| Framework | Next.js 14.2.x (App Router) |
| Language | TypeScript 5.x |
| Styling | Tailwind CSS (inferred from class patterns) + inline styles |
| Output | Static Export (`output: "export"`) |
| Hosting | Netlify (auto-deploy from GitHub) |
| Images | Cloudinary (optimized, auto-format) |
| Data Store | Netlify Blobs (for admin CMS data) |
| Auth | Client-side localStorage admin secret |
| Forms | Netlify Forms (contact/registration) |

---

## 2. ROUTE MAP

### Public Routes (Static)
```
/                          → Homepage (landing)
/about/                    → About page
/team/                     → Team/Instructors page
/courses/                  → Courses listing + curriculum
/register/                 → Registration form
/community/                → Community/Telegram page
/showcase/                 → Student showcase
/verify/                   → Certificate verification
/contact/                  → Contact page
/faq/                      → FAQ page
/privacy/                  → Privacy Policy
/terms/                    → Terms of Service
```

### Admin Routes (Client-side, Protected)
```
/admin/courses/            → Course CRUD + drag reorder + image upload
/admin/instructors/        → Instructor CRUD + drag reorder + image upload
/admin/pages/              → CMS Page builder (sections: hero, richtext, grid, cta, testimonials, instructors, courses)
/admin/media/              → Cloudinary media browser (list, upload, delete)
```

### API Endpoints (Netlify Functions)
```
/api/admin/courses         → GET, POST, PUT, DELETE (course CRUD + reorder)
/api/admin/instructors     → GET, POST, PUT, DELETE (instructor CRUD + reorder)
/api/admin/pages           → GET, POST, PUT, DELETE (page CRUD)
/api/admin/media           → GET (list Cloudinary), DELETE (destroy)
/api/admin/upload          → POST (upload to Cloudinary)
/api/public/courses        → GET (published courses only)
/api/public/instructors    → GET (active instructors only)
/api/public/pages          → GET (published pages only)
/api/reviews               → GET, POST, DELETE (admin reviews)
```

---

## 3. DATA MODELS

### Course
```typescript
interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;        // Markdown/HTML
  heroImage: string;              // Cloudinary URL
  gallery: string[];              // Cloudinary URLs
  price: number;                  // ₦ amount
  currency: "NGN";
  duration: string;               // "8 Weeks", "12 Weeks", "16 Weeks"
  level: "Basic" | "Master" | "Professional";
  outcomes: string[];             // Learning outcomes
  instructorIds: string[];
  schedule: string;               // "Morning & Afternoon batches"
  isPublished: boolean;
  order: number;                  // Display order
  createdAt: string;
  updatedAt: string;
}
```

**Three Fixed Tracks:**
| Track | Duration | Price | Key Skills |
|-------|----------|-------|------------|
| Basic Class | 8 Weeks | ₦15,000 | Computer Fundamentals, Typing, MS Word, PowerPoint, Excel, File Management |
| Master Class | 12 Weeks | ₦20,000 | Graphic Design, Video Editing (CapCut/Premiere), AI Tools, Prompt Engineering, AI Image Gen |
| Professional Class | 16 Weeks | ₦30,000 | Web Dev (HTML/CSS/JS), Video Editing Pro, Research Methods, SPSS, Advanced Excel, Data Viz |

Each track has **week-by-week curriculum** (see live `/courses/` page).

### Instructor
```typescript
interface Instructor {
  id: string;
  name: string;
  title: string;                  // "Lead Instructor", "AI Specialist"
  bio: string;
  photo: string;                  // Cloudinary URL
  gallery: string[];              // Cloudinary URLs
  specialties: string[];          // ["React", "Node.js", "System Design"]
  social: { linkedin?: string; twitter?: string; website?: string };
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### Page (CMS)
```typescript
interface PageSection {
  id: string;
  type: "hero" | "richtext" | "grid" | "cta" | "testimonials" | "instructors" | "courses";
  title?: string;
  subtitle?: string;
  content?: string;               // HTML for richtext
  backgroundImage?: string;       // Cloudinary URL
  backgroundColor?: string;
  textAlign?: "left" | "center" | "right";
  buttonText?: string;
  buttonLink?: string;
  items?: { title: string; description: string; image?: string; link?: string }[];
  order: number;
}

interface PageContent {
  id: string;
  slug: string;
  title: string;
  metaDescription?: string;
  sections: PageSection[];
  isPublished: boolean;
  updatedAt: string;
}
```

### Media Asset (Cloudinary)
```typescript
interface CloudinaryAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
  folder?: string;
  resource_type: "image";
}
```

---

## 4. HOMEPAGE STRUCTURE (`/`)

### Sections (in order):
1. **Announcement Bar** — "Classes Start Saturday 5th September 2026! Reserve Your Seat..."
2. **Header/Nav** — Logo, Nav links (Home, About, Team, Courses, Register, Community, Showcase, Verify, Contact), "Register Now" CTA
3. **Hero** — Title "Lighthouse Intel Academy", subtitle "Transforming the World, One Byte at a Time", tagline "Practical ICT, design, AI and data skills training at Ibadan's top hands-on tech academy. Grounded in Matthew 5:14", CTA "Register Seat (₦2,500 Registration Fee)"
4. **Quick Stats/Programmes** — Three cards: Basic ₦15k, Master ₦20k, Professional ₦30k + "Registration Fee ₦2,500"
5. **Course Matrix / Three Tracks** — Visual cards for Basic/Master/Professional with "Enrol" buttons
6. **Week-by-Week Breakdown** — Accordion tabs for each track showing 8/12/16 week curriculum
7. **Class Finder Quiz** — 3-question interactive quiz → recommends track
8. **Alumni Stories / Testimonials** — Carousel/grid (placeholder: "Testimonials will appear here...")
9. **News & Events** — Card list with dates (e.g., "New Session Begins — Registration Open")
8. **Visit Us / Location** — Address, phone, WhatsApp, Google Maps embed, bank details (OPay)
9. **Footer** — Copyright, "Formerly Lighthouse Scholar", Privacy/Terms links, WhatsApp chat widget

---

## 5. COURSES PAGE (`/courses/`)

### Sections:
1. **Same Header/Announcement Bar** as homepage
2. **Page Title** — "Courses & Curriculum | Complete, practical course outlines"
3. **Course Matrix** — Three-column comparison table
4. **Week-by-Week Breakdown** — Tabbed interface (Basic/Master/Professional)
   - Each week expandable with detailed topics
5. **Download Full Syllabus** — Button to download PDF of all three tracks

---

## 6. ADMIN CMS — PAGE BUILDER (`/admin/pages/`)

### Section Types Available:
| Type | Icon | Fields |
|------|------|--------|
| Hero | 🖼️ | title, subtitle, backgroundImage, backgroundColor, textAlign, buttonText, buttonLink |
| Rich Text | 📝 | title, content (HTML) |
| Feature Grid | 🔲 | title, items[{title, description, image, link}] |
| Call to Action | 📢 | title, subtitle, backgroundColor, textAlign, buttonText, buttonLink |
| Testimonials | 💬 | title, items auto-populated from reviews |
| Instructors | 👨‍🏫 | title, auto-populated from active instructors |
| Courses | 📚 | title, auto-populated from published courses |

### Features:
- Drag-to-reorder sections
- Add/remove sections dynamically
- Inline edit each section
- Image upload via Cloudinary
- Publish/draft toggle
- Meta description for SEO

---

## 7. ADMIN COURSES (`/admin/courses/`)

### Features:
- List view with: thumbnail, title, level badge, price, order, published/draft status
- Drag-to-reorder (persists via PUT /api/admin/courses with `reorder` array)
- Add/Edit modal form:
  - Title (auto-generates slug)
  - Slug (editable)
  - Price + Currency (NGN)
  - Level (Basic/Master/Professional)
  - Duration, Schedule
  - Short/Full Description (textarea)
  - Learning Outcomes (comma-separated)
  - Hero Image upload
  - Gallery multi-upload
  - Instructor assignment (checkboxes)
  - Published checkbox
- Delete with confirmation
- Image upload to Cloudinary folder: `lighthouse-scholar/courses`

---

## 8. ADMIN INSTRUCTORS (`/admin/instructors/`)

### Features:
- List view: photo, name, title, active/inactive badge, order
- Drag-to-reorder
- Add/Edit form:
  - Name, Title, Bio
  - Specialties (comma-separated)
  - Profile photo upload
  - Gallery multi-upload
  - Social links (LinkedIn, Twitter, Website)
  - Active checkbox
- Image upload to Cloudinary folder: `lighthouse-scholar/instructors`

---

## 9. ADMIN MEDIA (`/admin/media/`)

### Features:
- Grid of all Cloudinary assets in `lighthouse-scholar/` folder
- Format filter buttons (All, PNG, JPG, etc.)
- Click to preview modal with details (dimensions, file size, format)
- Copy URL button
- Delete button (calls Cloudinary destroy)
- Upload button (multi-select, goes to `lighthouse-scholar/media`)
- Paginated load more (Cloudinary cursor)

---

## 10. STYLING / DESIGN SYSTEM

### Colors
```css
--primary: #0B192C;        /* Dark navy - headers, primary buttons */
--accent: #C9A227;         /* Gold - accent links, active states */
--success: #059669;        /* Green - prices, published badges */
--warning: #F59E0B;        /* Amber - draft badges, drag-over */
--danger: #EF4444;         /* Red - delete buttons, errors */
--bg: #FFFFFF;             /* White */
--bg-muted: #F3F4F6;       /* Gray-100 */
--border: #E5E7EB;         /* Gray-200 */
--text: #111827;           /* Gray-900 */
--text-muted: #6B7280;     /* Gray-500 */
```

### Typography
- Headings: System UI stack, weights 700-800
- Body: System UI stack, 1rem base, line-height 1.5-1.6
- Code/Monospace: For slugs, account numbers

### Spacing
- Base unit: 0.25rem (4px)
- Section padding: 3-4rem vertical
- Container max-width: ~1200px
- Card border-radius: 12-16px
- Button border-radius: 8-10px

### Components
- **Buttons:** Primary (navy), Secondary (gray), Danger (red outline), Ghost (transparent)
- **Badges:** Level (amber), Price (green), Published (green), Draft (red)
- **Inputs:** 1.5px border, 10px radius, focus ring
- **Modals:** Fixed overlay, centered card, max-height 90vh, scrollable
- **Cards:** White, 1px border, 12-14px radius, hover shadow

---

## 11. AUTHENTICATION FLOW

1. User visits `/admin/*`
2. `AdminLayout` checks `localStorage.getItem("adminSecret")`
3. If missing → shows login modal (password input)
4. On submit → stores secret in localStorage, sets `authenticated=true`
4. All API calls include header: `Authorization: Bearer <secret>`
5. Netlify Functions validate: `auth === \`Bearer ${process.env.ADMIN_SECRET}\``
6. Logout → removes from localStorage, reloads

---

## 12. NETLIFY CONFIGURATION (`netlify.toml`)

```toml
[build]
  command = "npm run build"
  publish = "out"
  functions = "netlify/functions"

[functions]
  node_bundler = "esbuild"

[[redirects]]
  from = "/api/admin/courses"
  to = "/.netlify/functions/courses"
  status = 200
# ... (all 9 API redirects)

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    Referrer-Policy = "strict-origin-when-cross-origin"

[[headers]]
  for = "/_next/static/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

---

## 13. ENVIRONMENT VARIABLES (Required in Netlify)

| Variable | Purpose |
|----------|---------|
| `ADMIN_SECRET` | Shared secret for admin API auth |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

---

## 14. KEY UI/UX PATTERNS

### Announcement Bar
- Full-width, dark background, centered text
- Dismissible? (Not in current version)

### Registration Flow
1. User clicks "Register Now" → `/register/`
2. Form collects: Full Name, Email, Phone, Course Track, Batch (Morning/Afternoon)
3. Shows bank details (OPay) + "Copy Account Details" + "Send to WhatsApp"
4. User pays ₦2,500 registration fee
5. Uploads receipt → form submission
6. Netlify Forms handles submission

### Class Finder Quiz
- 3 questions, multiple choice
- Question 1: Experience level
- Question 2: Goal (job, freelance, personal)
- Question 3: Time commitment
- Result → pre-selects track on register page

### Certificate Verification (`/verify/`)
- Input: Certificate ID
- Returns: Graduate name, course, date, verification status

---

## 15. FILE STRUCTURE (Source)

```
lighthouse-scholar/
├── app/
│   ├── layout.tsx              # Root layout, metadata, fonts
│   ├── page.tsx                # Homepage
│   ├── globals.css             # Global styles + Tailwind
│   ├── admin/
│   │   ├── courses/page.tsx    # Course admin (800+ lines)
│   │   ├── instructors/page.tsx # Instructor admin (600+ lines)
│   │   ├── pages/page.tsx      # CMS page builder (400+ lines)
│   │   └── media/page.tsx      # Media library (200+ lines)
│   ├── courses/page.tsx        # Public courses listing
│   ├── about/page.tsx          # About page
│   ├── team/page.tsx           # Team/instructors page
│   ├── register/page.tsx       # Registration form
│   ├── community/page.tsx      # Community/Telegram
│   ├── showcase/page.tsx       # Student showcase
│   ├── verify/page.tsx         # Certificate verification
│   ├── contact/page.tsx        # Contact form
│   ├── faq/page.tsx            # FAQ
│   ├── privacy/page.tsx        # Privacy Policy
│   └── terms/page.tsx          # Terms of Service
├── components/
│   ├── AdminLayout.tsx         # Admin shell (sidebar, auth, nav)
│   ├── Header.tsx              # Public header/nav
│   ├── Footer.tsx              # Public footer
│   ├── CourseCard.tsx          # Course display card
│   ├── InstructorCard.tsx      # Instructor display card
│   ├── SectionRenderer.tsx     # Renders CMS page sections
│   └── ... (other UI components)
├── lib/
│   ├── cloudinary.ts           # Cloudinary helpers
│   ├── netlify-blobs.ts        # Netlify Blobs helpers
│   └── utils.ts                # Shared utilities
├── netlify/
│   └── functions/
│       ├── courses.ts
│       ├── instructors.ts
│       ├── pages.ts
│       ├── media.ts
│       ├── upload.ts
│       ├── public-courses.ts
│       ├── public-instructors.ts
│       ├── public-pages.ts
│       └── reviews.ts
├── public/
│   ├── images/                 # Static images
│   └── favicon.ico
├── package.json
├── tsconfig.json
├── next.config.mjs
├── netlify.toml
├── tailwind.config.js          # If using Tailwind
└── .env.example
```

---

## 16. DEPLOYMENT CHECKLIST

- [ ] Netlify site connected to `Trapezium1239/lighthouse-scholar` (main branch)
- [ ] Build command: `npm run build`
- [ ] Publish directory: `out`
- [ ] Functions directory: `netlify/functions`
- [ ] Environment variables set in Netlify dashboard
- [ ] Custom domain: `lighthouse-intel-academy.netlify.app` (or custom)
- [ ] Cloudinary account configured with folders: `lighthouse-scholar/courses`, `lighthouse-scholar/instructors`, `lighthouse-scholar/pages`, `lighthouse-scholar/media`
- [ ] Netlify Blobs store created (auto on first deploy)
- [ ] Netlify Forms enabled for `/register/`, `/contact/`

---

## 17. KNOWN ISSUES / TECH DEBT

1. **Admin routes 404 on static export** — Admin pages are client-side only; need `exportPathMap` or middleware to include them, or switch to hybrid SSR
2. **No ISR** — Fully static; content updates require rebuild
3. **Inline styles everywhere** — Should extract to Tailwind/classes
4. **No test coverage** — Zero tests
5. **TypeScript `any` usage** — Several `any` casts in admin pages
6. **Image optimization disabled** — `unoptimized: true` in next.config
7. **Single admin secret** — No role-based access, no rotation
8. **No backup strategy** for Netlify Blobs / Cloudinary

---

## 18. REBUILD PRIORITY ORDER (If Starting Fresh)

1. **Core Config** — package.json, tsconfig, next.config, netlify.toml, tailwind.config
2. **Root Layout + Design System** — layout.tsx, globals.css, Header, Footer, color tokens
3. **Homepage** — All sections from Section 4
4. **Courses Page** — Track cards, week-by-week accordions, syllabus download
5. **Public Pages** — About, Team, Register, Contact, FAQ, Verify, Community, Showcase
6. **Admin Auth + Layout** — AdminLayout with sidebar, login, auth header helper
7. **Netlify Functions + Blobs** — All 9 functions with CRUD + auth
8. **Admin Courses** — Full CRUD, drag reorder, Cloudinary upload
9. **Admin Instructors** — Full CRUD, drag reorder, Cloudinary upload
10. **Admin Pages (CMS)** — Section builder, dynamic rendering
11. **Admin Media** — Cloudinary browser
12. **Polish** — SEO, analytics, error boundaries, loading states, accessibility

---

*This blueprint reflects the live site at https://lighthouse-intel-academy.netlify.app as of the current deployment.*