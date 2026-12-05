# Progress Tracker

## Current Phase

Foundation implementation in progress for the one-canteen pilot. The local web/API path is verified with in-memory catalog data; database, session authentication and lunch-rush capacity are still pending.

## Current Goal

Connect the verified Vite/React web and Express API foundation to a transaction-capable development database and session boundary. Keep third-party `.env` integration deferred until the remaining application flows are complete.

## Completed

- Prepared the repository guide and six context files.
- Documented the roles, ordering journey, stock and slot constraints, UI states, code standards and delivery workflow.
- Added a strict TypeScript Vite/React web app and Express API scaffold using the reference's dark surfaces, cyan primary, Geist typography and accessible 44px controls.
- Added the student menu, cart, pickup-slot selection, checkout confirmation and error states against local in-memory API data.
- Added `GET /api/health`, `GET /api/menu`, `GET /api/orders/mine` and validated `POST /api/orders` with Zod input parsing and slot/stock conflict responses.
- Added local role workspaces for student ordering/history, kitchen queue transitions and admin inventory/capacity visibility.
- Added `.env.example` placeholders for `MONGODB_URI`, `SESSION_SECRET`, port and canteen timezone without creating a real `.env`.
- Added student cancellation for confirmed orders with local stock and pickup reservation restoration.
- Split the API into separate feature folders for health, catalog, orders, kitchen and admin behavior.
- Added Mongoose models, a MongoDB store, seed data and an environment-only connection adapter with IPv4 preference, bounded timeouts and DNS/server-discovery retries.
- Made MongoDB checkout and cancellation use Mongoose sessions/transactions so stock, pickup capacity and order state commit or roll back together.
- Added session middleware and `/api/session`, `/api/session/login` and `/api/session/logout` endpoints with HttpOnly cookie settings and a development-only fallback secret.

## In Progress

- Replace in-memory menu, slots and checkout state with Mongoose models and a MongoDB transaction-capable development database.
- Add session-backed identity and role-aware student, kitchen and admin entry points.
- Add cancellation, idempotent checkout replay and server-side canteen assignment checks.
- Replace the temporary MongoDB store writes with transaction/session guards once the rotated Atlas credential is placed in `.env`.
- Add production user lookup, role authorization and assigned-canteen guards on top of the session boundary.
- Added an explicit `npm.cmd run seed` command that seeds only a reachable MongoDB and refuses to report success in memory mode.
- Loaded the provided Atlas credential file only in-process, fixed Node SRV resolution with configurable DNS servers (`MONGODB_DNS_SERVERS`), seeded Atlas successfully, and verified API health in `mongodb` mode with 4 menu items, 3 pickup slots and 1 student order.
- Verified a real MongoDB checkout followed by cancellation: order moved `confirmed -> cancelled`, coffee stock returned to 40 and slot reservation returned to 8.
- Added production-mode role guards, assigned-canteen checks and checkout idempotency fingerprints with replay-versus-changed-payload handling.
- Verified against Atlas: first checkout returned 201, same-key replay returned 200 for the same order, changed cart returned 409, and the slot reservation increased only once. Student admin access returned 403; assigned kitchen access returned 200.
- Added production hardening: Mongo-backed sessions, secure headers, rate limiting, request IDs, strict production configuration checks, graceful shutdown, API error envelopes, frontend static serving, non-root Docker image and healthcheck.
- Added automated API regression tests for health/session login, idempotent replay and student/admin authorization. `npm.cmd test` passed 3/3 tests.
- Verified the compiled production server against Atlas: `mongodb` health, configured session, frontend HTTP 200, and session persisted across requests.
- Reorganized the frontend into app shell, shared types/API/format helpers, reusable brand header, and dedicated student, kitchen, admin and order feature folders. The compiled app now serves successfully at HTTP 200 from the production server.

## Next Up

Establish the shared contracts package, configure the transaction-capable development database and add session-backed identity. Then verify replay, rollback, cancellation and assigned-canteen kitchen permissions before advancing milestone 1.

### Milestone Plan

