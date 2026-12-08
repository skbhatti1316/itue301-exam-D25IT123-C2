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
| After lazy loading | 272.56 kB (gzip: 86.11 kB) |

- Separate `AgentPanel` chunk: `dist/assets/AgentPanel-CMB3lXrP.js` (`0.66 kB`, gzip: `0.34 kB`)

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