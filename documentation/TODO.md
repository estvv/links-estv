# Project TODO (TODO.md)

## Phase 1 - Foundation (MVP)

- [x] Set up monorepo structure (`/web`, `/api`, `/docs`)
- [x] Initialize `/api`: Express + TypeScript + Prisma project (`npm init`, deps, tsconfig)
- [x] Set up Supabase project + Prisma schema + run initial migration
- [x] Implement slug generation utility (8-char random alphanumeric, uniqueness check)
- [x] ~~Implement Express API: auth middleware (Supabase JWT verification)~~ → **REMOVED** (now using admin tokens, no auth)
- [x] ~~Implement Express API: auth routes (register, login, refresh via Supabase)~~ → **REMOVED**
- [x] Implement Express API: portal CRUD (create with auto-slug, read, update, delete)
- [x] ~~Implement Express API: portal steps CRUD + reorder~~ → **REMOVED** (simplified to linktree-style)
- [x] Implement Express API: portal links CRUD
- [x] Implement Express API: public portal endpoint (`/public/:slug`) - returns data or `requiresPin: true`
- [x] Implement Express API: PIN verification (`/public/:slug/verify`) - bcrypt check + 7-day cookie
- [x] Implement Express API: slug regeneration endpoint (`/portals/:id/regenerate-slug`)
- [x] Implement Express API: admin token validation for edit access
- [x] Add rate limiting and security measures (100 req/15min global, 10 creations/hour, 5 PIN attempts)
- [x] Initialize `/web`: Next.js 15 project (App Router + Tailwind)
- [x] Build Next.js: landing page (`/`) - simplified with demo placeholder
- [x] ~~Build Next.js: auth pages (`/login`, `/register`)~~ → **REMOVED**
- [x] Build Next.js: dashboard - project list (`/dashboard`) with localStorage-based storage
- [x] Build Next.js: project editor (`/editor/[id]`) with settings modal
- [x] Build Next.js: public client portal (`/p/[slug]`) - renders immediately if no PIN
- [x] Build Next.js: PIN verification (`/p/[slug]/verify`) - shown if portal has PIN
- [x] ~~Build Next.js: account settings (`/account`)~~ → **REMOVED**
- [ ] Docker Compose for local dev (Supabase) - **NICE TO HAVE**
- [ ] Write seed data / demo script (`prisma/seed.ts`)
- [ ] Update all `/docs` documentation

## Phase 2 - Polish

- [x] Responsive design pass (mobile-first for client portal - most clients view on phone)
- [x] ~~Dark mode support~~ → **REMOVED** (user explicitly doesn't want it)
- [x] Loading states and skeleton screens
- [x] Error handling (inline error messages)
- [x] Shareable link UX (copy button, regenerate button)
- [ ] Drag-and-drop reorder for links
- [x] PIN session cookie management (7-day expiry)
- [x] Landing page copy and visuals
- [ ] SEO meta tags and Open Graph images for client portals
- [ ] Deploy backend to Railway
- [ ] Deploy frontend to Vercel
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
- [x] API rate limiting and abuse prevention - **DONE** (100 req/15min, 10 creations/hour, PIN lockout)

## Architecture Changes (from original plan)

### Authentication Model Changed
- **Original**: User accounts with Supabase Auth
- **New**: No accounts. Projects owned via secret admin token stored in localStorage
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
- Rate limits: Global (100/15min), Creation (10/hour), PIN (10/15min + lockout)
- Input validation: All endpoints validated with Zod, slug format checked, body size limited

## Fixes

- [x] Add notion logo - **DONE** (LinkLogo component includes 30+ service logos)
- [x] Make PIN mandatory - **DONE** (required on project creation, optional to change)
- [x] Fix navbar alignment with content - **DONE** (unified padding structure)
- [ ] Center the modal of PIN verification
- [ ] Every project palette color should depend on the color that user choose when creating the project
- [ ] User should not be able to update the hex of the color (the color choice should be fix / hardcoded)

## Next Steps

1. Consider adding recovery email feature (backend logic exists, frontend needs recovery page)
2. Deploy to production (Railway + Vercel)
3. Add seed data for demo/testing
4. Update documentation to reflect new auth model
