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