# Architecture

## Runtime and trust boundary

React, TypeScript, Vite and Tailwind provide the atelier interface. The Worker serves both static assets and the API behind Cloudflare Access. Its entry point verifies RS256 signatures, issuer, audience, token validity and founder allowlist. All mutations require same-origin JSON. Both founders share operational permissions. Their dashboard settings belong to the authenticated email. The separate loopback Node server injects a development identity and supplies SQLite and photo adapters.

## Orders and production

Drafts carry a revision for optimistic editing. A batch commits item changes and validates the final total against payments already received. Customer changes are restricted once payments exist. Each line captures its product, variant, SKU, price, customisation and workflow. A retained line keeps its original stages across edits. A saved contact snapshot supplies the order address after subsequent CRM edits. Migrated orders capture the contact details available at migration.

Product-specific workflow versions end in quality inspection and packaging. Ordered stage completion records the actor and active minutes. Passive waiting starts explicitly and the server clock determines the earliest completion time. One workflow covers all pieces of a line. Shelf-stock lines follow quality inspection and packaging. Dispatch requires a reference, completed stages and settled material reservations. Shipment records store dispatch and delivery times. A damaged-piece report can generate one linked zero-charge replacement draft. Existing orders retain their original payment history.

## Inventory and finance

Confirmation reserves recipe quantities for made-to-order lines and finished pieces for shelf-stock lines. A completed made-to-order line produces finished pieces allocated to its order. Dispatch removes that allocation and physical stock together. Cancellation releases unused material and finished allocations.

Each new positive material movement creates a lot. Consumption and negative adjustments use FIFO by receipt time and insertion order. Drying uses a specified input lot and transfers its consumed cost into the measured output lot in one transaction. Integer cumulative proration preserves paise across partial withdrawals. Opening quantities from the foundation database and positive adjustments have unknown cost. Remaining purchased material value, batch usage and dry yield are available for inspection. Finished-product COGS and financial profit reporting require further work.

Payment receipts and refunds are bounded by order balances. Founder-funded expenses and material purchases can be reimbursed in part or in full. A database trigger prevents competing reimbursements from exceeding the source amount. The cash summary includes confirmed receipts and refunds, identified business outlays, and reimbursements by payment date. It shows the amount of unclassified outlays. Equipment classification, founder capital, liabilities beyond recorded reimbursement claims and full financial statements remain open.

## Persistence and recovery

Applied migrations remain immutable. The Node adapter records migrations and recognises the original foundation schema. Worker mutations and their audit records commit in D1 batches. New request IDs bind to actor, route and a canonical payload digest. Concurrent retries recover the existing committed response. Records written before digests existed retain actor/route replay compatibility. State and JSON export use a consistent batch read. The small-workspace API currently returns all records, so pagination and production-scale load testing remain necessary.

JPEG and PNG bodies up to 2 MiB are written under content-derived keys in private R2. D1 ties each photo to a product, order or production stage. Authenticated reads return the recorded image type with private no-store semantics. Retrying a failed metadata transaction reuses the object. A failed transaction can leave unreferenced objects requiring reconciliation. Local development keeps photo bytes in the SQLite file. JSON and CSV exports contain photo metadata. Production recovery requires both D1 and an independent copy of R2 objects.

## Verification and deployment

Node tests cover local business invariants, migration compatibility, retries and concurrent mutation rules. Vitest exercises signed founder identity and local D1/R2 bindings. Playwright uses an isolated in-memory development database on desktop and mobile Chromium. The Worker has no local identity path. Live Access, storage policies, external integrations and restore drills remain deployment gates. See ROADMAP.md for module coverage.
