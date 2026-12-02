# Database Schema (DATABASE.md)

## 1. Overview

Shareo uses a local SQLite database file accessed with better-sqlite3. The schema is intentionally minimal  only text strings, URLs, and status labels are stored. No files, no blobs, no complex relations.

**Key design decision**: The portal slug is a random unguessable string (e.g., `xK9mP2qR7n`). The URL itself serves as authentication for clients  no separate accounts or tokens needed.

There is no ORM. The schema is in `backend/src/db.ts`, created at start with `CREATE TABLE IF NOT EXISTS`. It is exactly the schema of the former Prisma migration (`20260706065152_init`), so a database made by the Next.js version opens as is. Dates are stored as Prisma did: milliseconds since 1970.

## 2. Entity Relationship

```
portals
  │
  └─── portal_links
```

There are no user/account tables. Clients do not have a record  they access portals via the unguessable shareable link URL. Hosts are authenticated via a per-portal admin token (stored as a bcrypt hash in `portals.admin_token`).

## 3. Schema (as the former Prisma model)

Kept for reference: the former `schema.prisma`, which `backend/src/db.ts` reproduces in SQL:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Portal {
  id            String   @id @default(uuid())
  slug          String   @unique
  adminToken    String   @map("admin_token")
  projectName   String   @map("project_name")
  pinHash       String?  @map("pin_hash")
  accentColor   String   @default("#374151") @map("accent_color")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  links PortalLink[]

  @@map("portals")
}

model PortalLink {
  id        String   @id @default(uuid())
  portalId  String   @map("portal_id")
  label     String
  url       String
  icon      String   @default("link")
  position  Int      @default(0)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  portal Portal @relation(fields: [portalId], references: [id], onDelete: Cascade)

  @@index([portalId])
  @@map("portal_links")
}
```

## 4. Table Details

### 4.1 portals

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT (UUID) | PK, a random UUID (`crypto.randomUUID()`) |
| `slug` | TEXT | **Random unguessable string** (e.g., `xK9mP2qR7n`). This IS the client authentication. Unique index. |
| `admin_token` | TEXT | bcrypt hash of the host admin token (32-byte random string). Plaintext returned once on creation. |
| `project_name` | TEXT | Displayed title, e.g., "Website Redesign" |
| `pin_hash` | TEXT? | bcrypt hash of optional 4-digit PIN. NULL = link-only access (no PIN) |
| `accent_color` | TEXT | Hex color for portal branding, defaults to `#374151` |
| `created_at` | DATETIME | Set on insert |
| `updated_at` | DATETIME | Set on every update |

**Slug generation**: When a host creates a portal, the backend auto-generates a random 8-character alphanumeric slug (`backend/src/slug.ts`). This slug is the shareable URL path (`/p/xK9mP2qR7n`). Hosts can regenerate it or set a custom one via dedicated endpoints. The slug provides ~218 trillion possible combinations, making it effectively a secret token.

**PIN behavior**:
- `pin_hash = NULL`: Link-only access. Anyone with the URL can view the portal.
- `pin_hash = <bcrypt>`: Link + PIN required. Client must enter the PIN once, then a 7-day HMAC-signed cookie is set.

### 4.2 portal_links

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT (UUID) | PK |
| `portal_id` | TEXT | FK to portals (cascade delete) |
| `label` | TEXT | Button text, e.g., "Google Drive Assets" |
| `url` | TEXT | External URL this button links to |
| `icon` | TEXT | Icon key, defaults to `link`. `frontend/src/components/LinkLogo.tsx` maps brand domains to icons. |
| `position` | INTEGER | Display order (0-based) |
| `created_at` | DATETIME | Auto-set |
| `updated_at` | DATETIME | Auto-updated |

## 5. Row Level Security

SQLite does not support RLS (Row Level Security). Access control is enforced entirely in the API routes:

- **Host access** (edit): verified via `bcrypt.compare` of the `admin_token_{id}` httpOnly cookie (or `x-admin-token` header) against the stored `portals.admin_token` hash.
- **Public access** (read): looked up by slug only. If `pin_hash` is set, a valid HMAC-signed `portal_access_{slug}` cookie is required.

## 6. Changing the schema

Add tables or columns in `backend/src/db.ts` (`CREATE TABLE IF NOT EXISTS`, or an `ALTER TABLE … ADD COLUMN` guarded by `PRAGMA table_info`). Never drop or rename: the automatic rollback of a deploy runs the previous code on the same database.

## 7. Seeding

`backend/src/scripts/seed.ts` creates two demo portals (`fixture` with PIN `1234`, `demo` with PIN `5678`) and their links. It replaces every portal: dev only.

```bash
npm run db:seed
```

## 8. Database File Location

- **Development**: `data/links.db` at the repo root (`DB_PATH` to change it).
- **Production**: `data/links.db` in the project folder on the VPS, mounted into the backend container; each deploy saves it into `backups/`.
