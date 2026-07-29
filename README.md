# Shareo

**Linktree for B2B** — A minimalist client portal for freelancers and small agencies.

Shareo gives freelancers a zero-friction way to share project progress and resource links with their clients. The host creates a portal, copies the shareable link, sends it to their client. The client clicks it — instant access, no account, no passwords.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend + API | Next.js 16 (App Router) + TypeScript + Tailwind CSS |
| ORM | Prisma 6 |
| Database | SQLite (local file) |
| Hosting | Self-hosted VPS (Node.js + reverse proxy) |

## Project Structure

```
/web   → Next.js app (App Router): pages, components, API route handlers, Prisma schema
/documentation → Project documentation
```

The app is a single Next.js project — there is no separate backend. All API endpoints live in `web/src/app/api/*` as Route Handlers.

## Quick Start

### Prerequisites

- Node.js 20+
- npm

### 1. Clone and install dependencies

```bash
git clone https://github.com/your-repo/shareo.git
cd shareo
npm install
```

### 2. Set up environment variables

Copy `web/.env.example` to `web/.env` and fill in the values:

```env
# Database (SQLite file - relative to the prisma/ directory)
DATABASE_URL="file:./dev.db"

# Secret for HMAC cookie signing (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
HMAC_SECRET=""

# App URL (used for generating portal links)
NEXT_PUBLIC_APP_URL="http://localhost:5001"
```

### 3. Set up the database

```bash
cd web
npx prisma generate
npx prisma migrate deploy
npm run db:seed    # Optional: creates demo data (portals "fixture" and "demo")
```

### 4. Start development server

```bash
# From root directory
npm run dev
```

The app runs on `http://localhost:5001`.

## Architecture

### Host (Freelancer) Flow

1. Host creates a portal → server generates a random slug + admin token
2. Host receives the admin token once (stored as httpOnly cookie + portal id in localStorage)
3. Host edits portal: adds links, optional PIN, accent color
4. Host shares the link: `shareo.app/p/xK9mP2qR7n`

### Client Flow

1. Client opens shareable link
2. If PIN is set → client enters 4-digit PIN
3. Client sees read-only portal with links
4. No account creation, no login, no friction

## Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| Random slugs | The URL IS the auth. 8-char alphanumeric = ~218 trillion combinations |
| Optional PIN | Extra security layer for sensitive projects, not mandatory |
| No file hosting | Links to external tools only. Zero GDPR liability, zero storage costs |
| Read-only for clients | They cannot edit, delete, or break anything |
| SQLite local file | Zero-dependency, zero-cost, perfect for a single-node deployment on a VPS |
| Admin tokens (not accounts) | Zero friction, like Excalidraw. Users just create and share. |

## API Endpoints

All endpoints are Next.js Route Handlers under `web/src/app/api/`.

### Portals

- `POST /api/portals` — Create portal (auto-generates slug + admin token)
- `GET /api/portals/:id` — Get portal (requires admin token)
- `PATCH /api/portals/:id` — Update portal
- `DELETE /api/portals/:id` — Delete portal
- `POST /api/portals/:id/regenerate-slug` — Regenerate random slug
- `POST /api/portals/:id/update-slug` — Set custom slug
- `POST /api/portals/:id/regenerate-admin` — Regenerate admin token

### Links

- `POST /api/portals/:id/links` — Add link
- `PATCH /api/portals/:id/links/:linkId` — Update link
- `DELETE /api/portals/:id/links/:linkId` — Remove link

### Public (Client Access — No Auth)

- `GET /api/public/:slug` — Get portal data (returns `requiresPin: true` if PIN set)
- `POST /api/public/:slug/verify` — Verify PIN, set 7-day cookie

## Deployment (VPS)

Since the app uses a local SQLite file, it must be deployed on a persistent host (not serverless). Recommended setup on a VPS:

1. **Clone the repo** on the VPS
2. **Install dependencies**: `npm install`
3. **Build**: `cd web && npm run build`
4. **Set env vars** in `web/.env`:
   - `DATABASE_URL` — absolute path to a persistent location outside the repo (e.g. `file:/var/lib/shareo/shareo.db`) so the DB survives `git pull` / redeploys
   - `HMAC_SECRET` — a strong random hex string
   - `NEXT_PUBLIC_APP_URL` — your public URL (e.g. `https://shareo.example.com`)
5. **Run migrations + seed**:
   ```bash
   npx prisma migrate deploy
   npm run db:seed   # optional
   ```
6. **Run the app** with a process manager (systemd / pm2):
   ```bash
   cd web && npm run start   # listens on port 5001 by default
   ```
7. **Reverse proxy** with nginx (or Caddy) to terminate TLS and forward to `localhost:5001`

### Backups

The entire database is a single `.db` file. Back it up periodically (e.g. cron + `sqlite3 /path/to/shareo.db ".backup /backups/shareo-$(date +%F).db"`). Stop the app or use `sqlite3`'s online backup to avoid corruption.

## Documentation

See [`/documentation`](./documentation/) for detailed specifications:

- [CONTEXT.md](./documentation/CONTEXT.md) — Project vision and problem/solution
- [ARCHITECTURE.md](./documentation/ARCHITECTURE.md) — Technical architecture
- [DATABASE.md](./documentation/DATABASE.md) — Database schema
- [ROUTES.md](./documentation/ROUTES.md) — API routes and frontend pages
- [PAGES.md](./documentation/PAGES.md) — Page specifications
- [TODO.md](./documentation/TODO.md) — Implementation roadmap

## License

MIT