# Printing Press ERP — Implementation Phases (reality-based)

*As of 2026-12-07. Replaces the aspirational Phase table in [BRD v2.0 §13](brd/Printing_Press_ERP_BRD_v2.0.md) with a plan built from what's actually in the codebase today, so we build only what's missing instead of re-planning from zero.*

## Where we actually stand

The existing app is a working **invoicing / accounts-receivable system** (customers, invoices, payments, expenses, reports, auth). It covers BRD §4, §5 (partially), §9, §10 (partially). It has **no production/job tracking, no outsourcing, no inventory, no vendor ledger, no job costing** — that's the entire rest of the BRD (§1, §2, §3, §6, §7, §8), and it's 0% built.

So instead of the original "Phase 1: Foundation" (which assumed nothing existed), the real starting point is: foundation is mostly done, now build the production side on top of it.

| Status | Area |
| --- | --- |
| ✅ Done | Customers, invoices, invoice items, payments (single-entry, advance balance, no auto-split — fixed), expenses + approval workflow, auth + roles, P&L / invoice / payment / expense reports |
| ⚠️ Partial | Customer ledger (computed, not a journal with manual adjustments), customer statements (no branded PDF yet), dashboard (missing inventory/job/machine/vendor data), role-based *views* (backend enforces role on writes; frontend shows the same dashboard to everyone) |
| ❌ Missing | Jobs, job operations, machines, operators, dies, outsourcing/partners, materials/inventory, vendor ledger, job costing |

## Phase A — Master Data Foundation

*Nothing in Phase B–D can be built without this first — jobs reference machines/operators/materials/partners by id.*

- [ ] `machines` table (name, type, status) + CRUD
- [ ] `operators` table (name, status) — separate from `users`; shop-floor staff don't need login accounts
- [ ] `operations` master list (Printing, Matt Lamination, Gloss Lamination, Spot UV, Die Cutting, Cutting, Creasing, Pasting, Foil/Hot Stamping, Embossing, QC, Packing) — seeded, editable
- [ ] `dies` table (die number/type) — optional per operation
- [ ] `partners` table (outsourcing + material vendors, one table per BRD §3/§7 note that a partner can be both)
- [ ] `materials` table (Paper/Card, Stickers, Ink, Lamination Reels, + GSM/size/spec fields)
- [ ] Settings screens to manage each of the above

## Phase B — Jobs & Production Tracking (BRD §1, §2)

- [ ] `jobs` table: Job ID, customer_id, description, dates, current status
- [ ] `job_operations` table: job_id, operation_id, operator_id, machine_id, date, qty_processed, qty_rejected, wastage_qty, status, die_id
- [ ] Job creation UI + job list
- [ ] Job detail view: full production history across every operation, in sequence (BRD §2's single Job-ID screen)
- [ ] Search by Job ID or Job Name → complete history in one place
- [ ] Decide & wire the Job ↔ Invoice relationship (a job becomes billable → generates/links to an invoice)

**Gate:** demo one job end-to-end (created → every operation logged → ready to invoice) before moving on.

## Phase C — Outsourcing & Inventory (BRD §3, §6)

- [ ] `outsourced_transactions` table: partner, job_id, material ownership, paper sent/returned, consumption/wastage, charges, dates → feeds Vendor Ledger (Phase D)
- [ ] `material_purchases` table: vendor, material, GSM/size/qty/rate, which job (if job-specific)
- [ ] `material_consumption` table: links a purchase batch to the job that consumed it, actual use/returns/wastage, remaining stock
- [ ] Low-stock threshold + alert per material

**Gate:** demo an outsourced job with full material trace (purchased → consumed → wastage → remaining stock).

## Phase D — Vendor Ledger & Job Costing (BRD §7, §8)

- [ ] Vendor ledger: opening balance, purchases (debit), payments made (credit), outstanding balance, vendor statements (mirrors the customer ledger pattern already built)
- [ ] Post outsourcing balances (Phase C) into the vendor ledger
- [ ] Job costing report: rolls up material + ink + printing + lamination + outsourcing + finishing + wastage costs per Job ID, compared against sale price for real per-job profitability

## Phase E — Ledger Completion, Dashboard, Role Views & Launch

- [ ] `customer_ledger_entries` journal table for manual debit/credit adjustments (the current ledger is computed from invoices+payments only — no place for a correction/write-off entry)
- [ ] Branded customer-statement PDF (opening → activity → closing balance, company letterhead)
- [ ] Add optional `machine_id` to expenses (ties repair/maintenance cost to a machine, now that machines exist)
- [ ] Dashboard additions: inventory levels + low-stock alerts, pending/completed job counts, machine-wise production, vendor outstanding balances, job-wise costing (top/bottom), wastage reports
- [ ] Role-tailored dashboard views: production staff see job/machine data, accounts see ledgers/statements, management sees everything + profitability
- [ ] UAT with Zain, training, go-live

---

**Where to start:** Phase A (master data) is the natural first step — it's small, low-risk, and everything else depends on it. Once machines/operators/operations/partners/materials exist, Phase B (Jobs) is the next real milestone and the one Zain will want to see working end-to-end first.
