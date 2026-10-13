# AGENTS.md — Lighthouse Scholar Build Standards

Every line of code, layout scaffold, and architectural component in this repo must pass the **Anti-Vibecoding Pre-Flight Review** before it is written or accepted.

## Review checklist

### Visual & UI
1. **No purple-to-blue gradients** — reject default AI palettes relying on indigo, violet, or cyan-to-purple gradient text/buttons/backgrounds. Use clean neutral foundations, high-contrast typography, and the single brand palette (navy `#0B192C`, gold accent `#C9A227`, neutral grays).
2. **No neon / dark-mode glows** — no ambient glow, floating radial color blooms, or layered backdrop-blur "aurora" cards. Use crisp 1px borders, solid surface elevation, and subtle background contrast.
3. **Low-contrast surfaces** — never place white/light text on light card surfaces (or mid-grey text on white). Every text–background pair must meet WCAG AA (~4.5:1 for normal text): white text only on navy `#0B192C`, dark gold/amber surfaces use navy `#0B192C` text, and light-grey ink on white cards must be at least `#6b7280`.
4. **No raw emojis as UI icons** — navigation items, buttons, headings, and feature bullets must use the shared vector icon set (`components/ui/icon.tsx`, uniform Font Awesome solid). Data-bound text marks that carry real state (`✓` present, `✗` absent, `★` ratings, `✅/❌` in feedback messages) are allowed.
5. **Data-bound status indicators only** — every status dot/indicator must be tied to live application state and paired with explicit text labels. Strip decorative static dots.
6. **Balanced layouts & grids** — no fixed column counts that drop leftover cards onto ragged rows. Use `repeat(auto-fit, minmax(...))`, explicit spans whose units exactly fill the row, and alert if a grid is over- or under-filled. Skeleton placeholders must match the resolved grid count.

### Layout & Structure
7. **Card nesting (max depth: 1)** — flat container hierarchy. Prefer whitespace, dividers, and font-weight over stacked drop-shadow boxes.
8. **No monolithic megapages** — do not cram dozens of features into one client file with endless tabs. Split into clean sub-routes or modular components; page files should remain thin shells that orchestrate child components.
9. **No ghost feature footprints** — purge orphaned sub-systems, abandoned UI components, unused directory structures, and scaffolding (dead redirects, dangling asset manifests, placeholder dirs, unused debug scripts) as soon as an iteration is discarded. No subsystems may reference files that do not exist.

### Code & Technical
10. **Zero unnecessary dependencies** — default to native JS/TS, React primitives, and Tailwind for micro-utilities before adding any package.
11. **Uniform architecture & abstractions** — data fetching goes through the API/service layer (`/api/*` or `lib/*` service modules). Components never call `@/lib/kv` directly; that is reserved for route handlers and service modules.
12. **Strict dead code elimination (clean-as-you-go)** — immediately purge leftover variables, unused imports, orphaned files, and mock/scaffold states from previous iterations.
13. **Robust error boundaries & typed fallbacks** — no silent `catch {}` blocks, no unhandled promise rejections, no raw crashes. Use `console.error` at minimum, error states + typed fallback UI in components, and `error.tsx`/`loading.tsx` boundaries in route segments.
14. **Domain-local types, no type dumps** — keep interfaces next to their feature domain (`lib/typing-game/types.ts`, `types/<domain>.ts`). Do not grow a single `types/index.ts` grab-bag; use a thin re-export barrel if shared. Do not re-declare a shared interface inline.
15. **Built-in compliance & baseline structure** — core layouts keep footer links, terms, privacy, contact/support options, and production-grade completeness alongside the primary feature UI.

### Production & Compliance
16. **No hardcoded credentials or role lists** — user whitelists, role checks, and secrets must live in secure environment variables or structured auth policies (`lib/auth.ts`, `lib/session.ts`, Redis-backed whitelists). No literal fallback secrets in source, no duplicated role arrays, no personal-name-as-password behavior. Secrets must never ship in client bundles or localStorage in production.