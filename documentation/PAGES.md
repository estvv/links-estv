# Application Pages Specification (PAGES.md)

This document provides a detailed breakdown of every screen in the Shareo platform.

---

## 1. Public

### 1.1 Landing Page

- **Route**: `/`
- **File**: `frontend/src/pages/HomePage.tsx`
- **Layout**: Public (no sidebar)
- **Description**: Marketing landing page. Hero section with tagline, feature highlights (zero-friction access, no accounts, read-only), how-it-works steps, and CTA buttons to create a portal.
- **Components**: `Hero`, `FeatureCard`, `HowItWorks`, `Button`

### 1.2 New Portal Page

- **Route**: `/new`
- **File**: `frontend/src/pages/NewProjectPage.tsx`
- **Layout**: Public (centered card)
- **Description**: Form to create a new portal. Asks for project name and optional PIN. On submit, calls `POST /api/portals`, receives the admin token, and redirects to the editor.
- **Components**: `CreatePortalForm`, `Button`

---

## 2. Dashboard (Host)

### 2.1 Dashboard Home

- **Route**: `/dashboard`
- **File**: `frontend/src/pages/DashboardPage.tsx`
- **Layout**: Dashboard layout (header)
- **Description**: Lists all the host's portals as cards. Portal IDs are tracked in `localStorage` (`shareo_project_ids`). Each card shows project name, shareable link (with copy button), and quick actions. Includes a "Create Portal" button.
- **Components**: `PortalCard`, `CreatePortalButton`, `CopyLinkButton`, `EmptyState`

### 2.2 Portal Editor

- **Route**: `/editor/[id]`
- **File**: `frontend/src/pages/EditorPage.tsx`
- **Layout**: Dashboard layout
- **Description**: Full portal editor. Sections: (1) Portal settings (project name, shareable link display + copy/regenerate button, optional PIN, accent color), (2) Link buttons (add, edit URL/label, remove), (3) Preview link to view the client-facing page. Admin token is read from the `admin_token_{id}` cookie (set on creation).
- **Components**: `PortalSettingsForm`, `ShareableLink`, `LinkList`, `LinkItem`, `ColorPicker`, `PinToggle`

---

## 3. Public Client Portal (No Account Required)

### 3.1 Portal View (Link-Only Access)

- **Route**: `/p/[slug]`
- **File**: `frontend/src/pages/PublicProjectPage.tsx`
- **Layout**: Public (no sidebar, branded with accent color)
- **Description**: The client-facing portal page. Accessed via the random shareable link (e.g., `/p/xK9mP2qR7n`). No account required. Shows project name, and large link buttons. If no PIN is set, the portal renders immediately. If a PIN is set and no valid session cookie exists, redirects to PIN verification.
- **Components**: `LinkButton`, `PortalHeader`

### 3.2 PIN Verification (Optional  Only If PIN Set)

- **Route**: `/p/[slug]/verify`
- **File**: `frontend/src/pages/PinVerifyPage.tsx`
- **Layout**: Public (minimal centered card)
- **Description**: 4-digit PIN entry form. Only shown when a host has set a PIN on their portal. On success, sets a 7-day HMAC-signed cookie and redirects to the portal view. On failure, shows error with remaining attempts. This page is **skipped entirely** for portals without a PIN.
- **Components**: `PinInput`, `Button`, `ErrorMessage`

---

## 4. Error Pages

### 4.1 Not Found

- **Route**: All unmatched routes
- **File**: `frontend/src/pages/NotFoundPage.tsx`
- **Description**: 404 page. Shown for invalid portal slugs (random slugs that don't exist in DB are indistinguishable from real ones  no information leakage).

### 4.2 Server Error

- **Route**: Server error fallback
- **File**: `web/src/app/error.tsx`
- **Description**: Generic error page with retry button.