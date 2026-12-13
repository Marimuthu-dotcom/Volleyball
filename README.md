# Location-Based Volleyball Attendance and Monitoring System (CourtPulse)

A full-stack, JavaScript-only sports attendance and ground monitoring platform built with React, Vite, Tailwind CSS v4, Express.js, MySQL, Socket.IO, Recharts, and Leaflet (OpenStreetMap).

## Project Overview

Players record arrivals at the volleyball ground using fresh, user-initiated GPS verification against an Admin-configured geofence (default 50 meters). The platform supports multiple arrival/departure sessions per day, explicit manual departure confirmation (allowed from outside the geofence), automated backend session expiry that keeps actual manual departure distinct from system closure, dual Admin + Player permissions on a single account, real-time Socket.IO dashboard updates, analytics, CSV/Excel exports, and full audit logging.

## Technology Stack

- **Frontend (`Frontend/`)**: React 19 (JavaScript `.jsx` / `.js`), Vite, Tailwind CSS v4, React Router, Axios, Recharts, Socket.IO Client, Leaflet + OpenStreetMap, Lucide React, SheetJS (`xlsx`).
- **Backend (`Backend/`)**: Node.js, Express.js (JavaScript `.js`), MySQL (`mysql2/promise`), Socket.IO, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`.

## Folder Structure

```text
├── Frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── constants/
│       ├── context/
│       ├── layouts/
│       ├── pages/
│       ├── routes/
│       ├── services/
│       ├── styles/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
├── Backend/
│   ├── config/
│   ├── controllers/
│   ├── database/
│   │   ├── schema.sql
│   │   └── queries.sql
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   ├── package.json
│   └── server.js
├── server.js        # Integrated Express + Socket.IO + Vite server (port 3000)
└── package.json
```

## Prerequisites

- Node.js 18+
- MySQL 8.0+ (optional in preview mode; if MySQL credentials are not configured, the backend activates a server-side memory store fallback for testing)

## Environment Variable Configuration

Copy `.env.example` to `.env` (at root, and inside `Backend/` and `Frontend/` when running separately):

- `PORT` — Server port (`3000` integrated, `5000` standalone backend)
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` — MySQL connection details
- `JWT_SECRET`, `JWT_EXPIRES_IN` — Token signing configuration
- `CORS_ORIGIN` — Allowed frontend origin
- `VITE_API_BASE_URL`, `VITE_SOCKET_URL` — Backend URL for standalone Vite dev

## Database Setup Instructions

1. Create the MySQL database and tables using `Backend/database/schema.sql`:
   ```bash
   mysql -u root -p < Backend/database/schema.sql
   ```
2. Configure `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` in `.env`.
3. Inspect `Backend/database/queries.sql` for the parameterized queries used by the controllers.

## Installation & Running

### Option A: Integrated Mode (Port 3000)
```bash
npm install
npm run dev
```

### Option B: Separate Frontend & Backend
1. **Start Backend** (port 5000):
   ```bash
   cd Backend
   npm install
   cp .env.example .env
   npm start
   ```
2. **Start Frontend** (port 5173):
   ```bash
   cd Frontend
   npm install
   cp .env.example .env
   npm run dev
   ```

## API Integration Details

All Frontend requests use the centralized Axios client (`Frontend/src/services/api.js`) returning `{ success, message, data }`:
- `/api/auth/*` — Login, invite verification, invite registration, forgot/reset password, profile
- `/api/attendance/*` — GPS arrival verification, manual departure, player status, history, admin live monitor, audited session corrections
- `/api/players/*` — Roster listing, invitations, editing, soft deactivation/reactivation/removal
- `/api/analytics/*` — Overall club analytics (`today`, `7d`, `30d`), individual player analytics, personal insights
- `/api/ground`, `/api/system`, `/api/audit-logs`, `/api/notifications`, `/api/announcements`

## Known Limitations

- **Browser GPS**: Web browsers cannot continuously track GPS in the background once closed or suspended. Arrival verification relies on fresh, user-initiated `navigator.geolocation` readings.
- **Anti-Spoofing**: GPS verification checks reported browser coordinates and accuracy against the configured ground radius; it cannot cryptographically guarantee device location against OS-level GPS spoofing.
- **Real-Time Notifications**: Socket.IO delivers live notifications while the client browser is connected. Background Web Push notifications when closed are not enabled without VAPID service-worker configuration.
