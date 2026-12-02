# Application Routes Context (ROUTES.md)

## 1. Overview

This document outlines the routing architecture for the Shareo platform.

- **Stack**: React + Vite + Tailwind CSS (frontend), Express + SQLite (backend), TypeScript
- **API**: Express routes in `backend/src/routes/`, behind nginx (`/api`)

---

## 2. Frontend Routes (Pages)

### 2.1 Public

| Route | File | Description | Auth |
|-------|------|-------------|------|
| `/` | `frontend/src/pages/HomePage.tsx` | Marketing landing page | None |
| `/new` | `frontend/src/pages/NewProjectPage.tsx` | Create a new portal | None |
| `/dashboard` | `frontend/src/pages/DashboardPage.tsx` | List of portals (from localStorage) | Browser-side (portal IDs in localStorage) |
| `/editor/[id]` | `frontend/src/pages/EditorPage.tsx` | Edit portal: links, PIN, accent color | Admin token cookie |
| `/p/[slug]` | `frontend/src/pages/PublicProjectPage.tsx` | Client-facing portal page (slug is random unguessable string) | Link-only (or PIN if set) |
| `/p/[slug]/verify` | `frontend/src/pages/PinVerifyPage.tsx` | 4-digit PIN verification (only if host set a PIN) | None |

**Client access flow:**
1. Host creates portal → gets random slug (e.g., `xK9mP2qR7n`)
2. Host copies `Shareo.app/p/xK9mP2qR7n` and sends to client
3. Client clicks link → if no PIN, portal renders immediately
4. If PIN set → client enters 4-digit PIN → 7-day HMAC cookie → portal renders

---

## 3. API Routes

All routes are defined in `backend/src/routes/` (`portals.ts`, `public.ts`) and mounted in `backend/src/app.ts`.

### 3.1 Portals (Admin Token Required)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/portals` | None (creates token) | Create a new portal (auto-generates random slug + admin token, sets httpOnly cookie) |
| `GET` | `/api/portals/:id` | Admin token | Get portal detail (includes links) |
| `PATCH` | `/api/portals/:id` | Admin token | Update portal settings (project name, PIN, accent color) |
| `DELETE` | `/api/portals/:id` | Admin token | Delete portal |
| `POST` | `/api/portals/:id/regenerate-slug` | Admin token | Regenerate random slug (invalidates old shareable link) |
| `POST` | `/api/portals/:id/update-slug` | Admin token | Set a custom slug |
| `POST` | `/api/portals/:id/regenerate-admin` | Admin token | Regenerate admin token |

### 3.2 Portal Links (Admin Token Required)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/portals/:id/links` | Admin token | Add a link to a portal |
| `PATCH` | `/api/portals/:id/links/:linkId` | Admin token | Update link (label, URL, icon) |
| `DELETE` | `/api/portals/:id/links/:linkId` | Admin token | Remove link |

### 3.3 Public Portal (Client Access  No Auth)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/public/:slug` | None | Get portal page data by random slug. Returns portal data if no PIN set, or `requiresPin: true` if PIN is set. |
| `POST` | `/api/public/:slug/verify` | None | Verify 4-digit PIN. On success, sets a 7-day HMAC-signed cookie. |

**Security note**: The random slug (e.g., `xK9mP2qR7n`) acts as authentication. Invalid slugs return 404, indistinguishable from a valid but non-existent slug  no information leakage.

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

---

## 5. Authentication Flow

### Host (Freelancer)  Admin Token Model

```
┌─────────────┐     ┌─────────────────┐     ┌────────────────────┐
│  Browser    │────►│ POST /api/portals│────►│ Generate token +  │
│  Create     │     │                 │     │ bcrypt hash in DB  │
└─────────────┘     └─────────────────┘     └─────────┬──────────┘
                                                      │
                       ┌──────────────────────────────┘
                       ▼
                ┌──────────────────────┐
                │ Set httpOnly cookie  │
                │ admin_token_{id}     │
                │ + return plaintext   │
                │   token once         │
                └──────────┬───────────┘
                           │
                           ▼
                ┌──────────────────────┐
                │ Subsequent edits:    │
                │ bcrypt.compare       │
                │ (cookie token,      │
                │  stored hash)        │
                └──────────────────────┘
```

- No user accounts. Each portal owns itself via its admin token.
- Admin token is a 32-byte random string, stored bcrypt-hashed in `portals.admin_token`.
- Plaintext returned once on creation, then set as an httpOnly cookie (365-day expiry).
- Client also tracks owned portal IDs in `localStorage` (`shareo_project_ids`).

### Client Access (No Account)

```
┌─────────────┐     ┌──────────────────┐
│  Client     │────►│ Express route    │────► DB lookup by slug
│  clicks     │     │ /api/public/:slug│
│  shareable  │     └─────────┬────────┘
│  link       │               │
└─────────────┘     ┌─────────┴────────┐
                     │                  │
                  No PIN          PIN set
                     │                  │
                     ▼                  ▼
               Return data      Return requiresPin: true
               (render          Client enters PIN
                portal)         7-day HMAC cookie set
```

- Client never creates an account or logs in
- The shareable link URL is the primary authentication
- Invalid slugs return 404 (no information leakage about which slugs exist)