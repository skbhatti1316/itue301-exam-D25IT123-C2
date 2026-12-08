# SwiftParcel – Courier Booking & Tracking System

ITUE301 – Advanced Web Development Frameworks
CHARUSAT – Semester 5

## Technology Stack
- Frontend: React + Vite
- Backend: Node.js + Express.js
- Database: MongoDB + Mongoose
- Authentication: JWT + bcrypt
- Caching: node-cache
- Background Processing: EventEmitter

## Project Structure
- frontend/
- backend/

## Project Status
Task 1 and Task 2 frontend implementation completed.

## Performance Evidence (Task 2 – Lazy Loading `AgentPanel`)

| Build | Main JS bundle size |
|---|---|
| Before lazy loading | 271.13 kB (gzip: 85.47 kB) |
| After lazy loading | 277.00 kB (gzip: 87.10 kB) |

- Separate `AgentPanel` chunk: `dist/assets/AgentPanel-BXA88C3b.js` (`6.37 kB`, gzip: `1.99 kB`)

## Task 3 — REST API and JWT Authentication

### REST API Endpoints

| Method | Endpoint | Access Permission | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register a customer account (`role` forced to `customer`) |
| POST | `/api/v1/auth/login` | Public | Authenticate user and issue a 1-hour JWT |
| GET | `/api/v1/hubs` | Public | List all courier hubs |
| PATCH | `/api/v1/hubs/:id` | Agent only (`authGuard`, `authorize('agent')`) | Toggle hub `isOperational` status |
| POST | `/api/v1/parcels` | Customer only (`authGuard`, `authorize('customer')`, `validateParcel`) | Book a parcel and compute charge & `trackingId` server-side |
| GET | `/api/v1/parcels/my` | Customer only (`authGuard`, `authorize('customer')`) | List logged-in customer's parcels (newest first, populated origin hub) |
| PATCH | `/api/v1/parcels/:id/cancel` | Owner only (`authGuard`) | Cancel a `booked` parcel owned by the requester |
| PATCH | `/api/v1/parcels/:id/status` | Agent only (`authGuard`, `authorize('agent')`) | Advance parcel status along `booked` -> `in-transit` -> `out-for-delivery` -> `delivered` |

### Middleware Pipeline
1. `requestLogger`: Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')`.
2. `express.json()`: Parses incoming JSON request bodies.
3. `authGuard`: Verifies `Authorization: Bearer <token>` using `JWT_SECRET` and sets `req.user = { id, role }`.
4. `authorize(...roles)`: Checks `req.user.role` against allowed roles and returns `403` on mismatch.
5. `validateParcel`: Validates `originHubId`, `destinationCity`, `weightKg`, and `serviceType` before any database call.
6. `notFoundHandler`: Returns structured `404` JSON for unmatched routes.
7. `errorHandler`: Registered last; maps common Mongoose/JWT/JSON errors to structured `{ success: false, message }` responses without exposing stack traces.

### Environment Setup & Starting the Backend
1. Copy `backend/.env.example` to `backend/.env` and configure:
   - `PORT=5000`
   - `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel`
   - `JWT_SECRET=your_secret_key`
   - `JWT_EXPIRES_IN=1h`
2. Ensure local MongoDB is running, then run inside `backend/`:
   - `npm install`
   - `node server.js` (or `npx nodemon server.js`)

