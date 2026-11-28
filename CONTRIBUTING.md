# Lighthouse Scholar - Contributing Guidelines

## **Development Setup**

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
# Copy .env.example to .env and fill in values
# Required:
#   UPSTASH_REDIS_REST_URL
#   UPSTASH_REDIS_REST_TOKEN
#   SUPER_ADMIN_SECRET
#   ADMIN_SECRET
#   PORTAL_SESSION_SECRET

# 3. Install Playwright browsers
npx playwright install --with-deps

# 4. Run type check
npm run type-check

# 5. Start development server
npm run dev
# Visit: http://localhost:3000
```

## **Code Standards**

### **Anti-Vibecoding Pre-Flight Review** (from AGENTS.md)
All code must pass these checks before acceptance:

1. **No purple-to-blue gradients** - Use navy `#0B192C`, gold `#C9A227`, neutral grays
2. **No neon/dark-mode glows** - No ambient glow or floating radial color blooms
3. **WCAG AA contrast** - All text-background pairs meet ~4.5:1 minimum
4. **No raw emojis as UI icons** - Use Font Awesome solid icons consistently
5. **Data-bound status indicators only** - Tie to live state, strip decorative static dots
6. **Balanced layouts** - Use `repeat(auto-fit, minmax(...))`, no ragged rows

### **Branch Naming**
- Features: `feat/improvement-name`
- Fixes: `fix/issue-description`
- Docs: `docs/documentation-name`

### **Commit Messages**
- `feat: add new feature`
- `fix: resolve bug`
- `refactor: improve code structure`
- `docs: update documentation`
- `test: add/test coverage`

### **Pull Request Process**
1. Create feature branch from `main`
2. Implement changes following AGENTS.md standards
3. Add/updated tests for new functionality
4. Run `npm run type-check` and `npm run lint`
5. Submit PR with clear description
6. Address review feedback
7. Merge after approval

### **Testing Requirements**

#### **New Features Must Have:**
- Unit tests for logic functions
- Integration tests for API endpoints
- End-to-end tests covering critical user flows

#### **Test Coverage Minimums:**
- Authentication flows: 10 tests minimum
- Payment processing: 6 tests minimum
- Transcript generation: 4 tests minimum
- Attendance recording: 5 tests minimum

### **Branching Workflow**
1. `main` - Production-ready code only
2. `develop` - Integration branch for features
3. Feature branches branch off `develop`
4. PRs merge back to `develop`
5. Hotfixes branch off `main`, merge to both `main` and `develop`

### **Code Review Checklist**
- [ ] Follows AGENTS.md visual standards
- [ ] No purple-to-blue gradients or neon glows
- [ ] WCAG AA contrast verified
- [ ] No raw emojis as UI icons
- [ ] TypeScript type check passes
- [ ] ESLint passes
- [ ] Tests added and passing
- [ ] No breaking changes (or documented)
- [ ] Performance impact assessed
- [ ] Accessibility impact assessed