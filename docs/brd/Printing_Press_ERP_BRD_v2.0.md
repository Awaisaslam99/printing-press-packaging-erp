# Printing Press & Packaging ERP — Business Requirements Document v2.0

*As of 2026-12-03 · Prepared for Zain*

This revises BRD v1.0 into a full build spec for a Printing Press & Packaging ERP covering production, job tracking, outsourced work, customer and vendor ledgers, inventory, costing, general expenses, and reporting — approved before database design starts.

**Client:** Zain. **Status:** Draft for approval — no development begins until this document is signed off.

**Why v2.0:** v1.0 covered the basic ERP shape; this version adds the operational detail Zain flagged as missing — full production history per job, outsourced-work tracking, a true running ledger (not invoice-matched), vendor accounts, job costing, and a general expense module — and adds a phased delivery plan so work can start in slices rather than as one long build.

## 1. Production & Finishing Management

Every job runs through a configurable sequence of operations, and each operation leaves its own record — that record set is the job's production history.

**Configurable operations:** Printing, Matt Lamination, Gloss Lamination, Spot UV, Die Cutting, Cutting, Creasing, Pasting, Foil / Hot Stamping, Embossing, Quality Checking, Packing. Operations are stored as a master list so new ones can be added later without a code change.

**Captured per operation instance:**

| Field | Notes |
| --- | --- |
| Operator | linked to staff master |
| Machine | linked to machine master |
| Operation date | |
| Quantity processed | |
| Rejected quantity | |
| Wastage quantity | |
| Job status | e.g. Pending / In Progress / Done / On Hold |
| Die number / type | only where applicable to the operation |

**Search by Job ID or Job Name** returns the complete chronological production history for that job, across every operation it passed through, in one view.

## 2. Job Tracking

Every job gets one unique Job ID, linked to its customer, that becomes the single lookup point for everything about that job.

**A Job ID screen shows:**

- Customer name and job description
- Paper and other materials used
- Printing machine and operator
- Lamination machine and operator
- Cutting machine and operator
- All finishing operations (see Section 1), in sequence
- Outsourced work details, if any (see Section 3)
- Completed vs pending quantities
- Total wastage across all stages
- Current production status

This is the record the Dashboard, Job Costing, and Customer Ledger modules all reference by Job ID.

## 3. Outside Printing & Partner Management

When printing or finishing is sent to an outside partner, the system tracks whose material it is, what moved, and what's owed — all tied back to the originating Job ID.

**Captured per outsourced transaction:**

| Field | Notes |
| --- | --- |
| Partner / vendor name | |
| Customer name and Job ID | links back to the job |
| Material ownership | our stock or partner's stock |
| Paper type, GSM, quantity supplied | |
| Sheets sent and returned | |
| Actual consumption and wastage | |
| Printing / processing charges | |
| Date sent and received | |
| Outstanding partner balance | rolls into the Vendor Ledger, Section 7 |

All outsourced material and cost records are linked to the job they belong to, and the partner's running balance feeds the Vendor Ledger.

## 4. Customer Ledger

A true running ledger per customer, not an invoice-allocation system. This is the single most important correction from v1.0 and governs the database design for payments.

**The ledger supports:**

- Opening balance
- All jobs / sales during the selected period (debit entries)
- All payments received (credit entries)
- Closing balance = Opening balance + Period debits − Period credits
- Daily, 2-day, weekly, monthly and custom-date-range statements

**Mandatory payment rule:** if a customer pays Rs. 100,000, the ledger shows **one single payment entry of Rs. 100,000**. The system must never auto-split a payment across multiple invoices.

**Invoice allocation is optional, not compulsory.** A user may choose to allocate a payment to specific invoices later, but the system must also support unallocated receipts and advance payments sitting against the customer's balance with no invoice tie at all.

This rule drives the schema: payments are their own ledger entries, independent of invoices, with allocation as an optional linking table — not the other way around.

## 5. Customer Statements

Any date range produces a statement with the same opening/closing logic as the ledger itself.

**A statement displays:**

- Customer name and company name
- Selected date range
- Opening balance
- All work/sales during the period
- All payments received
- Other debit/credit adjustments
- Running balance (line by line)
- Closing balance

Statements are downloadable as a branded PDF (company logo, address, terms) for daily, 2-day, weekly, monthly, or any custom date range.

## 6. Inventory & Material Tracking

Every material purchase and stock movement is traceable from vendor to job to remaining stock.

**Material categories:** Paper and Card, Stickers, Printing Ink, Lamination Reels, and other production materials, each with its own spec fields (GSM, size, type).

**The system identifies:**

- Which vendor supplied the material
- Material type, GSM, size and specification
- Purchase quantity and rate
- Which customer/job the material was purchased for (if job-specific)
- Which job actually consumed the material
- Actual consumption, returns and wastage
- Remaining stock, by material and by batch

Low-stock thresholds per material feed the Dashboard alert (Section 10).

## 7. Vendor Ledger & Payments

A mirror of the Customer Ledger, but for suppliers and outsourcing partners.

**Includes:**

- Vendor opening balance
- Purchases (debit)
- Payments made (credit)
- Outstanding balance
- Vendor-wise transaction history
- Weekly / monthly vendor statements

Outsourced-partner balances from Section 3 post into this same ledger, so a partner who is both a material supplier and a finishing subcontractor has one combined account.

## 8. Job-wise Costing

An optional report, generated per Job ID, that rolls up everything spent against the job into one total cost and margin figure.

**Cost components:**

- Paper and raw material cost
- Ink consumption cost
- Printing charges
- Lamination charges
- Outsourced work charges
- Finishing costs (per operation in Section 1)
- Wastage cost
- **Total production cost**

Comparing total production cost against the job's sale price gives actual per-job profitability — something v1.0 did not surface.

