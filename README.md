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

## Running locally

Backend:
```
cd backend
npm install
npm run dev
```

Frontend:
```
cd frontend
npm install
npm run dev
```

The frontend dev server proxies `/api` to `http://localhost:5000` (see `frontend/vite.config.js`).

On Windows, `StartServer.bat` / `StopServer.bat` at the project root start/stop both for local use without a terminal.

### Demo login
```
Email:    admin@printingpress.com
Password: Admin@123
```

## Documentation

- [BRD v2.0](docs/brd/Printing_Press_ERP_BRD_v2.0.md) — requirements
- [Implementation Phases](docs/IMPLEMENTATION_PHASES.md) — the phased build plan (Phase A–E)
- [Progress Status](docs/PROGRESS_STATUS.md) — what's actually done vs pending, kept up to date as phases land

## Current status

- ✅ **Phase A** — Master data (machines, operators, operations, dies, partners, materials) — backend + frontend done
- ✅ **Phase B** — Jobs & production tracking — backend + frontend done
- ❌ **Phase C** — Outsourcing & inventory — not started
- ❌ **Phase D** — Vendor ledger & job costing — not started
- ❌ **Phase E** — Ledger completion, dashboard, role views, launch — not started

See [docs/PROGRESS_STATUS.md](docs/PROGRESS_STATUS.md) for the detailed, per-item breakdown.
