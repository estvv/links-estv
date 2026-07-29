# Architecture (ARCHITECTURE.md)

## 1. Overview

Shareo is a single Next.js application (App Router) backed by a local SQLite database via Prisma. There is no separate backend service — all API endpoints are Next.js Route Handlers.

```
/web   → Next.js 16 (App Router): pages, components, API route handlers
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
       └───────► │ Next.js    │◄─────────┘
                 │ Route      │
                 │ Handlers   │
                 │ (Prisma)   │
                 └─────┬──────┘
                       │
                ┌──────┴──────┐
                │   SQLite    │
                │  (.db file) │
                └─────────────┘
```

### Request Flow

1. **Host access**: Browser → Next.js Route Handler → verifies admin token (bcrypt compare against stored hash) → DB via Prisma
2. **Client portal**: Client clicks shareable link → Next.js → Route Handler `/api/public/:slug` → DB → renders read-only page
3. **PIN verification** (optional): Client enters 4-digit PIN → Route Handler `/api/public/:slug/verify` → bcrypt check → 7-day HMAC-signed cookie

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
/web/
  src/
    app/                    → Next.js App Router pages
      api/                  → Route Handlers (API endpoints)
        portals/            → Portal CRUD (admin token protected)
        public/             → Public portal access (slug + optional PIN)
      components/            → Reusable UI components
      lib/                  → Prisma client, crypto helpers, API client
  prisma/
    schema.prisma           → Database schema (SQLite)
    migrations/             → Generated migration files
    seed.ts                 → Demo data
  package.json
```

## 5. Design Principles

| Principle | Implementation |
|-----------|---------------|
| No file hosting | Only store URLs — zero GDPR liability, zero storage costs |
| Shareable link IS auth | Random unguessable slug (`xK9mP2qR7n`) — no client accounts needed |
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
 Route Handler verifies         Route Handler looks up slug in DB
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

- Route Handlers return structured JSON errors: `{ "error": "code", "message": "description" }`
- Next.js pages handle API errors with user-friendly UI
- Public portal: 404 for invalid slugs, PIN form for protected portals

## 8. Security

- Security headers set in `web/src/middleware.ts` (CSP, X-Frame-Options, HSTS, etc.)
- Rate limiting on portal creation (10/hour per IP, in-memory) and PIN verification (5 attempts / 15 min lockout)
- No sensitive data in URLs (PIN is posted, not in query string)
- Slugs are random unguessable strings — effectively secret tokens
- Admin tokens are bcrypt-hashed at rest; plaintext returned only once on creation
- All inputs validated with Zod schemas in each Route Handler

## 9. Deployment

The app runs as a single Node.js process on a VPS, with a persistent SQLite file on disk.

| Component | What |
|-----------|------|
| Runtime | Node.js 20+ |
| Process manager | systemd or pm2 |
| Reverse proxy | nginx or Caddy (TLS termination) |
| Database | Single SQLite `.db` file on persistent volume |

Because the database is a local file, the app **cannot** be deployed to serverless platforms (Vercel, etc.) — the file would not persist between requests. Deploy on a VPS or any host with a persistent filesystem.