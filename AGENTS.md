# Agent instructions: NIYARA OS

- Read REQUIREMENTS.md, ARCHITECTURE.md and ROADMAP.md before editing.
- This is a private internal atelier workspace. Never deploy, change DNS, buy services or modify the public storefront without explicit approval.
- Use a normalized schema, immutable transaction snapshots and integer paise. Use integer material base units (mg, µl or pieces). Treat IST as the reporting timezone.
- Backend is authoritative. Validate input and identity on every route. Never use browser identity as authorization. Never add a development authentication bypass to the Worker.
- Financial and stock mutations must be atomic, auditable and idempotent. Add a migration rather than altering an applied migration. No direct overwriting of stock balances. No invented profit metrics.
- React feature modules follow OPERATE / CREATE / FINANCE / GROW / EVENTS. Use reusable UI primitives and clear responsive layouts. Avoid disconnected mock functionality.
- Prefer small working increments; test normal workflows, rejected inputs, duplicate submissions and concurrency. Update ROADMAP.md with verified status and limitations. Never represent a blocked integration as working.
