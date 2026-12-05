# Specification coverage

This file maps the updated Campus Food specification to the current implementation. It is kept beside the progress tracker so future work does not silently skip a requirement.

## Implemented in this revision

- Student menu filtering by meal period, vegetarian preference, stock, allergen display and portion options.
- Booking validation for stock, capacity, paused slots, cutoff time, idempotency and payment choice.
- Student order detail, timeline fields, expected ready time, outstanding dues and payment-link recovery.
- Student cancellation requests after the self-cancellation boundary and order-specific issue reporting.
- Kitchen status version checks, ETA capture, packed-item enforcement for multi-item tickets, pickup PIN validation and repeated-scan rejection.
- Admin slot pause, stock controls, assigned-canteen guards, admin cancellation endpoint and closeout totals.
- Counter receipts with partial balances, provider payment-link webhook settlement and separate fulfilment/payment status.
- Recovery-friendly draft cart persistence and polling in the existing student and kitchen dashboards.

## Existing implementation retained

- Separate student, kitchen and admin sign-in entry points with scoped sessions.
- MongoDB transaction path for stock, pickup reservations, order creation and student cancellation.
- In-memory test store with concurrency regression coverage.
- Production headers, rate limiting, request IDs, readiness/liveness endpoints and non-root container image.

## Still requiring production integration work

- Verify provider webhook signatures and persist an append-only payment ledger with unique provider references.
- Render a native QR image for the pickup token and support token-version rotation.
- Add durable cancellation-request and issue-inbox collections plus staff resolution messages.
- Add committed notification outbox delivery for ETA, ready, dues and cancellation events.
- Add no-show grace-period automation and explicit refund/waiver ledger entries.
- Run the documented 10,000-user staging benchmark and record p95, error and reconciliation evidence.
