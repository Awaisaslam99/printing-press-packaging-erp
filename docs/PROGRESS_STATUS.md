# Printing Press ERP — Progress Status

*As of 2026-12-11. Quick status check against [IMPLEMENTATION_PHASES.md](IMPLEMENTATION_PHASES.md) — what's actually built (backend + frontend) vs what's left, phase by phase.*

## Phase A — Master Data Foundation — ✅ DONE (Backend + Frontend)

*Machines, operators, operations, dies, partners, materials — the lookup data every job references.*

- [x] `machines` table + repository/service/controller/routes — **Backend done**
- [x] `operators` table + CRUD API — **Backend done**
- [x] `operations` master list, seeded with all 12 BRD operations (Printing → Packing) — **Backend done**
- [x] `dies` table + CRUD API — **Backend done**
- [x] `partners` table (combined vendor/outsourcing) + CRUD API — **Backend done**
- [x] `materials` table + CRUD API — **Backend done**
- [x] Settings screen to create/edit/delete machines, operators, dies, partners, materials — **Frontend done** (`ProductionSetup.jsx`, one tabbed page, reused `EntityManager` component across all six entities)

> Tested in the browser: added a machine, confirmed all 12 seeded operations list correctly with their sequence/flags, edited an operation (checkboxes and number fields prefill correctly), then cleaned up the test record. Zain can now add/edit/retire machines, operators, dies, partners and materials himself from the "Production Setup" page — no more touching the API/database directly.

## Phase B — Jobs & Production Tracking — ✅ DONE (Backend + Frontend)

*The single Job-ID screen from BRD §2.*

- [x] `jobs` table + `job_operations` table — **Backend done**
- [x] Job creation UI + job list (search, status filter) — **Frontend done** (`Jobs.jsx`)
- [x] Job detail view: customer, every operation logged in sequence, pending vs completed operations, totals (processed/rejected/wastage) — **Frontend done** (`JobDetail.jsx`)
- [x] Log / edit / delete a job operation (operation, operator, machine, die, quantities, status) — **Frontend done**
- [x] Search by Job ID or customer name → full history in one place — **Frontend done**
- [x] Job ↔ Invoice relationship exists in the data model and shows on the job screen if already linked — **Backend done**
- [ ] UI control to actually link a job to an invoice (or create one from a job) — **Pending**

> Tested end-to-end in the browser: created a job, logged an operation, edited it, deleted it, updated job status — all working against the real API. The one remaining gap is a button to link/generate an invoice from the job screen; today that link can only be set via the API directly.

## Phase C — Outsourcing & Inventory — ✅ DONE (Backend + Frontend)

