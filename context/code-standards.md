# Code Standards

## General

Name modules after the responsibility they own. Keep product rules in domain services and validate inputs at system boundaries. Use the [architecture](architecture-context.md) to identify which component owns a change.

## TypeScript

Enable strict TypeScript in web, API and shared contracts. Parse unknown HTTP input with Zod at the boundary. Share public DTOs through packages/contracts. Keep Mongoose models and session internals inside apps/api. Define order states as a closed union and handle each state explicitly.

Use integer paise for prices, positive integer quantities and explicit currency formatting at the display boundary. Validate identifiers, dates and quantity limits before issuing database queries. Derive the acting user and canteen permissions from the authenticated session.

## React and Express

Use React state for a draft cart and TanStack Query for server data. Invalidate the student's order list after checkout. Keep the active checkout key through an uncertain response or page refresh.

Use thin Express handlers for parsing, authorization and response mapping. Delegate checkout, cancellation and pickup verification to their respective services.

## Styling

Use semantic tokens from the [UI context](ui-context.md). Compose shared controls into feature-level components. Keep keyboard focus visible and pair status colors with explicit text.

## API Routes

Return 201 for a newly created order and 200 for replay. Use a consistent error envelope with error.code, error.message and optional field details. Use 400 for invalid input, 401 for missing authentication, 403 for denied role access and 409 for a business conflict. Example conflict codes include SLOT_FULL, STOCK_CHANGED, PRICE_CHANGED and INVALID_TRANSITION.

Use secure, HttpOnly session cookies in production, rotate session IDs at login and enforce CSRF protection for cookie-authenticated mutations. Keep connection strings, session secrets and pickup credentials out of client bundles and logs. Log request ID, route, result code and elapsed time.

## Data and Storage

Use one database session for all writes in a checkout or cancellation transaction. Execute the writes sequentially. Ensure unique indexes exist before accepting traffic. Persist the reviewed price snapshot with the order so later menu edits preserve historical totals.

## File Organization

- `apps/web` contains screens, feature components, cart state and API query hooks.
- `apps/api` contains handlers, domain services, Mongoose models and session setup.
- `packages/contracts` contains public schemas and request/response types.

## Verification

| Change | Evidence |
| --- | --- |
| Price or quantity handling | Unit cases for rounding-free totals, invalid quantities and duplicate item lines |
| Checkout or cancellation | Integration tests on a replica set for rollback, duplicate-key replay and concurrent updates |
| Access or kitchen status | Two identities, wrong canteen, stale transition and repeated collection |
| Student journey | Playwright walkthrough from menu to pickup, plus a slot-full recovery |
| Hot-path performance | Reproducible k6 scenario and database reconciliation |

Run the relevant tests plus configured typecheck, lint and build scripts. Record actual commands and outcomes. Add a regression test when a discovered failure has no existing coverage.