### Testing with Postman / Thunder Client
1. `POST http://localhost:5000/api/v1/auth/register` with JSON `{ "name", "email", "password", "phone" }`.
2. `POST http://localhost:5000/api/v1/auth/login` to obtain the JWT `token`.
3. Add header `Authorization: Bearer <token>` on protected requests (`/api/v1/parcels`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`, `/api/v1/parcels/:id/status`, `/api/v1/hubs/:id`).
4. To test agent-only endpoints, promote a registered user's `role` field from `customer` to `agent` directly in MongoDB Compass, then log in again to get an `agent` JWT.

### Richardson Maturity Model
**Level 2 (HTTP Verbs and Status Codes)**

This API reaches Level 2 because it uses dedicated resource URIs (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) with appropriate HTTP methods (`GET`, `POST`, `PATCH`) and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
It does not reach Level 3 because responses return JSON resource representations without HATEOAS hypermedia links describing follow-up actions.

## Task 4 — MongoDB + Mongoose Schema Design, Validation and Business Rules

### Mongoose Schemas

1. **Customer (`backend/models/Customer.js`)**
   - `name`: `String`, required
   - `email`: `String`, required, unique, lowercase
   - `password`: `String`, required, `select: false` (explicitly selected via `.select('+password')` only during login)
   - `phone`: `String`
   - `role`: `String`, enum `['customer', 'agent', 'admin']`, default `'customer'`
   - `timestamps: true` (`createdAt`, `updatedAt`)

2. **Hub (`backend/models/Hub.js`)**
   - `name`: `String`, required
   - `city`: `String`, required
   - `pincode`: `String`, required, 6-digit regex `/^\d{6}$/`
   - `isOperational`: `Boolean`, default `true`
   - `timestamps: true`

3. **Parcel (`backend/models/Parcel.js`)**
   - `trackingId`: `String`, required, unique
   - `customerId`: `ObjectId`, ref `'Customer'`, required
   - `originHubId`: `ObjectId`, ref `'Hub'`, required
   - `destinationCity`: `String`, required
   - `weightKg`: `Number`, required, `min: 0.1`, `max: 30`
   - `serviceType`: `String`, enum `['standard', 'express']`, default `'standard'`
   - `charge`: `Number`, `min: 0`
   - `status`: `String`, enum `['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled']`, default `'booked'`
   - `timestamps: true`

### Compound Index
- `Parcel` defines `{ customerId: 1, createdAt: -1 }`.
- This speeds up `GET /api/v1/parcels/my`, which filters by `customerId` and sorts newest parcels first (`createdAt: -1`), avoiding in-memory collection scans and redundant single-field indexes on `customerId`.

### Hub Seed Instructions
Run the idempotent seed script inside `backend/`:
```bash
npm run seed
```
This connects via `MONGO_URI` and inserts three hubs (`Anand Central Hub` - active, `Ahmedabad Express Hub` - active, `Surat South Hub` - `isOperational: false`) without duplicating hubs on re-runs or deleting customer/parcel records.
To verify in **MongoDB Compass**: open `mongodb://127.0.0.1:27017`, expand database `swiftparcel`, open collection `hubs`, and confirm 3 documents exist with 6-digit `pincode` values and `Surat South Hub` having `isOperational: false`.

### Business Rules
- **Origin Hub Validation (`POST /api/v1/parcels`)**: Verifies `originHubId` exists and has `isOperational: true`; returns HTTP `400` if missing or inactive.
- **Server-Side Charge Formula**:
  - Standard: `50 + (20 × weightKg)`
  - Express: `(50 + (20 × weightKg)) × 1.5`
  - Final charge is rounded with `Math.round()`. Any client-supplied `charge` is ignored.
- **Tracking ID Generation**: Generated server-side as `SP` + timestamp (`Date.now()`) + 4 random digits (`crypto.randomInt(1000, 10000)`), with duplicate-key collision retry handling.
- **Parcel Status Progression (`PATCH /api/v1/parcels/:id/status`)**: Uses `FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered']`. An agent may advance only by one step (`requestedIndex === currentIndex + 1`); backward, skipped, `delivered`, and `cancelled` transitions return HTTP `400`.
- **My Parcels (`GET /api/v1/parcels/my`)**: Filters by `customerId: req.user.id`, sorts `{ createdAt: -1 }`, and uses `.populate('originHubId', 'name city')`.

### Mongoose Error Handling
- `ValidationError` → HTTP `400` with `{ success: false, message: "Validation failed.", errors: [...] }`
- MongoDB duplicate key (`code: 11000`) → HTTP `409` with field-specific message (e.g. `"Email already exists."` or `"Tracking ID already exists."`)
- `CastError` → HTTP `400` with `{ success: false, message: "Invalid MongoDB ID supplied." }`

**Actual Database Validation Error Example** (`POST /api/v1/parcels` with `weightKg: 35`):
```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    "Weight cannot exceed 30 kg"
  ]
}
```

## Task 5 — Caching, Event-Driven Asynchronous Processing and Scaling Analysis

### In-Memory Caching (`node-cache`)
- **Cache Setup (`backend/config/cache.js`)**: Shared `NodeCache` instance configured with `stdTTL: 60` (60-second automatic expiration).
- **Cache Key**: `hubs:all` for `GET /api/v1/hubs`.
- **MISS / HIT Flow**:
  - On cache miss, `GET /api/v1/hubs` queries MongoDB, stores the hub list in `cache` for 60 seconds, and sets response header `X-Cache: MISS`.
  - On cache hit, `GET /api/v1/hubs` skips MongoDB completely, returns the cached list, and sets response header `X-Cache: HIT`.
- **Cache Invalidation (`PATCH /api/v1/hubs/:id`)**: Agent-only toggle updates `isOperational` in MongoDB first and calls `cache.del('hubs:all')` only after a successful save (never on failure). The next `GET /api/v1/hubs` returns `X-Cache: MISS` with updated hub data.

### Cache Performance Evidence (`GET /api/v1/hubs`)
Measured from live server `requestLogger` timings across 6 requests (`PATCH /api/v1/hubs/:id` executed before requests 4 and 6 to produce genuine cache misses):

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | 8.55 ms |
| 2 | HIT | 1.47 ms |
| 3 | HIT | 0.51 ms |
| 4 | MISS | 3.00 ms |
| 5 | HIT | 0.90 ms |
| 6 | MISS | 2.04 ms |
| Average MISS | — | 4.53 ms |
| Average HIT | — | 0.96 ms |

*(To record Postman/Thunder Client GUI round-trip screenshots: send 3 requests to `GET http://localhost:5000/api/v1/hubs`, run `PATCH /api/v1/hubs/:id` with an agent token before requests 4 and 6, and inspect the `X-Cache` header and Postman time badge.)*

**Interpretation**: The average `HIT` response time (`0.96 ms`) is nearly 4.7× faster than the average `MISS` response time (`4.53 ms`) because cached requests read directly from RAM and bypass MongoDB query execution.

### Event-Driven Asynchronous Processing (`EventEmitter`)
- **Shared Emitter (`backend/events/parcelEvents.js`)**: Exports a single shared `ParcelEvents` instance extending Node.js `EventEmitter`.
- **Notification Listener (`backend/listeners/notificationListener.js`)**: Registered once at startup in `backend/server.js` via `require('./listeners/notificationListener')`. Listens for `parcel-booked` (`{ trackingId, destinationCity, email }`), logs `[NOTIFY] start`, waits 2 seconds to simulate sending an SMS, and logs `[NOTIFY] done` inside a `try/catch` block so listener errors never crash Express.
- **Non-Blocking Booking (`POST /api/v1/parcels`)**: Emits `parcel-booked` only after the parcel saves to MongoDB and sends HTTP `201` immediately without awaiting the 2-second simulation.

**Actual Captured Console Evidence**:
```text
[NOTIFY] start | 2026-12-08T09:31:31.394Z | trackingId=SP17967222913812943 | destination=Ahmedabad | email=t5_cust@swiftparcel.test
[POST] [/api/v1/parcels] [201] [24.22 ms]
[NOTIFY] done | 2026-12-08T09:31:33.396Z | trackingId=SP17967222913812943 | SMS sent to t5_cust@swiftparcel.test
```

### Scaling Analysis — Three Backend Instances
If three SwiftParcel backend instances run behind a load balancer, each process has its own isolated `node-cache`, so an agent updating a hub on Instance A only invalidates Instance A's memory while Instances B and C continue serving stale hub data until TTL expiry. Similarly, an in-process `EventEmitter` only exists inside the single Node.js process that emitted the event, meaning notifications are not distributed across instances and are lost if that process crashes before the 2-second task finishes. To scale horizontally with stateless service design, backend instances should not depend on local process memory for shared state or background work: replace `node-cache` with a shared **Redis** cache and replace in-process `EventEmitter` with a durable message broker such as **RabbitMQ** or **Kafka**.

## Separate Agent Registration, Login & Dashboard

### Agent Authentication Endpoints
- `POST /api/v1/auth/agent/register` (Public): Registers a delivery agent with `name`, `email`, `phone`, `password`, `confirmPassword`, and optional `agentId` (auto-generated as `AGT-...` if left blank). Always assigns `role: "agent"` on the server, checks duplicate email and `agentId` (`409`), and hashes passwords with `bcrypt`.
- `POST /api/v1/auth/agent/login` (Public): Authenticates an agent by email and password, rejects customer accounts with HTTP `403`, and issues a 1-hour JWT `{ id, role: "agent" }`.
- `GET /api/v1/parcels` (Agent only — `authGuard`, `authorize('agent')`): Lists all parcels newest first (with optional `?trackingId=` filter) and safe customer/origin-hub details for the Agent Dashboard.

### Using Agent Registration & Login in the UI
1. Open `http://localhost:5173/` and select the **Agent** tab at the top of the sign-in card.
2. Click **"New agent? Register Agent Account"** and enter Full Name, Phone Number, optional Agent ID (leave blank to auto-generate), Email, Password, and Confirm Password.
3. Submit to create the agent account, then sign in on the **Agent** tab with your registered email and password.
4. You will be redirected to `/agent` (**Agent Panel**), where you can view all parcels, search by Tracking ID, advance parcel status step-by-step (`booked` → `in-transit` → `out-for-delivery` → `delivered`), and toggle courier hub availability.