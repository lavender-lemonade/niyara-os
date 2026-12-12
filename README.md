# NIYARA OS
### Private business operating system · Phase 1 foundation

This development checkout implements part of `REQUIREMENTS.md`. It is a development build and is not production-ready. Start with `ROADMAP.md` to see precisely what is complete and outstanding.

## Run on your computer

Requirements: Node.js **22.16+**, npm, and access to the npm registry. Extract the archive and open a terminal in `niyara-os`.

```sh
npm ci
npm test
```

Open two terminals in the project directory:

```sh
# Terminal 1: SQLite backend, development identity, localhost only
npm run dev:api
```

```sh
# Terminal 2: React UI via Vite
npm run dev
```

Visit **http://127.0.0.1:5173**. Records persist in `niyara.local.sqlite`. Do not use this development server for real customer records or expose it to a network. Cloudflare Access is bypassed only by this localhost development adapter, not by deployed Worker code.

### Try an end-to-end workflow
1. Create a customer using Quick add.
2. In Product lab, create a jewellery product and a bookmark with selling prices.
3. In Botanical inventory, create a material and record a stock purchase.
4. In Product lab, add a material recipe to each product.
5. Create a multi-product order, then open it. Record a partial payment and confirm the order to reserve material stock.
6. In Product lab, open a product to add variants or save a workflow version for future order lines. Edit a draft to select a variant or allocate finished stock. Confirmed orders retain their snapshots.
7. Complete each stage in sequence. For a timed stage, start the waiting period before recording completion. Attach product, order or stage photos and record actual material consumption.
8. Dispatch using a tracking reference, record the remaining confirmed payment and mark delivered. Review stock, cash movement, task list and audit activity.
9. Export records from Settings.

## Tests

Install dependencies using the lockfile. Use Node 22.16 or newer with support for `node:sqlite`; this checkout was verified with Node 24 in WSL.

```sh
npm test
npm run build
npm run test:unit
npx playwright install chromium --only-shell
npm run test:e2e
```

The Node suite exercises SQLite business workflows. Vitest runs the Worker handler with signed test tokens and disposable local D1/R2 bindings. Playwright uses ports 15173 and 18787 and an in-memory test database. The local development server uses its own persistent SQLite file. Open the command centre to customise the signed-in founder’s widgets. Ctrl/Cmd+K opens search and Alt+N opens quick add.

## Cloudflare deployment (do not execute without explicit approval)

The `wrangler.toml` database ID is intentionally a placeholder. There is no deployed service, provisioned D1/R2 bucket, or modified DNS. For a future production deployment:

1. First complete the security, data integrity, accounting and UI acceptance gates in ROADMAP.md. Test the real Worker with a staging D1 database and Cloudflare Access. Do not use real customer data in staging.
2. Run `npx wrangler login` and `npx wrangler d1 create niyara-os` in the correct account. Copy the returned UUID into `wrangler.toml`.
3. Configure an Access self-hosted application for `os.niyaraatelier.com` with an allow policy limited to the two founder email addresses and deny everyone else. Set `ACCESS_TEAM_DOMAIN` (e.g. `https://your-team.cloudflareaccess.com`), `ACCESS_AUD` (application audience tag) and `FOUNDER_EMAILS` (comma-separated exact addresses) in the Worker configuration. Keep credentials out of the repository. The deployed Worker rejects unconfigured identities.
4. Apply migrations to staging first: `npx wrangler d1 migrations apply niyara-os --local` for local D1. For remote D1, use `--remote` only after verifying database ID and approving the migration.
5. Build: `npm run build`. Bind a private R2 bucket to PHOTOS and keep its public access disabled. Verify the actual Worker environment, Access token validation and static asset protection. `workers_dev` and preview URLs are disabled. Add the approved custom domain route only after the Access policy is ready. Deploy with `npx wrangler deploy` only following approval.
6. Verify an unauthenticated visitor cannot read the UI, API, exports or customer data, and both founders can sign in individually. Confirm no changes to the storefront.

Cloudflare reference: https://developers.cloudflare.com/workers/static-assets/ and https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/.

## Backup and restore

Local development: stop the API, copy `niyara.local.sqlite` to a secure backup location, then restart. To restore, stop the API, replace the local database with the backed-up file, and verify counts and workflow tests before restarting. Do not overwrite the only copy.

D1: export using `npx wrangler d1 export niyara-os --remote --output=backup.sql` after confirming the account and database. Store encrypted backups in restricted storage, not Git. Test restoration into a **new isolated database** with `npx wrangler d1 execute <restore-db> --remote --file=backup.sql`, verify migrations, row counts, order totals, stock balances and audit records, then approve any production cutover. Verify current Wrangler commands and Cloudflare D1 backup limitations at the time of use. Back up the private R2 objects alongside D1 and verify referenced content hashes on restore. JSON/CSV exports contain record data and photo metadata only. The stopped local SQLite backup includes the local photo bodies. Do not send backups by unencrypted email. Backup/restore on real Cloudflare is untested.

## Known limitations

The working tree was supplied without Git metadata. The public storefront could not be retrieved for catalogue inspection. The software remains a local development build. See ROADMAP.md for the remaining foundation, accounting, exhibition, growth and integration work and for production verification gates.
