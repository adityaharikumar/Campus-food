# Architecture Context

## Stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Web | React, Vite, TypeScript, TanStack Query | Menu, cart, order tracking and staff screens |
| API | Node.js, Express, Zod | Session-based access, validated commands and order transitions |
| Persistence | MongoDB Atlas, Mongoose | Indexed reads and multi-document transactions |
| Authentication | express-session, connect-mongo | Server-side sessions shared by API instances |
| Verification | Vitest, Supertest, Playwright, k6 | Domain, API, browser and lunch-rush checks |

## System Boundaries

Serve a React/Vite bundle and route same-origin /api requests to a Node/Express service. Use TypeScript throughout. MongoDB Atlas holds business records and shared sessions. Run local transaction tests on a replica set. A modular monolith keeps the checkout transaction in one service.

| Boundary | Owns |
| --- | --- |
| apps/web | React Router screens, local cart draft, TanStack Query fetching and polling |
| apps/api | Session authentication, role checks, catalog, checkout and kitchen services |
| packages/contracts | Zod request/response schemas and public TypeScript types |
| MongoDB via Mongoose | Durable inventory, reservations, order history and unique constraints |

## Storage Model

| Collection | Essential fields and indexes |
| --- | --- |
| users, canteens | User identity, role, staff canteen assignment. Canteen name, counter and IANA timezone |
| menuItems | Canteen, service date, name, pricePaise, remaining portions, published flag. Index canteen + date |
| pickupSlots | Canteen, start/end instants, capacity, reserved order count. Unique canteen + start |
| orders | Student, canteen, slot, immutable item/price snapshots, totalPaise, status, pickup credential, timestamps, checkout key and request fingerprint |
| sessions | Server-side sessions with expiry, shared by API instances |

Use a unique index on student ID + checkout key. Index student ID + creation time for history and canteen ID + slot ID + status for the kitchen. Store instants in UTC. Derive service dates in the canteen timezone.

## Authentication and Access Model

Students can read and cancel their own orders. Kitchen actions are scoped to the staff member's assigned canteen. Admin actions govern publication and capacity. Resolve identities and roles on the server and check ownership or assignment on every protected operation.

## Order and Pickup Model

### Checkout

POST /api/orders accepts a slot ID, item IDs with positive quantities, reviewed prices and an Idempotency-Key header. Derive student identity from the session. Normalize quantities and fingerprint the request. Reuse a recorded result for the same student, key and payload. Reject key reuse with a changed payload.

In one database transaction, check menu publication, service date, canteen and reviewed prices. Use server prices for the total. Conditionally decrement each item only when sufficient portions remain. Increment the slot reservation by one only while the window is open for booking and reserved is below capacity. Insert the confirmed order and commit. Any failed condition aborts every write. Return item or slot details with a conflict so the client can recover.

Use the driver's bounded transaction retry behavior for transient failures. For a duplicate checkout key, load the committed order and compare its fingerprint. After an uncertain response, the client retries the original request with its original key. A deliberate cart change after a definitive rejection starts a fresh attempt.

### Fulfilment and Cancellation

| Action | Allowed transition | Guard and effect |
| --- | --- | --- |
| Student cancels | confirmed → cancelled | Owner only. Change status and restore quantities and one slot place in a transaction |
| Kitchen starts | confirmed → preparing | Assigned canteen. Match expected status in the update |
| Kitchen finishes | preparing → ready | Assigned canteen. Record ready time |
| Staff hands over | ready → collected | Verify code for the selected order, confirm counter payment and record collection time |

Concurrent cancellation and preparation compete for the same confirmed state. Only the winning transition applies. Generate an unpredictable pickup code scoped to the order. Restrict its display to the owner, limit verification attempts and omit it from logs and kitchen list responses.

## API Surface

- GET /api/menu and GET /api/slots return published offerings for a canteen and service date.
- POST /api/orders, GET /api/orders/mine and POST /api/orders/:id/cancel serve the student.
- GET /api/kitchen/orders and POST /api/kitchen/orders/:id/{start,ready,collect} serve assigned staff.
- Admin-only menu and slot writes validate inventory changes and reject capacity below existing reservations.

## Invariants

1. Remaining portions are nonnegative. Reserved orders stay within the window's capacity.
2. A checkout key identifies one payload and at most one committed order per student.
3. Every confirmed order has a committed stock deduction and one reserved pickup place.
4. Cancellation releases a reservation once. A collected order cannot be handed over again.
5. Order-line prices and totals preserve the amounts accepted at checkout.

## Capacity Verification

Seed 10,000 synthetic accounts. Run 1,000 checkout attempts across five minutes, including a burst against the last portion and retries with the same key. Collect p95 latency, throughput, expected conflicts, unexpected errors and database connection usage. Reconcile stock and slot counters against non-cancelled orders. Record dataset, deployment size and results in the tracker. Consider caching menu reads or switching kitchen polling to push after measuring the bottleneck. Checkout always verifies authoritative database values.
