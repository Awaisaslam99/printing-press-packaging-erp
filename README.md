# Printing Press & Packaging ERP

An accounting + production ERP built for Zain Khusnood Printers — customers, invoicing, payments, expenses, reporting, and job/production tracking for a printing press.

## Stack

- **Backend:** Node.js + Express, SQLite (via `sqlite3`), JWT auth
- **Frontend:** React + Vite + Tailwind CSS
- **Desktop packaging:** Tauri (wraps the frontend + a bundled Node backend into a Windows desktop app)

## Project structure

```
backend/     Express API — controllers, services, repositories, migrations
frontend/    React app (Vite)
docs/        BRD, implementation phases, progress status
```

## Running locally (first-time setup)

1. **Backend — install deps, set up env, create and fill the database:**
   ```
   cd backend
   npm install
   copy .env.example .env
   ```
   Open `backend/.env` and set `JWT_SECRET` to any random string (required for login). Leave `SMTP_*` and `GOOGLE_*` blank unless you need email or Google Drive backup — they're optional.
   ```
   npm run migrate
   npm run seed
   npm run dev
   ```
   `migrate` creates the database schema; `seed` fills it with sample data (customers, invoices, jobs) so the app isn't empty on first run.

2. **Frontend — in a second terminal:**
   ```
   cd frontend
   npm install
   copy .env.example .env
   npm run dev
   ```

The frontend dev server proxies `/api` to `http://localhost:5000` (see `frontend/vite.config.js`).

On Windows, `StartServer.bat` / `StopServer.bat` at the project root start/stop both for local use without a terminal.

### Demo login (after seeding)
```
Email:    admin@printingpress.com
Password: Admin@123
```

> Note: `backend/.env`, `frontend/.env`, and the real database (`backend/data/*.db`) are gitignored and never pushed — each person sets up their own from the `.env.example` templates and the seed script above.

## Documentation

- [BRD v2.0](docs/brd/Printing_Press_ERP_BRD_v2.0.md) — requirements
- [Implementation Phases](docs/IMPLEMENTATION_PHASES.md) — the phased build plan (Phase A–E)
- [Progress Status](docs/PROGRESS_STATUS.md) — what's actually done vs pending, kept up to date as phases land

## Current status

- ✅ **Phase A** — Master data (machines, operators, operations, dies, partners, materials) — backend + frontend done
- ✅ **Phase B** — Jobs & production tracking — backend + frontend done
- ✅ **Phase C** — Outsourcing & inventory — backend + frontend done
- ✅ **Phase D** — Vendor ledger & job costing — backend + frontend done
- ✅ **Phase E** — Ledger completion, dashboard, role views — backend + frontend done

See [docs/PROGRESS_STATUS.md](docs/PROGRESS_STATUS.md) for the detailed, per-item breakdown.
