# Architecture (ARCHITECTURE.md)

## 1. Overview

Shareo is a monorepo with two applications sharing a Supabase database:

```
/web   → Next.js 15 (App Router) frontend
/api   → Express backend (TypeScript + Prisma)
/docs  → Project documentation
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
       │         ┌────────────┐  │  Supabase Auth │
       └───────► │ Express API│◄─┤  (JWT token)   │
                 │ (Prisma)   │  └────────────────┘
                 └─────┬──────┘
                       │
                ┌──────┴──────┐
                │  Supabase   │
                │  (Postgres) │
                └─────────────┘
```

### Request Flow

1. **Host auth**: Next.js → Supabase Auth (JWT) → Express API (validates JWT) → DB via Prisma
2. **Client portal**: Client clicks shareable link → Next.js SSR → Express API `/api/public/:slug` → DB → renders read-only page
3. **PIN verification** (optional): Client enters 4-digit PIN → Express API `/api/public/:slug/verify` → bcrypt check → 7-day session cookie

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
      (auth)/               → Login, Register
      (dashboard)/          → Authenticated portal management
      p/[slug]/             → Public client portal page
    components/             → Reusable UI components
    lib/                    → Utilities, Supabase client, helpers

/api/
  src/
    routes/                 → Express route definitions
    controllers/            → Request handlers
    services/               → Business logic layer
    middleware/              → Auth, error handling, validation
    config/                  → Environment, Supabase client
  prisma/
    schema.prisma           → Database schema definition
    migrations/             → Generated migration files
  package.json
  tsconfig.json

/docs/                      → Project documentation
```

## 5. Design Principles

| Principle | Implementation |
|-----------|---------------|
| No file hosting | Only store URLs — zero GDPR liability, zero storage costs |
| Shareable link IS auth | Random unguessable slug (`xK9mP2qR7n`) — no client accounts needed |
| Optional PIN | Extra protection for sensitive projects, 7-day session cookie |
| Read-only for clients | Clients can only view and click links |
| UNIX philosophy | Do one thing perfectly: route links to clients |

## 6. Authentication Architecture

**Host authentication**: Supabase Auth handles email/password registration and login. The Express API validates Supabase JWTs using the project's public key via a custom auth middleware.

**Client authentication**: None. The shareable link URL is the authentication. The random slug is unguessable, providing sufficient security for most use cases. The optional 4-digit PIN adds a second layer for extra-sensitive projects.

```
Host (logged in)                    Client (no account)
      │                                    │
      ▼                                    ▼
 Supabase Auth (JWT)              Shareable link (/p/xK9mP2qR7n)
      │                                    │
      ▼                                    ▼
 Express middleware validates     Express looks up slug in DB
                                        │
                                 ┌───────┴────────┐
                                 │ PIN set?         │
                                 │                  │
                              No │               Yes│
                                 │                  │
                                 ▼                  ▼
                           Render portal      Show PIN form
                                 │                  │
                                 │            ┌─────┴─────┐
                                 │            │ Correct?   │
                                 │         No │        Yes │
                                 │            │           │
                                 │            ▼           ▼
                                 │      Error +      Set 7-day
                                 │      retry         cookie,
                                 │                    render portal
```

## 7. Error Handling

- Express API returns structured JSON errors: `{ "error": "code", "message": "description" }`
- Centralized error handling middleware catches unhandled errors
- Next.js pages handle API errors with user-friendly UI
- Public portal: 404 for invalid slugs, PIN form for protected portals

## 8. CORS & Security

- Express API enforces CORS whitelist (frontend origin only)
- Rate limiting on auth endpoints and PIN verification (express-rate-limit)
- Helmet middleware for security headers
- No sensitive data in URLs (PIN is posted, not in query string)
- Slugs are random unguessable strings — effectively secret tokens
- Supabase Row Level Security (RLS) on all tables

## 9. Deployment

| Service | What | Cost |
|---------|------|------|
| Vercel | Next.js frontend | Free tier |
| Railway | Express API | Free tier ($5 credit/mo) |
| Supabase | Postgres + Auth | Free tier |

Both Vercel and Railway deploy from git push. Link the repo, set environment variables, and every push to `main` auto-deploys.