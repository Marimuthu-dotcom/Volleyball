# Volleyball Attendance Backend

Express + MySQL + Socket.IO integration server for CourtPulse.

## Setup

```bash
npm install
cp .env.example .env
mysql -u root -p < database/schema.sql
npm start
```

If MySQL environment variables are not configured, the backend starts with an in-memory fallback store (`storageMode: "memory-fallback"`) so the API and Socket.IO layers remain testable.
