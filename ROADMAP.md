# Roadmap and acceptance checklist

Legend: [x] implemented in code and backend paths tested where applicable; [~] partial/unverified; [ ] pending. This file describes the delivered state, not future promises.

## Phase 1: Business foundations (in progress)
- [x] Repository structure, requirements, architecture, migration, conventions, local API adapter
- [~] React responsive app shell, navigation, custom palette and quick-add (TypeScript/Vite build and desktop/mobile Chromium order workflow verified)
- [~] Cloudflare Access JWT signature and founder allowlist checks; signed founder token verified with a local JWKS fixture; live Access setup pending
- [x] Customer creation, searchable directory, editable profiles, consent, order history, net payments, customisation history, communications, feedback and follow-ups. Order contact snapshots survive profile edits.
- [x] Product creation and material recipe editor
- [x] Multi-item orders, price snapshots, shipping and discount, notes, unique sequence
- [~] Orders table and status board, search, detail; draft editing, variant/price/customisation snapshots, and concurrent edit rejection implemented; assigned founder, promised delivery, damage reports, linked zero-charge replacements and order timeline implemented; calendar, sorting and bulk actions pending
- [x] Partial payment, final payment, bounded refund, cancellation and release of unused reservations
- [x] Individual order-item stage tracking, active labour minutes, standard jewellery/bookmark/frame workflows, ordered quality/packaging stages
- [~] Versioned product workflows, active-minute estimates/logs, start/completion, sequential dependencies, server-enforced curing waits, private stage photos. Stage checklists, assignments, rework and batch production pending
- [x] Material stock movement ledger, reservations and actual consumption, low-stock threshold, stock constraints and duplicate protection
- [~] Integer material units, FIFO batch consumption, measured drying yields and purchased-lot cost allocation. Opening balances and positive adjustments carry unknown cost. Supplier links, advanced units and inventory review pending
- [~] Finished stock movement ledger, variant allocations, packaged made-to-order stock, cancellation releases and dispatch deductions. Event allocation and stocktake reconciliation pending.
- [x] Shipment reference, dispatch/delivery guards, follow-up and production tasks
- [x] Expense capture, signed receipts/refunds and bounded expense/purchase reimbursements with concurrent-payment tests
- [~] Dashboard and monthly cash movement overview: founder dashboard widget layout and due tasks; separate business-funded cash movement, founder-paid claims and partial reimbursements. No COGS, bank balance, capital accounts or P&L yet
- [x] Audit records, JSON and CSV exports
- [~] Backup procedure documented; restore and live D1 migrations not tested
- [~] Node/SQLite, Vitest with local D1/R2 and signed identity, and Playwright desktop/mobile suites available. Live Cloudflare and independent security review pending

## Phase 2: Product and financial intelligence
- [ ] Product lifecycle, collections, BOM versioning and inspiration boards; variants, workflow versions and product photographs already available
- [ ] Supplier directory, purchase orders, receiving and batch costing
- [ ] Financial ledger, payable/receivable handling, COGS and stock valuation
- [ ] Founder contributions, withdrawals and configurable sharing; reimbursements implemented
- [ ] Pricing calculator, overheads, labour cost, margin vs markup, tax settings
- [ ] Actual and economic P&L, cash flow, break-even and reporting

## Phase 3: Exhibitions and retail
- [ ] Event details, budgets, responsibilities and checklists
- [ ] Finished stock reservations across events and orders
- [ ] Stock and labour preparation planner
- [ ] Dimensioned, rotating drag-and-drop booth design with export and versions
- [ ] POS with cash/confirmed UPI, barcode search, receipt, offline idempotent sync
- [ ] Unsold/damaged stock reconciliation, event profitability and retrospective

## Phase 4: Business growth
- [ ] Goals and editable ₹10 lakh scenario simulator
- [~] Basic task records and automatic production/follow-up tasks implemented; recurrence, calendar, notifications, subtasks, dependencies and assignments expansion pending
- [ ] Content workflow, marketing calendar and metrics
- [ ] CRM segmentation, follow-up reminders, consent-aware communications
- [ ] Advanced analytics, drill-down, charts and founder workload
- [ ] General extensible automation framework

## Phase 5: Integrations and optimization
- [ ] Inspect existing website source and CSV catalogue, import preview and deduplication
- [ ] Razorpay signed webhook integration and replay protection
- [ ] India Post tracking adapter and manual fallback
- [ ] Google Calendar / Instagram / Pinterest / WhatsApp adapters where permitted
- [~] Authenticated JPEG/PNG upload and retrieval for product, order and stage photos. Local R2 verified; live provisioning, retention and object-backup drills pending
- [ ] PWA installation, reliable offline POS only, sync conflict handling
- [ ] End-to-end Playwright mobile and desktop tests against Worker, load tests, Access policy and backup restoration drills
- [ ] Security review, accessibility review, production sign-off

## Acceptance coverage, local backend
Verified: customer and multi-product order, partial and final payment, material reservation, ordered stage completion, labour, consumption, dispatch and delivery, cancellation, refund, duplicate request, concurrent reservation protection, expenses, export, unauthenticated and cross-origin rejection. Pending: exhibition stock, POS, unsold stock, event profitability, accurate COGS/profit, live Cloudflare auth and wider UI coverage. Local demo data is not preloaded into production.

## Development checkpoint · 12 December 2026

The source was supplied without Git metadata. npm dependencies now install from the package-lock.json. The local development proxy preserves the browser host for same-origin mutations. The Node adapter upgrades legacy foundation databases in a single transaction. State and JSON export read the tables in one batch. New mutations bind retries to a payload digest and reject key reuse with different data. Archive-era audit rows have no digest.

Run `npm ci`, `npm test`, `npm run build`, `npm run test:unit` and `npm run test:e2e`. Browser suites use separate localhost ports and an in-memory test database. Production Access enrolment, D1/R2 provisioning, real catalogue access and the storefront integration remain open. The storefront could not be retrieved during this audit.

Continue Phase 1 with production checklists, per-stage assignments, rework, batch manufacturing, order calendar, bulk actions and inventory review. Extend regression coverage before beginning Phase 2 costing and ledger reports. Preserve unknown historical costs and the remaining Phase 2–5 checklists above.
