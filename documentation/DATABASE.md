# Database Schema (DATABASE.md)

## 1. Overview

Shareo uses Supabase (Postgres) with Supabase Auth for host (freelancer) management. The schema is intentionally minimal — only text strings, URLs, and status labels are stored. No files, no blobs, no complex relations.

**Key design decision**: The portal slug is a random unguessable string (e.g., `xK9mP2qR7n`). The URL itself serves as authentication for clients — no separate accounts or tokens needed.

Prisma is used as the ORM. The schema is defined in `prisma/schema.prisma` and migrations are managed via `npx prisma migrate`.

## 2. Entity Relationship

```
profiles (Supabase Auth extended)
  │
  └─── portals
         │
         ├─── portal_steps
         │
         └─── portal_links
```

Clients do **not** have a user record. They access portals via the unguessable shareable link URL.

## 3. Prisma Schema

The full schema is defined in `/api/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Profile {
  id        String   @id
  name      String?
  avatarUrl String?  @map("avatar_url")
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  portals   Portal[]

  @@map("profiles")
}

model Portal {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  slug        String   @unique
  projectName String   @map("project_name")
  clientName  String   @map("client_name")
  clientEmail String?  @map("client_email")
  pinHash     String?  @map("pin_hash")
  accentColor String  @default("#6366f1") @map("accent_color")
  status      String   @default("active")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  user  Profile      @relation(fields: [userId], references: [id], onDelete: Cascade)
  steps PortalStep[]
  links PortalLink[]

  @@map("portals")
}

model PortalStep {
  id          String   @id @default(uuid())
  portalId    String   @map("portal_id")
  label       String
  position    Int      @default(0)
  isCompleted Boolean  @default(false) @map("is_completed")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  portal Portal @relation(fields: [portalId], references: [id], onDelete: Cascade)

  @@index([portalId])
  @@map("portal_steps")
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

### 4.1 profiles

Extends Supabase's `auth.users` table. One-to-one with each authenticated **host** (freelancer). Clients never get a user record.

| Field | Type | Notes |
|-------|------|-------|
| `id` | String (UUID) | PK, references `auth.users.id` |
| `name` | String? | Display name |
| `avatarUrl` | String? | Avatar image URL |
| `createdAt` | DateTime | Auto-set |
| `updatedAt` | DateTime | Auto-updated |

### 4.2 portals

| Field | Type | Notes |
|-------|------|-------|
| `id` | String (UUID) | Primary key |
| `userId` | String (UUID) | FK to profiles — the host who owns this portal |
| `slug` | String | **Random unguessable string** (e.g., `xK9mP2qR7n`). This IS the client authentication. |
| `projectName` | String | Displayed title, e.g., "Website Redesign" |
| `clientName` | String | Client name displayed on the portal |
| `clientEmail` | String? | Optional — for future email notifications |
| `pinHash` | String? | bcrypt hash of optional 4-digit PIN. NULL = link-only access (no PIN) |
| `accentColor` | String | Hex color for portal branding, defaults to indigo |
| `status` | String | `active` or `archived` |

**Slug generation**: When a host creates a portal, the backend auto-generates a random 8-character alphanumeric slug. This slug is the shareable URL path (`/p/xK9mP2qR7n`). Hosts cannot customize it to prevent guessable URLs. The slug provides ~218 trillion possible combinations, making it effectively a secret token.

**PIN behavior**:
- `pinHash = NULL`: Link-only access. Anyone with the URL can view the portal.
- `pinHash = <bcrypt>`: Link + PIN required. Client must enter the PIN once, then a 7-day session cookie is set.

### 4.3 portal_steps

| Field | Type | Notes |
|-------|------|-------|
| `id` | String (UUID) | Primary key |
| `portalId` | String (UUID) | FK to portals |
| `label` | String | Step name, e.g., "Design in progress" |
| `position` | Int | Display order (0-based) |
| `isCompleted` | Boolean | Whether this step is done |

### 4.4 portal_links

| Field | Type | Notes |
|-------|------|-------|
| `id` | String (UUID) | Primary key |
| `portalId` | String (UUID) | FK to portals |
| `label` | String | Button text, e.g., "Google Drive Assets" |
| `url` | String | External URL this button links to |
| `icon` | String | Icon type: `drive`, `figma`, `stripe`, `calendar`, `slack`, `link` |
| `position` | Int | Display order (0-based) |

## 5. Row Level Security (RLS)

```sql
ALTER TABLE public.portals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portal_links ENABLE ROW LEVEL SECURITY;

-- Hosts can only CRUD their own portals
CREATE POLICY "Hosts manage own portals"
  ON public.portals FOR ALL
  USING (user_id = auth.uid());

-- Steps and links inherit portal access
CREATE POLICY "Steps inherit portal access"
  ON public.portal_steps FOR ALL
  USING (portal_id IN (SELECT id FROM public.portals WHERE user_id = auth.uid()));

CREATE POLICY "Links inherit portal access"
  ON public.portal_links FOR ALL
  USING (portal_id IN (SELECT id FROM public.portals WHERE user_id = auth.uid()));
```

Public portal access (client via shareable link) is handled via the Express API, not RLS. The API looks up the portal by slug and returns read-only data.

## 6. Migrations

Migrations are managed by Prisma and stored in `/api/prisma/migrations/`.

```bash
npx prisma migrate dev --name init   # Create and apply initial migration
npx prisma migrate dev               # Create migration for schema changes
npx prisma migrate deploy            # Apply migrations in production
npx prisma generate                  # Regenerate Prisma Client (required after schema changes)
npx prisma studio                    # GUI browser for database
```

## 7. Seeding

A seed script lives in `/api/prisma/seed.ts` for demo data:
The goal of this script is to upload datas that are necessary for the app to run, such as initial users, or to populate the database with sample data for development.

```bash
npx prisma db seed                   # Run seed script
```

## 8. Fixtures

A fixtures script in `/api/prisma/fixtures.ts` for demo data:
The goal of this script is to upload datas that are necessary for the app to run, such as initial users, or to populate the database with sample data for testing.

```bash
npx prisma db fixtures                # Run fixtures script
```
