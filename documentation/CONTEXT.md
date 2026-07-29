# Project Context (CONTEXT.md)

## 1. Project Vision

**Shareo** is a hyper-minimalist client portal SaaS — the "Linktree for B2B services."

A freelancer (host) creates a clean, read-only web page for each client. The page shows a project progress bar and large, clear buttons linking to external tools (Google Drive, Figma, Stripe invoice, etc.). The host copies the shareable link and sends it to their client. The client clicks it — instant access, no account creation, no passwords.

## 2. The Problem & Solution

### The Problem

- **Repetitive questions**: Freelancers waste hours answering emails like "Where is the invoice?" or "Can you resend the Drive link?"
- **Tool overload**: Existing client portals (Notion templates, Ahsuite, Motion.io) are heavy, expensive ($30–50/mo), and require clients to create accounts
- **Feature creep**: Competitors build internal chats, file hosting, and task managers — making tools complex and hard to adopt

### The Solution

A strictly minimal "router of links" that refuses feature creep:

1. **One page per client**: Project progress bar + link buttons. Nothing else.
2. **Zero friction for clients**: The shareable URL IS the authentication. Random, unguessable slugs (e.g., `Shareo.app/p/xK9mP2qR7n`) give instant access. No sign-up, no login, no mandatory PIN.
3. **No file hosting**: Links point to external tools. No GDPR liability, near-zero server costs.
4. **Read-only**: Clients cannot edit, delete, or break anything.

## 3. Host vs Client Roles

| | Host (Freelancer) | Client |
|---|---|---|
| **Account** | No — admin token per portal (stored as httpOnly cookie) | No — never creates an account |
| **Access** | Dashboard at `/dashboard` (portal IDs tracked in localStorage) | Shareable link at `/p/{slug}` only |
| **Abilities** | Create, edit, manage portals | View portal, click links |
| **Auth method** | Secret admin token (32-byte random, bcrypt-hashed in DB) | The URL itself (random unguessable slug) |
| **Extra security** | Can add optional 4-digit PIN | Enters PIN only if host set one |

## 4. How Client Access Works

The shareable URL is the primary authentication for clients. The slug is a random, unguessable string — not a human-readable name.

**Flow:**
1. Host creates a portal → Shareo generates a random slug (e.g., `xK9mP2qR7n`)
2. Host copies `Shareo.app/p/xK9mP2qR7n` and sends it to the client
3. Client clicks the link → instant access to the read-only portal
4. If the host set a PIN, the client must enter it before viewing (7-day session cookie)

**Why this works:** Like a Google Docs share link — the URL is secret enough. A random 8-character alphanumeric slug has ~218 trillion combinations. Adding a PIN is optional for extra-sensitive projects.

## 5. Target Audience

- **Primary customers**: Freelancers, small web/creative agencies, B2B consultants
- **End users**: The freelancers' clients (often non-tech-savvy business owners)

## 6. Unique Selling Proposition

| Principle | Implementation |
|-----------|---------------|
| Zero friction | The URL IS the auth. No account creation for clients. |
| Idiot-proof | Read-only, nothing to break |
| Professional | Makes freelancers look organized and polished |
| Low cost | Near-zero server costs (no file hosting, lightweight DB) |

## 7. Monetization

**Currently free** — no payments, no limits, no watermarks.

Future options when ready to monetize:
- Low-cost subscription ($9–14/mo)
- Lifetime Deal (LTD ~$49)
- Freemium: 1 free portal + "Powered by Shareo" watermark as viral growth loop

## 8. Competitive Landscape

| Competitor | Flaw |
|-----------|------|
| Ahsuite | Heavy, expensive ($30/mo), feature creep |
| Motion.io | Task management bloat, complex for end clients |
| SuperOkay | Overbuilt, requires client onboarding |

**Our blue ocean**: Stay strictly as a "router of links." No chats, no file hosting, no task managers.