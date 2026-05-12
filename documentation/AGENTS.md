# AGENTS.md

## Critical Rules (Non-Negotiable)

**NEVER commit unless user explicitly says "commit this" or "create a commit".**

| Action       | Required User Input                         |
| ------------ | ------------------------------------------- |
| `git add`    | "commit this" or "stage these files"        |
| `git commit` | "commit", "create commit", or "commit this" |
| `git push`   | "push to remote" or "push this"             |
| `git reset`  | "revert" or "reset commits"                 |
| Delete files | "delete", "remove", or "clean up"           |
| `.env` edit  | Only `.env.example` — never real secrets    |

---

## Commands

### Development

```bash
docker-compose up -d          # Start postgres + backend + frontend
npm run backend:dev           # Backend only (requires postgres running)
npm run frontend:dev          # Frontend only
```

### Before Committing

```bash
npm run lint && npm run typecheck && npm run test
```

Or target a specific workspace:

```bash
npm run backend:test          # Backend tests only
npm run frontend:test         # Frontend tests only
npm run lint:fix              # Auto-fix lint errors across workspaces
```

### Database (run from `backend/`)

```bash
npx prisma generate           # REQUIRED after schema changes, before builds
npx prisma migrate dev        # Create and apply migration
npx prisma studio             # GUI browser
npm run db:seed               # Seed initial tags
npm run db:reset              # Clean + seed + fixtures
```

### Testing

Backend tests need a running test database:

```bash
cd backend && npm run test:setup   # Start test DB + migrate
cd backend && npm run test          # Run all backend tests
cd frontend && npm run test         # Run frontend tests
```

---

## Architecture

Monorepo with npm workspaces. `frontend/` (React+Vite+TS+Tailwind) and `backend/` (Express+TS+Prisma).

### Data Flow

```
frontend/services/  → hooks/ (React Query) → components/
backend/routes/    → controllers/ → services/ (Prisma queries)
```

### Key Directories

- `backend/src/__tests__/` — all backend tests (not co-located with source)
- `frontend/src/pages/admin/` — SuperAdmin dashboard (real data, Recharts)
- `bruno/` — API test collection (run with Bruno client)
- `documentation/` — CONTEXT, API, DATABASE, ROUTES, PAGES, ARCHITECTURE docs

---

## Gotchas

1. **Prisma generate is required** before backend builds/typechecks; stale client causes runtime errors
2. **Backend tests are single-threaded** (vitest `singleThread: true`)
3. **Pre-push hook runs backend tests** — push fails if tests fail
4. **Pre-commit hook validates commit messages** — must match `type(scope): description`
5. **Test DB is separate**: `atomegroup_test` (not `atomegroup`)
6. **CI uses Node 24** (not latest)
7. **Mistral AI**: CV extraction uses `mistral-large-latest` with 120s timeout; search uses `mistral-small-latest`
8. **Scaleway signed URLs expire** — regenerate on each access
9. **INSEE API cache**: 24h TTL, clear via `DELETE /api/siret/cache`
10. **Admin panel uses Recharts** for dashboard charts — don't add another chart library
11. **Schema drift between Prisma schema and DB causes 500 errors** — always run `npx prisma migrate deploy` after schema changes

---

## Admin Panel

The SuperAdmin dashboard at `/admin` uses a tab-based layout. All tabs pull real data from the API:

- **Dashboard**: Stats cards, plan distribution bar chart, 30-day activity area chart, recent admin logs (all from `GET /api/admin/stats`)
- **Companies**: Real data with working activate/deactivate buttons, plan change modal, company detail modal
- **Users**: Read-only table (no role-change API exists)
- **Intercontrats, Needs, Tags**: Read-only tables (no admin archive/edit APIs exist)
- **Logs**: Real audit trail from `GET /api/admin/logs`
- **GDPR**: Export/erase with confirmation modal (text validation enforced)
- **Settings tab removed** — no backend for settings exists

New admin hooks: `useAdminStats`, `useToggleCompanyStatus`, `useUpdateCompanyPlan` (in `hooks/useAdmin.ts`)

New admin endpoint: `GET /api/admin/stats` — returns counts, plan distribution, growth rates, activity timeline, recent logs

---

## Git Workflow

### Commit Message Format (validated by pre-commit hook)

```
type(scope): description
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`, `build`, `revert`

### Branch Naming

```
feature/IC-123-add-matching-engine
bugfix/IC-456-fix-login-rate-limit
chore/update-dependencies
hotfix/critical-security-patch
```

---

## When Adding New Files

| New File                  | Must Update                                        |
| ------------------------- | -------------------------------------------------- |
| `src/components/ui/*.tsx` | `documentation/COMPONENTS.md`                      |
| `src/pages/*.tsx`         | `documentation/PAGES.md`                           |
| `src/controllers/*.ts`    | `documentation/API.md` + `documentation/ROUTES.md` |
| `src/routes/*.ts`         | `documentation/ROUTES.md` + `documentation/API.md` |
| `src/services/*.ts`       | `documentation/ARCHITECTURE.md`                    |
| `prisma/schema.prisma`    | `documentation/DATABASE.md`                        |

---

## Business Rules

- Consultant profiles must be anonymized (no names, emails, phones)
- Free email providers blocked during registration (Gmail, Yahoo, etc.)
- SIRET must be validated via INSEE API before registration
