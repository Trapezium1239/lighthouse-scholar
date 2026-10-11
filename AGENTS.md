# AGENTS.md — Lighthouse Scholar Build Standards

Every line of code, layout scaffold, and architectural component in this repo must pass the **Anti-Vibecoding Pre-Flight Review** before it is written or accepted.

## Review checklist

### Visual & UI
1. **No purple-to-blue gradients** — reject default AI palettes relying on indigo, violet, or cyan-to-purple gradient text/buttons/backgrounds. Use clean neutral foundations, high-contrast typography, and the single brand palette (navy `#0B192C`, gold accent `#C9A227`, neutral grays).
2. **No neon / dark-mode glows** — no ambient glow, floating radial color blooms, or layered backdrop-blur "aurora" cards. Use crisp 1px borders, solid surface elevation, and subtle background contrast.
3. **Card nesting (max depth: 1)** — flat container hierarchy. Prefer whitespace, dividers, and font-weight over stacked drop-shadow boxes.
4. **No raw emojis as UI icons** — navigation items, buttons, headings, and feature bullets must use the shared vector icon set (`components/ui/icon.tsx`, uniform Font Awesome solid). Data-bound text marks that carry real state (`✓` present, `✗` absent, `★` ratings, `✅/❌` in feedback messages) are allowed.
5. **Data-bound status indicators only** — every status dot/indicator must be tied to live application state and paired with explicit text labels. Strip decorative static dots.

### Code & Technical
6. **Zero unnecessary dependencies** — default to native JS/TS, React primitives, and Tailwind for micro-utilities before adding any package.
7. **Uniform architecture & abstractions** — data fetching goes through the API/service layer (`/api/*` or `lib/*` service modules). Components never call `@/lib/kv` directly; that is reserved for route handlers and service modules.
8. **Strict dead code elimination (clean-as-you-go)** — immediately purge leftover variables, unused imports, orphaned files, and mock/scaffold states from previous iterations.
9. **Robust error boundaries & typed fallbacks** — no silent `catch {}` blocks, no unhandled promise rejections, no raw crashes. Use `console.error` at minimum, error states + typed fallback UI in components, and `error.tsx`/`loading.tsx` boundaries in route segments.
10. **Built-in compliance & baseline structure** — core layouts keep footer links, terms, privacy, contact/support options, and production-grade completeness alongside the primary feature UI.