# Project TODO (TODO.md)

## Phase 1 - Foundation (MVP)

- [x] Set up monorepo structure (`/web`, `/documentation`)
- [x] Initialize Next.js 16 (App Router + TypeScript + Tailwind)
- [x] Set up Prisma schema + run initial migration
- [x] Implement slug generation utility (8-char random alphanumeric, uniqueness check)
- [x] Implement admin token validation for edit access (no user accounts  admin token model)
- [x] Implement Route Handler: portal CRUD (create with auto-slug + admin token, read, update, delete)
- [x] Implement Route Handler: portal links CRUD
- [x] Implement Route Handler: public portal endpoint (`/api/public/:slug`) - returns data or `requiresPin: true`
- [x] Implement Route Handler: PIN verification (`/api/public/:slug/verify`) - bcrypt check + 7-day HMAC cookie
- [x] Implement Route Handler: slug regeneration endpoint (`/api/portals/:id/regenerate-slug`)
- [x] Implement Route Handler: custom slug update (`/api/portals/:id/update-slug`)
- [x] Implement Route Handler: admin token regeneration (`/api/portals/:id/regenerate-admin`)
- [x] Add rate limiting (in-memory: 10 creations/hour per IP, 5 PIN attempts / 15 min lockout)
- [x] Build landing page (`/`)
- [x] Build dashboard - project list (`/dashboard`) with localStorage-based tracking
- [x] Build project editor (`/editor/[id]`) with settings modal
- [x] Build public client portal (`/p/[slug]`) - renders immediately if no PIN
- [x] Build PIN verification (`/p/[slug]/verify`) - shown if portal has PIN
- [x] Write seed data / demo script (`prisma/seed.ts`)
- [x] Migrate from Supabase Postgres to local SQLite (Prisma provider switched, dependencies cleaned)

## Phase 2 - Polish

- [x] Responsive design pass (mobile-first for client portal - most clients view on phone)
- [x] ~~Dark mode support~~ → **REMOVED** (user explicitly doesn't want it)
- [x] Loading states and skeleton screens
- [x] Error handling (inline error messages)
- [x] Shareable link UX (copy button, regenerate button)
- [ ] Drag-and-drop reorder for links
- [x] PIN session cookie management (7-day HMAC-signed cookie)
- [x] Landing page copy and visuals
- [ ] SEO meta tags and Open Graph images for client portals
- [ ] Deploy to production VPS
- [ ] Custom domain setup

## Phase 3 - Growth (Future)

- [ ] ~~Stripe billing integration~~ → **NOT NEEDED** (product is free)
- [ ] ~~Freemium tier~~ → **NOT NEEDED**
- [ ] Email notifications (for recovery emails)
- [ ] Custom domains per portal
- [ ] Portal analytics (views, link clicks)
- [ ] Custom branding (logo upload, accent color picker) - **PARTIALLY DONE** (accent color exists)
- [ ] Portal templates
- [x] ~~Multi-language support~~ → **NOT NEEDED FOR MVP**
- [x] API rate limiting and abuse prevention - **DONE** (10 creations/hour, PIN lockout)

## Architecture Changes (from original plan)

### Database: Supabase Postgres → Local SQLite
- **Original**: Hosted Postgres on Supabase
- **New**: Local SQLite file (via Prisma, then better-sqlite3 since the move off Next.js)
- **Why**: Simpler ops, zero cost, perfect for single-node VPS deployment. Supabase was used only as a Postgres host (no Auth/Storage/Realtime/RLS were ever wired up).

### Authentication Model Changed
- **Original**: User accounts with Supabase Auth
- **New**: No accounts. Projects owned via secret admin token stored in localStorage + httpOnly cookie
- **Why**: Zero friction, like Excalidraw. Users just create and share.

### Project Structure Simplified
- **Original**: Portals had steps + links (wizard-style)
- **New**: Projects are simple link lists (Linktree-style)
- **Why**: Simpler UX, easier to build and understand

### Recovery Mechanism
- **Added**: Optional recovery email when creating project
- **Purpose**: Send admin link if user loses access

### Security
- Admin token: 32-byte random string, stored hashed (bcrypt) in DB, returned plain once on creation
- PIN: Required on every project, hashed with bcrypt, rate limited (5 attempts + 15min lockout)
- Rate limits: Creation (10/hour), PIN (10/15min + lockout)
- Input validation: All endpoints validated with Zod, slug format checked, body size limited

## Fixes

- [x] Add notion logo - **DONE** (LinkLogo component includes 30+ service logos)
- [x] Make PIN mandatory - **DONE** (required on project creation, optional to change)
- [x] Fix navbar alignment with content - **DONE** (unified padding structure)
- [ ] Center the modal of PIN verification
- [ ] Every project palette color should depend on the color that user choose when creating the project
- [ ] User should not be able to update the hex of the color (the color choice should be fix / hardcoded)

- [x] Move off Next.js: React + Vite frontend (nginx) and Express API, same pages, API and database (Dec 2026)

## Next Steps

1. Consider adding recovery email feature (backend logic exists, frontend needs recovery page)
2. Deploy to production VPS (systemd + nginx reverse proxy)
3. Add seed data for demo/testing - **DONE**
4. Update documentation to reflect new architecture - **DONE**