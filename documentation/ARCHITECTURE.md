# Architecture (ARCHITECTURE.md)

## 1. Overview

Shareo is a React (Vite) frontend served by nginx and a small Express API backed by a local SQLite file (better-sqlite3). Until December 2026 it was one Next.js + Prisma app; the move kept the pages, the API, the cookies and the database schema.

```
/frontend → React + Vite: pages, components
/backend  → Express API: portal and public routes, SQLite
/documentation → Project documentation
```

## 2. Data Flow

```
Client Browser                     Freelancer (Host) Browser
      │                                    │
      ▼                                    ▼
┌──────────────┐              ┌─────────────────────┐
│ /p/xK9mP2qR7n│              │ /dashboard          │
│ Shareable    │              │ Portal Editor       │
│ Link Access  │              └──────────┬──────────┘
└──────┬───────┘                         │
       │                         ┌───────┴────────┐
       │                         │ Admin token    │
       │                         │ (httpOnly      │
       │                         │  cookie)       │
       │                         └───────┬────────┘
       │         ┌────────────┐          │
       └───────► │ Express    │◄─────────┘
                 │ Route      │
                 │ Handlers   │
                 │ (SQLite)   │
                 └─────┬──────┘
                       │
                ┌──────┴──────┐
                │   SQLite    │
                │  (.db file) │
                └─────────────┘
```

### Request Flow

1. **Host access**: Browser → nginx → Express → verifies admin token (bcrypt compare against stored hash) → SQLite
2. **Client portal**: Client clicks shareable link → React page → `/api/public/:slug` → DB → renders read-only page
3. **PIN verification** (optional): Client enters 4-digit PIN → `/api/public/:slug/verify` → bcrypt check → 7-day HMAC-signed cookie

## 3. Client Access Architecture

The shareable URL **is the authentication** for clients. There are two access modes:

**Mode 1: Link-only (no PIN)**
```
Host creates portal → gets Shareo.app/p/xK9mP2qR7n
Host sends link to client → client clicks → instant access
```

**Mode 2: Link + PIN**
```
Host creates portal with PIN → gets Shareo.app/p/xK9mP2qR7n
Host sends link + tells PIN to client
Client clicks link → PIN verification page → enters PIN → 7-day cookie
```

The slug is a random 8-character alphanumeric string (~218 trillion combinations), making it practically unguessable.

## 4. Key Directories

```
/backend/src/
  routes/portals.ts         → Portal CRUD (admin token protected)
  routes/public.ts          → Public portal access (slug + optional PIN)
  db.ts                     → Database schema (SQLite), created at start
  crypto.ts, slug.ts        → HMAC cookies, slug generation
  scripts/seed.ts           → Demo data
/frontend/src/
  pages/                    → One file per page (react-router, App.tsx)
  components/               → Reusable UI components
  lib/                      → API client, theme, helpers
/frontend/nginx.conf        → Static files, /api proxy, security headers
```

## 5. Design Principles

| Principle | Implementation |
|-----------|---------------|
| No file hosting | Only store URLs  zero GDPR liability, zero storage costs |
| Shareable link IS auth | Random unguessable slug (`xK9mP2qR7n`)  no client accounts needed |
| Optional PIN | Extra protection for sensitive projects, 7-day HMAC-signed cookie |
| Read-only for clients | Clients can only view and click links |
| UNIX philosophy | Do one thing perfectly: route links to clients |
| SQLite local file | Single-file DB, zero ops, perfect for single-node VPS deployment |

## 6. Authentication Architecture

**Host authentication**: There are no user accounts. Each portal has a secret admin token (32-byte random string, bcrypt-hashed in DB, returned plaintext once on creation). The plaintext token is stored in an httpOnly cookie `admin_token_{portalId}` (365-day expiry) and the portal `id` is tracked in the client's `localStorage`. Edit requests are verified by `bcrypt.compare` of the cookie/header token against the stored hash.

**Client authentication**: None. The shareable link URL is the authentication. The random slug is unguessable, providing sufficient security for most use cases. The optional 4-digit PIN adds a second layer for extra-sensitive projects.

```
Host (no account)                   Client (no account)
      │                                    │
      ▼                                    ▼
 Admin token (cookie)           Shareable link (/p/xK9mP2qR7n)
      │                                    │
      ▼                                    ▼
 API verifies                   API looks up slug in DB
 admin token via bcrypt               │
                                 ┌────┴────────┐
                                 │ PIN set?     │
                                 │              │
                              No │           Yes│
                                 │              │
                                 ▼              ▼
                           Render portal    Show PIN form
                                 │              │
                                 │        ┌─────┴─────┐
                                 │        │ Correct?   │
                                 │     No │        Yes │
                                 │        │           │
                                 │        ▼           ▼
                                 │  Error +      Set 7-day
                                 │  retry       HMAC cookie,
                                 │              render portal
```

## 7. Error Handling

- API routes return structured JSON errors: `{ "error": "code", "message": "description" }`
- React pages handle API errors with user-friendly UI
- Public portal: 404 for invalid slugs, PIN form for protected portals

## 8. Security

- Security headers set in `frontend/nginx.conf` (CSP, X-Frame-Options, etc.); HSTS comes from Caddy
- Rate limiting on portal creation (10/hour per IP, in-memory) and PIN verification (5 attempts / 15 min lockout)
- No sensitive data in URLs (PIN is posted, not in query string)
- Slugs are random unguessable strings  effectively secret tokens
- Admin tokens are bcrypt-hashed at rest; plaintext returned only once on creation
- All inputs validated with Zod schemas in each API route

## 9. Deployment

The app runs as a single Node.js process on a VPS, with a persistent SQLite file on disk.

| Component | What |
|-----------|------|
| Runtime | Node.js 20+ |
| Process manager | systemd or pm2 |
| Reverse proxy | nginx or Caddy (TLS termination) |
| Database | Single SQLite `.db` file on persistent volume |

Because the database is a local file, the app **cannot** be deployed to serverless platforms (Vercel, etc.)  the file would not persist between requests. Deploy on a VPS or any host with a persistent filesystem.