## 9. General Expense Tracking

New module, added from Zain's verbal note: day-to-day operational expenses that are not tied to a specific customer job or vendor purchase.

**Expense categories (configurable):** Machine repair / maintenance, Utilities, Daily / petty expenses, Rent, Salaries (if tracked here rather than in payroll), Transport, Miscellaneous.

**Captured per expense entry:**

| Field | Notes |
| --- | --- |
| Date | |
| Category | from the configurable list above |
| Amount | |
| Machine | optional — links a repair cost to a specific machine, feeding Machine-wise cost in the Dashboard |
| Description / notes | |
| Paid via | cash / bank, for basic cash-flow visibility |

This is kept separate from Job Costing (Section 8) and the Vendor Ledger (Section 7) — it's overhead, not job-attributable or vendor-attributable spend — but machine-linked expenses roll into Machine-wise reports on the Dashboard.

## 10. Dashboard & Reports

A single landing screen pulling live numbers from every module above.

**Includes:**

- Total available inventory, by material
- Low-stock alerts
- Pending and completed jobs count
- Machine-wise production (output + linked repair/maintenance cost)
- Customer outstanding balances
- Vendor outstanding balances
- Total payments received (period)
- Job-wise production costs (top/bottom performers)
- Weekly / monthly sales reports
- Wastage reports (by operation, by job, by material)
- General expense summary, by category

Role-based views: production staff see job/machine data, accounts staff see ledgers and statements, management sees everything plus profitability.

## 11. System Architecture & Tech Stack

Recommended stack, chosen for ledger correctness, reporting speed, and a team that can hire/maintain it easily in Pakistan's dev market.

| Layer | Choice | Why |
| --- | --- | --- |
| Database | PostgreSQL | Strong transactional integrity for ledger entries; window functions for running balances |
| Backend | Node.js + NestJS (or Laravel, if the dev team is more PHP-fluent) | Structured modules map cleanly to the sections above; strong ORM transaction support |
| Frontend | React (admin-dashboard style, e.g. with a component kit like Ant Design or Shadcn) | Fast to build data-heavy forms, tables, and dashboards |
| PDF generation | Server-side (e.g. Puppeteer or a PDF library) | For branded customer/vendor statements |
| Auth | Role-based (JWT sessions) | Operator / Accounts / Management roles from Section 10 |
| Hosting | VPS or cloud (DigitalOcean / AWS), Pakistan-region-friendly latency | Single ERP instance, not multi-tenant SaaS |

Final choice between NestJS and Laravel should be driven by whichever stack the assigned dev team is strongest in — both satisfy the architecture equally well.

## 12. Database Design Approach

Core entity groups the schema is built around, each section above mapping to one or more tables:

- **Jobs & Production:** `jobs`, `job_operations` (one row per operation instance per job, per Section 1), `machines`, `operators`, `dies`
- **Outsourcing:** `partners`, `outsourced_transactions`, linked to `jobs` and feeding `vendor_ledger`
- **Ledgers:** `customers`, `customer_ledger_entries` (debit/credit rows, no invoice dependency), `invoices` (optional, linked via an `allocation` table, not required), `vendors`, `vendor_ledger_entries`
- **Inventory:** `materials`, `material_purchases`, `material_consumption` (links a purchase batch to a job)
- **Costing:** derived/aggregated from `job_operations`, `material_consumption`, and `outsourced_transactions` — not a separately entered table
- **Expenses:** `expense_categories`, `expenses` (optional `machine_id` link)

The customer/vendor ledger tables are the ones development should start from and get review on first — getting the no-auto-split payment rule right in the schema avoids a costly rework later.

## 13. Development Phases & Timeline

*(See the roadmap diagram in the live doc: five phases, Weeks 1–19, with the Ledger phase flagged as the critical gate.)*

Each phase ends with a short review with Zain before the next one starts; Phase 3 (Ledgers) carries the heaviest review weight since it locks the payment-rule schema. Dates assume a start date once this BRD is signed off and a dev team is confirmed — the week numbers are relative to kickoff, not fixed calendar dates yet.

| Phase | Weeks | Deliverable | Gate |
| --- | --- | --- | --- |
| 1. Foundation & Setup | 1–3 | DB schema, auth, master data (customers, vendors, machines, operators, materials) | Schema sign-off |
| 2. Production & Jobs | 4–7 | Job creation, operation logging (Section 1), unified Job ID view (Section 2) | Demo: one job end-to-end |
| 3. Ledgers & Statements | 8–11 | Customer/vendor ledger with the no-auto-split payment rule, PDF statements | **Ledger logic sign-off** — critical gate |
| 4. Outsourcing & Inventory | 12–14 | Partner tracking, material purchase/consumption, stock | Demo: outsourced job + stock trace |
| 5. Costing, Expenses, Dashboard & Launch | 15–19 | Job costing, general expenses, dashboard/reports, UAT, training, go-live | **UAT sign-off before launch** |

## 14. Assumptions, Out of Scope & Approval

**Assumptions:**

- Single-location operation (one printing press), not multi-branch
- Currency: PKR; dates: Gregorian calendar
- Initial rollout is a single ERP instance, not multi-tenant SaaS
- Payroll/HR is out of scope — the Expense module (Section 9) only tracks operational cash expenses, not staff salaries, unless Zain asks to add that

**Out of scope for this version:**

- Mobile app (web dashboard, responsive, covers all roles initially)
- E-commerce / customer self-service portal
- Multi-currency support
- Payroll/HR management

**Approval:** This BRD v2.0 must be reviewed and approved by Zain before database design and development begin. Once approved, Phase 1 (Section 13) starts from the schema outlined in Section 12.

---
*Live, editable version: https://claude.ai/artifact/Us9JADydha89h3PdG8kW2C*