| Milestone | Status | Exit check |
| --- | --- | --- |
| 0 · Project context | Complete | Entry guide and six context files cover the same pilot, roles and checkout guarantees |
| 1 · Foundation | Planned | Web and API start locally, database connection succeeds, health check responds and typechecks pass |
| 2 · Identity and catalog | Planned | Student sees a seeded service date. Staff and admin access restrictions pass integration tests |
| 3 · Order placement | Planned | Student selects a window and sees a persistent confirmation. Last-stock, last-slot, rollback and replay tests pass |
| 4 · Kitchen and pickup | Planned | Staff can prepare, mark ready and verify a single handoff. Wrong-canteen access is denied |
| 5 · Recovery and accessibility | Planned | Cancellation restores reservations once. Timeout recovery, keyboard ordering and narrow-screen layout pass |
| 6 · Pilot readiness | Planned | End-to-end flow and lunch-rush benchmark recorded with latency, errors and reconciliation results |

## Open Questions

| Decision | Working assumption | Needed before |
| --- | --- | --- |
| Identity provider | Server-side sessions, with seeded role accounts for development | Production login |
| Pickup windows and cutoff | Admin supplies windows and capacity. Booking closes at window start | Opening a live service |
| Cancellation | Student may cancel a confirmed order until preparation starts | Live cancellation rollout |
| Payment and missed pickups | Pay at counter. Canteen must define how uncollected food is handled | Staff pilot training |

## Architecture Decisions

| Planning decision | Reason |
| --- | --- |
| One Express service and shared MongoDB sessions | Keep deployment simple and allow multiple API instances to serve signed-in customers |
| One transaction for stock, slot and order | A failed checkout must release every partial reservation |
| Unique per-student checkout key | A retry after a timeout must recover the original order |
| Kitchen polling for the pilot | Measure update delay and read traffic before introducing push updates |

## Session Notes

| 2026-12-05 | Implemented specification slice for pay-later balances, student dues, partial counter receipts, versioned kitchen ETA updates and pickup PIN labeling | `npm.cmd run typecheck` passed; `npm.cmd test` passed 11/11 after elevated Vitest run | Hosted payment links, QR rendering, cancellation review workflow and operational closeout reporting remain planned |
| 2026-12-05 | Completed a second specification audit and implemented meal/vegetarian/allergen filtering, explicit payment choice, order detail/timeline recovery, cancellation requests, issue reporting, payment links and webhook settlement, admin slot pause/cancellation/closeout, packed-item readiness, ETA capture and version checks | `npm.cmd run typecheck` passed; `npm.cmd test` passed 14/14; `npm.cmd run build` passed | Provider signature verification, QR image rendering, staff issue inbox and real notification delivery still require production integrations |

| Date | Change | Evidence | Next action |
| --- | --- | --- | --- |
| 2026-12-05 | Adapted the uploaded reference set to campus food ordering | Seven Markdown documents define the pilot and its checks | Foundation milestone |
| 2026-12-05 | Aligned all seven guides with the uploaded reference outlines | Product overview uses all six requested sections. Each companion guide uses headings suited to its role | Begin foundation milestone |
| 2026-12-05 | Built the foundation web/API path from the Stitch reference | `npm.cmd run typecheck` passed; elevated `npm.cmd run build` passed; `Invoke-RestMethod http://localhost:3000/api/health` returned `status: ok`; sample `POST /api/orders` returned a confirmed order totaling ₹115 | Add MongoDB/session boundary and shared contracts; third-party `.env` remains intentionally deferred |

| 2026-12-05 | Built the student, kitchen and admin feature slices in local mode | Elevated `npm.cmd run build` passed; health returned `database: deferred`; kitchen read 3 active tickets; admin read 4 menu items; kitchen `preparing -> ready` transition passed; checkout reduced lemon-rice stock from 24 to 23 | Persist state in MongoDB transactions and replace role preview with sessions/authorization |

For each implementation entry, record the affected flow, commit or change reference, command, observed outcome and remaining risk. For load tests include account count, attempt rate, deployment size, p95 latency, unexpected error rate and reconciliation totals.

## Current working copy

The customer, kitchen and admin portals now use separate login pages, session cookies and lazy-loaded dashboard bundles. The customer menu includes four original generated food images. Admin stock edits appear in the customer catalog. See README.md for local startup, the database setup and portal URLs. The production build and nine API tests passed against the in-memory test store. A live MongoDB deployment and the 10,000-user staging benchmark remain unverified for this revision.
