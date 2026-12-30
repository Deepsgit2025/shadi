# VIVAH (ShaadiSetu) — Indian Wedding Operations & Family Coordination Platform

A luxury, senior-friendly Indian Wedding Management Web Application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **SQLite / Cloudflare D1**.

## Key Features
- **Jet Black & Pure White Luxury UI** (`#080808`, `#111111`, `#171717`, `#FFFFFF`, `#A1A1A1`)
- **Senior-Friendly Simple Mode (Ages 70–80)** with large touch targets, minimal typing, **English & Simple Hindi (`हिंदी`)**, and **Voice-Assisted Navigation**
- **Role-Based Access Control**: `Wedding Owner`, `Family Administrator`, `Family Member`, `Guest`, `Vendor` (scrypt password hashing + HMAC-signed HTTP-only session cookies)
- **17+ Integrated Modules**:
  - Dashboard & Live Wedding Control Centre
  - Guest Management (CSV/Excel import, batch family add, duplicate detection, 1-tap Call & WhatsApp, attendance check-in)
  - Visual Hotel & Room Dashboard (move guests, double-booking detection, family grouping, allocation export)
  - Events & Indian Ritual Scheduler (16 traditional templates, presets, Calendar/Timeline views, event-specific guest lists)
  - Transport Coordination (Airport, Railway, Shuttle Bus, Driver & Vehicle tracking)
  - Food & Catering Management (Veg/Jain/Non-Veg/Allergy counts, event menus, 10% plate buffer estimates)
  - Vendor Management (12 categories, Quoted vs. Final price, Payment reminders, Vendor comparison)
  - Invitation & Patrika Management (PDF/Image uploads, Hindi/English templates, unique guest RSVP links `/invite/[slug]?guest=<token>`)
  - WhatsApp Communication Centre (Click-to-Chat + Official WhatsApp Business Cloud API support)
  - Expenses & Budget Management (10 categories, Estimated vs. Actual, Advance & Pending payments)
  - Family Coordination (Secure `/join?code=...` invites, Announcements board)
  - Tasks & Responsibilities (Preloaded checklist, Overdue tracking)
  - Document Vault (Private financial docs vs. shared schedules/confirmations)
  - Family Photo Gallery, Wedding Analytics (PDF/CSV export), and Settings (Demo vs. Live data controls)

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` and use the **Demo Family Accounts** selector on the login page (`owner`, `admin`, `dada`, `guest`, `vendor`).

## Environment Variables
Copy `.env.example` to `.env.local` for local development or configure as Cloudflare Worker secrets:
- `AUTH_SECRET`: 32+ character random string for signing session cookies
- `WHATSAPP_CLOUD_TOKEN` *(optional)*: Meta WhatsApp Business Cloud API bearer token
- `WHATSAPP_PHONE_NUMBER_ID` *(optional)*: Meta WhatsApp Phone Number ID
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` *(optional)*: Cloudflare Turnstile site key
- `TURNSTILE_SECRET_KEY` *(optional)*: Cloudflare Turnstile secret key

## Cloudflare D1 Database Migration
The relational schema for Cloudflare D1 is located at `migrations/0001_initial.sql`:
```bash
npx wrangler d1 migrations apply shadi-db --remote
```
