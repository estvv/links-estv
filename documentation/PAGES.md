# Application Pages Specification (PAGES.md)

This document provides a detailed breakdown of every screen in the Shareo platform.

---

## 1. Public & Authentication

### 1.1 Landing Page

- **Route**: `/`
- **File**: `web/src/app/(public)/page.tsx`
- **Layout**: Public (no sidebar)
- **Description**: Marketing landing page. Hero section with tagline, feature highlights (zero-friction access, no accounts, read-only), how-it-works steps, and CTA buttons for register/login.
- **Components**: `Hero`, `FeatureCard`, `HowItWorks`, `PricingCTA`, `Button`

### 1.2 Register Page

- **Route**: `/register`
- **File**: `web/src/app/(auth)/register/page.tsx`
- **Layout**: Auth layout (centered card)
- **Description**: Email + password registration form using Supabase Auth. Redirects to dashboard on success.
- **Components**: `RegisterForm`, `Button`

### 1.3 Login Page

- **Route**: `/login`
- **File**: `web/src/app/(auth)/login/page.tsx`
- **Layout**: Auth layout (centered card)
- **Description**: Email + password login form. Supabase Auth handles authentication. Redirects to dashboard on success.
- **Components**: `LoginForm`, `Button`

---

## 2. Dashboard (Authenticated — Host Only)

### 2.1 Dashboard Home

- **Route**: `/dashboard`
- **File**: `web/src/app/(dashboard)/dashboard/page.tsx`
- **Layout**: Dashboard layout (sidebar + header)
- **Description**: Lists all the host's portals as cards. Each card shows project name, client name, shareable link (with copy button), and status (active/archived). Includes a "Create Portal" button.
- **Components**: `PortalCard`, `CreatePortalButton`, `CopyLinkButton`, `EmptyState`

### 2.2 Portal Editor

- **Route**: `/dashboard/portals/[id]`
- **File**: `web/src/app/(dashboard)/dashboard/portals/[id]/page.tsx`
- **Layout**: Dashboard layout
- **Description**: Full portal editor. Four sections: (1) Portal settings (project name, client name, shareable link display + copy button, optional PIN toggle, accent color), (2) Progress steps (add, reorder, mark complete), (3) Link buttons (add, reorder, edit URL/label/icon), (4) Preview link to view the client-facing page.
- **Components**: `PortalSettingsForm`, `ShareableLink`, `StepList`, `StepItem`, `LinkList`, `LinkItem`, `ReorderButton`, `ColorPicker`, `PinToggle`

---

## 3. Public Client Portal (No Account Required)

### 3.1 Portal View (Link-Only Access)

- **Route**: `/p/[slug]`
- **File**: `web/src/app/p/[slug]/page.tsx`
- **Layout**: Public (no sidebar, branded)
- **Description**: The client-facing portal page. Accessed via the random shareable link (e.g., `/p/xK9mP2qR7n`). No account required. Shows freelancer name/logo, project name, progress bar with steps, and large link buttons. If no PIN is set, the portal renders immediately. If a PIN is set and no valid session cookie exists, redirects to PIN verification.
- **Components**: `ProgressBar`, `StepIndicator`, `LinkButton`, `PortalHeader`

### 3.2 PIN Verification (Optional — Only If PIN Set)

- **Route**: `/p/[slug]/verify`
- **File**: `web/src/app/p/[slug]/verify/page.tsx`
- **Layout**: Public (minimal centered card)
- **Description**: 4-digit PIN entry form. Only shown when a host has set a PIN on their portal. On success, sets a 7-day session cookie and redirects to the portal view. On failure, shows error with remaining attempts. This page is **skipped entirely** for portals without a PIN.
- **Components**: `PinInput`, `Button`, `ErrorMessage`

---

## 4. Account (Host Only)

### 4.1 Account Settings

- **Route**: `/account`
- **File**: `web/src/app/(dashboard)/account/page.tsx`
- **Layout**: Dashboard layout
- **Description**: Host profile settings: name, avatar, email change, password change. No billing section (product is free).
- **Components**: `ProfileForm`, `PasswordForm`, `AvatarUpload`

---

## 5. Error Pages

### 5.1 Not Found

- **Route**: All unmatched routes
- **File**: `web/src/app/not-found.tsx`
- **Description**: 404 page. Shown for invalid portal slugs (random slugs that don't exist in DB are indistinguishable from real ones — no information leakage).

### 5.2 Server Error

- **Route**: Server error fallback
- **File**: `web/src/app/error.tsx`
- **Description**: Generic error page with retry button.
