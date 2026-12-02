# Shareo

**Linktree for B2B**  A minimalist client portal for freelancers and small agencies.

Shareo gives freelancers a zero-friction way to share project progress and resource links with their clients. The host creates a portal, copies the shareable link, sends it to their client. The client clicks it  instant access, no account, no passwords.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS, static files served by nginx |
| API | Express 5 + TypeScript |
| Database | SQLite (better-sqlite3), one file in `data/links.db` |
| Validation | Zod |
| Hosting | Docker on the VPS, behind Caddy: https://links.estv.fr |

## Project Structure

```
/backend        → Express API: routes/portals.ts (admin), routes/public.ts (clients), db.ts (schema)
/frontend       → React app: pages/, components/, lib/api.ts
/deploy         → CI/CD (shared estv scripts) and project.sh
/documentation  → Project documentation
```

Until December 2026 this was a Next.js + Prisma app (`web/`); it was moved to this lighter stack with the same pages, API, cookies and database schema, so a database made by the old version opens as is.

## Quick Start

Node.js 22+.

```bash
npm install
cp .env.example .env           # HMAC_SECRET (any value in dev)
npm run dev:backend            # API on :5002, database in data/links.db
npm run dev:frontend           # http://localhost:5001
npm run db:seed                # optional: portals "fixture" (PIN 1234) and "demo" (PIN 5678)
```

Or with Docker: `cp docker-compose.override.example.yml docker-compose.override.yml && docker compose up` → http://127.0.0.1:8098.

Checks: `npm run typecheck` and `npm test`.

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

All endpoints are Express routes in `backend/src/routes/`.

### Portals

- `POST /api/portals`  Create portal (auto-generates slug + admin token)
- `GET /api/portals/:id`  Get portal (requires admin token)
- `PATCH /api/portals/:id`  Update portal
- `DELETE /api/portals/:id`  Delete portal
- `POST /api/portals/:id/regenerate-slug`  Regenerate random slug
- `POST /api/portals/:id/update-slug`  Set custom slug
- `POST /api/portals/:id/regenerate-admin`  Regenerate admin token

### Links

- `POST /api/portals/:id/links`  Add link
- `PATCH /api/portals/:id/links/:linkId`  Update link
- `DELETE /api/portals/:id/links/:linkId`  Remove link

### Public (Client Access  No Auth)

- `GET /api/public/:slug`  Get portal data (returns `requiresPin: true` if PIN set)
- `POST /api/public/:slug/verify`  Verify PIN, set 7-day cookie

## Deployment (VPS)

Every push to `main` is checked, then deployed on the VPS (backup of `data/`, switch, `/health` check, automatic rollback): see [docs/DEPLOY.md](docs/DEPLOY.md). First time on the VPS:

```bash
cd ~/projects && git clone git@github.com:estvv/links-estv.git && cd links-estv
echo "HMAC_SECRET=$(openssl rand -hex 32)" > .env
docker compose up -d --build
```

The database is `data/links.db`, saved by each deploy into `backups/` (`deploy/restore.sh` to put one back).

## Documentation

See [`/documentation`](./documentation/) for detailed specifications:

- [CONTEXT.md](./documentation/CONTEXT.md)  Project vision and problem/solution
- [ARCHITECTURE.md](./documentation/ARCHITECTURE.md)  Technical architecture
- [DATABASE.md](./documentation/DATABASE.md)  Database schema
- [ROUTES.md](./documentation/ROUTES.md)  API routes and frontend pages
- [PAGES.md](./documentation/PAGES.md)  Page specifications
- [TODO.md](./documentation/TODO.md)  Implementation roadmap

## License

MIT