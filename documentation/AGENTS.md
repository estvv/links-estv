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
| `.env` edit  | Only `.env.example`  never real secrets    |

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

### Database

```bash
npm run db:seed               # Demo portals "fixture" (PIN 1234) and "demo" (PIN 5678); replaces every portal
```

The schema lives in `backend/src/db.ts` and is created at start: no migration step.

### Testing

Backend tests need a running test database:

```bash
cd backend && npm run test:setup   # Start test DB + migrate
cd backend && npm run test          # Run all backend tests
cd frontend && npm run test         # Run frontend tests
```

---

## Architecture

Monorepo with npm workspaces. `frontend/` (React+Vite+TS+Tailwind) and `backend/` (Express+TS+better-sqlite3).

### Data Flow

```
frontend/src/lib/api.ts → pages/ → components/
backend/src/routes/     → SQL through better-sqlite3 (db.ts)
```

### Key Directories

- `backend/src/app.test.ts`  backend tests (supertest, in-memory database)
- `frontend/src/pages/`  one file per page
- `documentation/`  CONTEXT, DATABASE, ROUTES, PAGES, ARCHITECTURE docs

---

## Gotchas

1. **The API answers exactly as the Next.js version did** (`{ data }` / `{ error: { code, message } }`, same cookies): the frontend relies on it.
2. **The schema must stay the former Prisma one**: only add tables/columns, never drop or rename.
3. **bcryptjs, not bcrypt**: same hashes, no native module to build.
4. **Node 22+** locally (better-sqlite3).

---

## Admin Panel

The SuperAdmin dashboard at `/admin` uses a tab-based layout. All tabs pull real data from the API:

- **Dashboard**: Stats cards, plan distribution bar chart, 30-day activity area chart, recent admin logs (all from `GET /api/admin/stats`)
- **Companies**: Real data with working activate/deactivate buttons, plan change modal, company detail modal
- **Users**: Read-only table (no role-change API exists)
- **Intercontrats, Needs, Tags**: Read-only tables (no admin archive/edit APIs exist)
- **Logs**: Real audit trail from `GET /api/admin/logs`
- **GDPR**: Export/erase with confirmation modal (text validation enforced)
- **Settings tab removed**  no backend for settings exists

New admin hooks: `useAdminStats`, `useToggleCompanyStatus`, `useUpdateCompanyPlan` (in `hooks/useAdmin.ts`)

New admin endpoint: `GET /api/admin/stats`  returns counts, plan distribution, growth rates, activity timeline, recent logs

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
| `backend/src/db.ts`       | `documentation/DATABASE.md`                        |

---

## Business Rules

- Consultant profiles must be anonymized (no names, emails, phones)
- Free email providers blocked during registration (Gmail, Yahoo, etc.)
