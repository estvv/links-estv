# Application Routes Context (ROUTES.md)

## 1. Overview

This document outlines the routing architecture for the Shareo platform.

- **Frontend Stack**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Backend Stack**: Express + TypeScript + Prisma + Supabase (Postgres + Auth)

---

## 2. Frontend Routes (Pages)

### 2.1 Public & Authentication

| Route | File | Description | Auth |
|-------|------|-------------|------|
| `/` | `(public)/page.tsx` | Marketing landing page | None |
| `/register` | `(auth)/register/page.tsx` | Host email + password registration | None |
| `/login` | `(auth)/login/page.tsx` | Host email + password login | None |

### 2.2 Dashboard (Host Authenticated)

| Route | File | Description | Auth |
|-------|------|-------------|------|
| `/dashboard` | `(dashboard)/dashboard/page.tsx` | List of portals, create new, copy shareable links | JWT |
| `/dashboard/portals/[id]` | `(dashboard)/dashboard/portals/[id]/page.tsx` | Edit portal, steps, links, manage PIN | JWT |
| `/account` | `(dashboard)/account/page.tsx` | Host profile and password settings | JWT |

### 2.3 Public Client Portal (No Account Required)

| Route | File | Description | Auth |
|-------|------|-------------|------|
| `/p/[slug]` | `p/[slug]/page.tsx` | Client-facing portal page (slug is random unguessable string) | Link-only (or PIN if set) |
| `/p/[slug]/verify` | `p/[slug]/verify/page.tsx` | 4-digit PIN verification (only if host set a PIN) | None |

**Client access flow:**
1. Host creates portal → gets random slug (e.g., `xK9mP2qR7n`)
2. Host copies `Shareo.app/p/xK9mP2qR7n` and sends to client
3. Client clicks link → if no PIN, portal renders immediately
4. If PIN set → client enters 4-digit PIN → 7-day cookie set → portal renders

---

## 3. Backend API Routes

Base URL: `/api`

All routes are defined in `/api/src/routes/` and mounted in `/api/src/app.ts`.

### 3.1 Authentication (Host Only)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/auth/register` | None | Register host via Supabase Auth, return JWT |
| `POST` | `/auth/login` | None | Login host via Supabase Auth, return JWT |
| `POST` | `/auth/refresh` | None | Refresh expired JWT |

### 3.2 Portals (Host Authenticated)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/portals` | JWT | List host's portals |
| `POST` | `/portals` | JWT | Create a new portal (auto-generates random slug) |
| `GET` | `/portals/:id` | JWT | Get portal detail (includes steps + links) |
| `PATCH` | `/portals/:id` | JWT | Update portal settings (project name, client name, PIN toggle, accent color) |
| `DELETE` | `/portals/:id` | JWT | Archive portal (soft delete) |
| `POST` | `/portals/:id/regenerate-slug` | JWT | Regenerate random slug (invalidates old shareable link) |

### 3.3 Portal Steps (Host Authenticated)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/portals/:id/steps` | JWT | Add a step to a portal |
| `PATCH` | `/portals/:id/steps/:stepId` | JWT | Update step (label, completed) |
| `DELETE` | `/portals/:id/steps/:stepId` | JWT | Remove a step |
| `PATCH` | `/portals/:id/steps/reorder` | JWT | Reorder steps (accepts position array) |

### 3.4 Portal Links (Host Authenticated)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/portals/:id/links` | JWT | Add a link to a portal |
| `PATCH` | `/portals/:id/links/:linkId` | JWT | Update link (label, URL, icon) |
| `DELETE` | `/portals/:id/links/:linkId` | JWT | Remove a link |
| `PATCH` | `/portals/:id/links/reorder` | JWT | Reorder links (accepts position array) |

### 3.5 Public Portal (Client Access — No Account)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/public/:slug` | None | Get portal page data by random slug. Returns portal data if no PIN set, or `requiresPin: true` if PIN is set. |
| `POST` | `/public/:slug/verify` | None | Verify 4-digit PIN. On success, sets a 7-day session cookie. |

**Security note**: The random slug (e.g., `xK9mP2qR7n`) acts as authentication. Invalid slugs return 404, indistinguishable from a valid but non-existent slug — no information leakage.

### 3.6 Host Profile (Authenticated)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/me` | JWT | Get host profile |
| `PATCH` | `/me` | JWT | Update profile (name, avatar) |

---

## 4. API Response Format

All API responses follow a consistent structure:

**Success:**
```json
{
  "data": { ... }
}
```

**Error:**
```json
{
  "error": "not_found",
  "message": "Portal not found"
}
```

**List with pagination (future):**
```json
{
  "data": [...],
  "meta": { "total": 42, "page": 1, "per_page": 20 }
}
```

---

## 5. Authentication Flow

### Host (Freelancer) Authentication

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Next.js    │────►│ Supabase    │────►│  JWT token  │
│  Login Form │     │ Auth API    │     │  returned   │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                 │
                                                 ▼
                                          ┌─────────────┐
                                          │  Express API│
                                          │  Validates  │
                                          │  JWT        │
                                          └─────────────┘
```

- Host sends JWT in `Authorization: Bearer <token>` header
- Express auth middleware validates JWT using Supabase's public key

### Client Access (No Account)

```
┌─────────────┐     ┌─────────────┐
│  Client     │────►│ Express API │────► DB lookup by slug
│  clicks     │     │ /public/:slug │
│  shareable  │     └──────┬──────┘
│  link       │            │
└─────────────┘     ┌──────┴──────┐
                    │             │
                 No PIN       PIN set
                    │             │
                    ▼             ▼
              Return data   Return requiresPin: true
              (render       Client enters PIN
               portal)      7-day cookie set
```

- Client never creates an account or logs in
- The shareable link URL is the primary authentication
- Invalid slugs return 404 (no information leakage about which slugs exist)