# Shareo

**Linktree for B2B** — A minimalist client portal for freelancers and small agencies.

Shareo gives freelancers a zero-friction way to share project progress and resource links with their clients. The host creates a portal, copies the shareable link, sends it to their client. The client clicks it — instant access, no account, no passwords.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router) + TypeScript + Tailwind CSS |
| Backend | Express + TypeScript + Prisma |
| Database | Supabase (Postgres) + Supabase Auth |
| Hosting | Vercel (frontend) + Railway (backend) |

## Project Structure

```
/web   → Next.js frontend (App Router)
/api   → Express backend (TypeScript + Prisma)
/docs  → Documentation
```

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (or local Supabase via Docker)

### 1. Clone and install dependencies

```bash
git clone https://github.com/your-repo/shareo.git
cd shareo
npm install
```

### 2. Set up environment variables

**Backend (`/api/.env`):**

```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:54322/postgres"

# Supabase
SUPABASE_URL="http://localhost:54321"
SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# App
PORT=3001
NODE_ENV=development
JWT_SECRET="your-super-secret-jwt-key"
FRONTEND_URL="http://localhost:3000"
```

**Frontend (`/web/.env.local`):**

```env
# API
NEXT_PUBLIC_API_URL="http://localhost:3001"

# Supabase (for client-side auth)
NEXT_PUBLIC_SUPABASE_URL="http://localhost:54321"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
```

### 3. Set up the database

```bash
cd api
npx prisma generate
npx prisma migrate dev
npx prisma db seed  # Optional: creates demo data
```

### 4. Start development servers

```bash
# From root directory
npm run dev
```

Or run separately:

```bash
# Backend (port 3001)
cd api && npm run dev

# Frontend (port 3000)
cd web && npm run dev
```

## Architecture

### Host (Freelancer) Flow

1. Host registers/logs in via Supabase Auth
2. Host creates a portal → gets a random slug (`xK9mP2qR7n`)
3. Host edits portal: adds steps, links, optional PIN
4. Host shares the link: `shareo.app/p/xK9mP2qR7n`

### Client Flow

1. Client opens shareable link
2. If PIN is set → client enters 4-digit PIN
3. Client sees read-only portal with progress steps and links
4. No account creation, no login, no friction

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Random slugs | The URL IS the auth. 8-char alphanumeric = ~218 trillion combinations |
| Optional PIN | Extra security layer for sensitive projects, not mandatory |
| No file hosting | Links to external tools only. Zero GDPR liability, zero storage costs |
| Read-only for clients | They cannot edit, delete, or break anything |
| Express + Prisma | Simple, lightweight, easy to deploy |

## API Endpoints

### Auth (`/api/auth`)

- `POST /register` — Register host
- `POST /login` — Login host
- `POST /refresh` — Refresh token

### Portals (`/api/portals`) — Auth required

- `GET /` — List host's portals
- `POST /` — Create portal (auto-generates slug)
- `GET /:id` — Get portal details
- `PATCH /:id` — Update portal
- `DELETE /:id` — Archive portal
- `POST /id/regenerate-slug` — Generate new slug

### Steps (`/api/portals/:id/steps`) — Auth required

- `POST /` — Add step
- `PATCH /:stepId` — Update step
- `DELETE /:stepId` — Remove step
- `PATCH /reorder` — Reorder steps

### Links (`/api/portals/:id/links`) — Auth required

- `POST /` — Add link
- `PATCH /:linkId` — Update link
- `DELETE /:linkId` — Remove link
- `PATCH /reorder` — Reorder links

### Public (`/api/public/:slug`) — No auth

- `GET /` — Get portal data (returns `requiresPin: true` if PIN set)
- `POST /verify` — Verify PIN, set 7-day cookie

## Deployment

### Backend (Railway)

1. Connect GitHub repo to Railway
2. Set environment variables
3. Deploy
4. Run migrations: `npx prisma migrate deploy`

### Frontend (Vercel)

1. Connect GitHub repo to Vercel
2. Set environment variables
3. Set root directory to `web`
4. Deploy

## Documentation

See [`/docs`](./documentation/) for detailed specifications:

- [CONTEXT.md](./documentation/CONTEXT.md) — Project vision and problem/solution
- [ARCHITECTURE.md](./documentation/ARCHITECTURE.md) — Technical architecture
- [DATABASE.md](./documentation/DATABASE.md) — Database schema
- [ROUTES.md](./documentation/ROUTES.md) — API routes and frontend pages
- [PAGES.md](./documentation/PAGES.md) — Page specifications
- [TODO.md](./documentation/TODO.md) — Implementation roadmap

## License

MIT