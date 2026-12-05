# Campus Food

## Start locally

Use Node 22.12+ or 24. Run `npm ci` followed by `npm run dev`. Open the appropriate address in your browser.

| Access | Development URL | Tasks |
| --- | --- | --- |
| Customers | http://localhost:5173/order | Search the illustrated menu, reserve lunch, cancel a confirmed order and show the pickup code |
| Kitchen staff | http://localhost:5173/kitchen | Filter tickets by status, start preparation, mark food ready and confirm paid pickup |
| Canteen administrators | http://localhost:5173/admin | Inspect remaining capacity, filter low-stock dishes and update portions |

Each portal uses its own sign-in, cookie and dashboard. The default local demo uses temporary data. The four food images are generated representations of the dishes.

## Persistent service

Copy .env.example to .env. Set MONGODB_URI to a dedicated replica-set database, and set a random SESSION_SECRET of at least 32 characters. For a local replica set start Docker Desktop and run `docker compose up -d --wait`; use the local URI from the example file. A configured database must be reachable at startup.

Publish three pickup windows with `npm run seed -- "2027-01-18T12:00:00+05:30"`, substituting a future service time. The seed preserves existing reservations and stock. To provision an account, set ACCOUNT_PASSWORD in the current shell and run `npm run account -- student@example.edu student "Student Name"`. Use kitchen or admin for a staff account and clear the temporary password variable afterward. Production users sign in with their assigned role and password. Counter staff collect payment in person.

For an existing pilot database, review obsolete indexes with a database administrator and back it up before running `npm run migrate:indexes`. Historical orders without verified owner IDs need a separate verified ownership mapping. Publish dated windows before opening service.

## Build and operations

Run `npm test`, `npm run build` and `npm start` from the repository root. The compiled server serves all three routes and the static assets. Use HTTPS in production for session cookies. Configure TRUST_PROXY only behind one trusted reverse proxy. Use /api/ready for routing and /api/health for liveness.

## Lunch-rush testing

tests/load/lunch-rush.js defines a staging k6 test targeting 10,000 active virtual users. Each reads the menu and order history, pauses 15–25 seconds and repeats. One in ten attempts checkout during its first iteration. Supply BASE_URL, RUN_ID and SESSIONS_FILE with distinct authenticated staging accounts, and provision sufficient inventory and slot capacity. Keep session fixtures private. Run k6 against an isolated staging deployment and record throughput, p95 menu and checkout latency, unexpected errors, and stock and reservation reconciliation. A local demo or a successful build does not establish production capacity.

## References

The structure follows the storefront and backend separation in the Medusa DTC starter. The workload follows the multi-step shopping approach in Google's Online Boutique demo.

- https://github.com/medusajs/dtc-starter
- https://github.com/GoogleCloudPlatform/microservices-demo