- [x] `material_purchases` table — vendor, material, quantity/rate, optional job link, per-batch `remaining_quantity` — **Backend done**
- [x] `material_consumption` table — job + material, actual use/returns/wastage, optional link back to the purchase batch — **Backend done**
- [x] `outsourced_transactions` table — partner, job, material ownership (our stock vs partner's), sheets sent/returned, processing charges — **Backend done**
- [x] `materials.current_stock` now moves automatically: +quantity on a purchase, −(used − returned) on consumption, both reversed correctly on delete — **Backend done**
- [x] Low-stock threshold + alert per material — **already existed from Phase A** (`GET /api/materials/low-stock`)
- [x] "Material Purchases" tab in Production Setup — record a purchase against a vendor + material, see remaining batch quantity — **Frontend done** (`ProductionSetup.jsx`, `EntityManager` extended with vendor/material dropdowns)
- [x] "Materials Used" section on the Job detail screen — log consumption against a job, optionally against a specific purchase batch, with returns/wastage — **Frontend done** (`JobDetail.jsx`)
- [x] "Outsourced Work" section on the Job detail screen — log a partner transaction against a job (ownership, sheets sent/returned, processing charges, status) — **Frontend done** (`JobDetail.jsx`)

> Tested end-to-end twice: first through the real running server via raw HTTP (not just SQL) — purchase +1000 stock, consumption with returns/wastage net −280, over-consumption guard, returned-can't-exceed-used guard, purchase-can't-delete-with-consumption guard, and delete-reversal all correct. Then again through the actual browser UI against the live app — created a vendor and material in Production Setup, recorded a purchase there, opened a job and logged material use against that purchase batch (dropdown correctly scoped to batches with remaining stock) and logged an outsourced transaction against a partner, confirmed stock dropped from 1000 to 720 exactly as expected, then cleaned up all test records.

## Phase D — Vendor Ledger & Job Costing — ✅ DONE (Backend + Frontend)

- [x] `vendor_payments` table — one payment is one entry against a partner's balance, same no-auto-split rule as customer payments — **Backend done**
- [x] Vendor ledger, computed (mirrors the customer ledger): `GET /api/reports/vendor-ledger` — opening balance + purchases + outsourced processing charges − payments, per partner, with date-range filtering — **Backend done**
- [x] Outsourcing balances (Phase C's `outsourced_transactions.processing_charges`) post into the vendor ledger automatically, since it's computed from the same tables, not re-entered — **Backend done**
- [x] Job costing report: `GET /api/reports/job-costing/:jobId` — rolls up material cost (from `material_consumption`, priced from the linked purchase batch or the material's most recent purchase rate), outsourced charges, and a new per-operation `cost_rate` (added to `operations`, configurable from the Operations tab in Production Setup) into a total cost, compared against the job's linked invoice for a margin figure — **Backend done**
- [x] "Vendor Payments" tab in Production Setup — log a payment against a vendor (amount, date, method, reference, notes), edit/delete — **Frontend done** (`ProductionSetup.jsx`, `EntityManager` with `asyncSelect` vendor dropdown)
- [x] `cost_rate` field on the Operations tab in Production Setup — configurable PKR-per-unit rate feeding job costing — **Frontend done**
- [x] "Job Costing" summary card on the Job detail screen — material cost, outsourced charges, operation cost, total cost, margin vs. linked invoice — **Frontend done** (`JobDetail.jsx`)

> Tested end-to-end through the real running server: opening balance 1000 + purchases 2000 + outsourced charges 500 − a 1200 payment = balance 2300, confirmed exactly; deleting the payment correctly brought it back to 3500; a date range excluding all transactions correctly fell back to just the opening balance. Job costing on a test job: material cost 500 + outsourced charges 500 + operation cost 250 (100 units × a configured 2.5/unit rate) = total 1250, all exact.
>
> **Found and fixed two real bugs while testing, both pre-existing (not introduced this phase):**
> 1. `partner_code`, `material_code` and `customer_code` generators (`getNextPartnerCode`, `getNextMaterialCode`, `getNextCustomerCode`) only looked at non-deleted rows to pick the next number, but the UNIQUE constraint on those columns applies to deleted rows too — so deleting a partner/material/customer and later creating a new one could collide and fail with a generic 500 error. This had already happened on the real database from earlier Phase A/C test cleanup; fixed by removing the `deleted_at IS NULL` filter from all three generators (matching how the job/invoice number generators already correctly behave).
> 2. `BaseRepository.update()` produced invalid SQL (`SET , updated_at = ...`) and threw a generic 500 whenever called with zero fields to update (which is how the `cost_rate` field update failed before the schema fix below) — fixed to skip the UPDATE and just return the current row when there's nothing to change.
>
> Also: `cost_rate` wasn't in the Joi validation schema for operations, so it was silently stripped on every request — added to both create/update schemas and wired through `operation.service.js`.
>
> Migration `014_create_vendor_ledger_and_job_costing.sql` has already been applied to the real database.
>
> Frontend tested end-to-end through the real running server + live browser: created a vendor, logged a vendor payment against it (confirmed in the Vendor Payments table and in the vendor ledger math), created a test job with an outsourced transaction, and confirmed the Job Costing card on the Job detail page shows the correct Material Cost / Outsourced / Operations / Total Cost / Margin figures. A dedicated Vendor Ledger/statement page was added later — see Phase E below.

## Phase E — Ledger Completion, Dashboard, Role Views & Launch — ⚠️ PARTIAL (everything but launch itself)

- [x] `customer_ledger_entries` journal table — manual debit (customer owes more)/credit (customer owes less) adjustments, folded into the computed customer ledger (`getCustomerLedger`) alongside invoices/payments — **Backend + Frontend done**. Add one via a customer's row menu → "Ledger Adjustment" (`Customers.jsx`); deletes reverse the balance exactly as expected.
- [x] Branded customer-statement PDF — the existing `Customerstatment.jsx` (letterhead, print-to-PDF) now also shows manual ledger entries as transactions and a proper **Opening Balance** row/summary line (everything dated before the statement's start date, netted into one figure) so a date-ranged statement no longer silently drops prior activity — **Frontend done**
- [x] `expenses.machine_id` — optional link from an expense to a machine (ties repair/maintenance cost to it) — **Backend + Frontend done**, with a "Machine (optional)" dropdown on the Add/Edit Expense forms
- [x] Dashboard additions — **Backend + Frontend done**: low-stock materials alert, vendor balances owed, job status counts (pending/in progress/done/on hold), machine-wise production table, wastage report (by operation), and most/least profitable jobs (job costing ranked)
- [x] Role-tailored dashboard views — **Frontend done**: admin/manager see everything (job stats, machine production, wastage, job costing ranking); admin/manager/accountant additionally see low-stock + vendor balances; a plain `viewer` sees only the base financial overview (unchanged from before)
- [ ] UAT with Zain, training, go-live — **Pending** (not something to build, needs Zain)

> Migration `015_create_ledger_entries_and_expense_machine.sql` (adds `customer_ledger_entries` and `expenses.machine_id`) has **not yet been applied to the real database** — run `npm run migrate` from `backend/` when ready.
>
> Tested end-to-end through the real running server + live browser: created a manual debit ledger entry against a real customer from the Customers page, confirmed it folded correctly into that customer's computed ledger balance and reversed correctly on delete; generated a branded statement with a date range that correctly showed an Opening Balance row (summing everything before the range) plus the manual entry as an in-range transaction; created a machine, logged an expense against it from the UI, and confirmed `machine_id` persisted; and confirmed every new dashboard report endpoint (job-stats, machine-production, wastage, job-costing-ranked, vendor-ledger, low-stock) returns correct figures against test job/operation/machine data, with the new Dashboard sections rendering them correctly for an admin-role login.
>
> **Found and fixed one more instance of the earlier soft-delete code-collision bug** while touching expenses: `generateExpenseNumber()` filtered out deleted rows when computing the next number, same root cause as the partner/material/customer bug fixed in Phase D — fixed the same way (no `deleted_at IS NULL` filter on the MAX query).
>
> Not built: no "production staff" role exists in the app's actual role enum (`admin`/`manager`/`accountant`/`viewer`) — role-gating above was mapped onto those four rather than inventing a new role.
>
> **Vendor Ledger/statement page added** (Production Setup → "Vendor Ledger" tab, `VendorLedgerView.jsx`): lists every vendor's computed balance (opening + purchases + outsourced charges − payments), with a "Statement" action per vendor opening a branded, printable statement (`VendorStatement.jsx`, mirrors the customer statement: letterhead, opening balance row, dated transactions, running balance). Also added "Vendor Ledger" as a report type in the generic Reports page. Tested end-to-end: created a vendor with an opening balance, a material purchase, and a payment — the ledger table showed the exact expected balance, and the generated statement correctly separated pre-range activity into an Opening Balance line from the in-range payment transaction, both confirmed by hand calculation.

---

**Bottom line:** Phases A through D are fully built and tested end-to-end. Phase E's buildable scope (ledger adjustments, branded statement opening balance, machine-linked expenses, dashboard additions, role-gated views) is done and tested; only UAT/training/go-live with Zain remains, which isn't a coding task.

**Suggested next step:** run `npm run migrate` from `backend/` to apply migration 015, then schedule UAT with Zain. Optional add-ons if there's time before launch: a dedicated Vendor Ledger/statement view mirroring the customer statement, and surfacing the manual ledger entries/machine filter in their own list views rather than only inline.
