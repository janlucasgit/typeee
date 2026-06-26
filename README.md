# typeee ⌨️

A typing speed test with per-finger analysis. Measure your WPM, accuracy, and
get a keyboard heatmap showing which fingers and keys slow you down — plus tips
to improve.

## Features

- Live WPM / accuracy / timer while typing
- Net & raw WPM, accuracy, character + error counts
- Optional accounts (anonymous typing also works)
- Per-finger and per-key analysis aggregated across all your tests
- Keyboard heatmap (green = accurate, red = error-prone)
- Rule-based improvement tips
- PostgreSQL backend, plain Express + vanilla JS frontend

## Tech stack

- **Backend:** Node.js, Express
- **Database:** PostgreSQL (`pg`)
- **Auth:** JWT in an httpOnly cookie, bcrypt password hashing
- **Frontend:** Vanilla JS (ES modules), no build step

## Local setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set up PostgreSQL
Create a database and user, then copy the env file:
```bash
cp .env.example .env
```
Edit `.env` and set `DATABASE_URL` and a long random `JWT_SECRET`.

Example local DB setup:
```sql
CREATE DATABASE typeee;
CREATE USER typeee_user WITH PASSWORD 'changeme';
GRANT ALL PRIVILEGES ON DATABASE typeee TO typeee_user;
```

### 3. Create the tables
```bash
npm run db:init
```

### 4. Run
```bash
npm run dev      # auto-reload
# or
npm start
```
Open http://localhost:3000

## Project structure
```
typeee/
├── db/schema.sql          # SQL schema
├── src/
│   ├── server.js          # Express entry point
│   ├── db/                # pool + init script
│   ├── middleware/auth.js # JWT auth
│   ├── controllers/       # auth + test logic
│   └── routes/            # API routes
└── public/                # frontend (HTML/CSS/JS)
    └── js/
        ├── typingEngine.js  # core test logic
        ├── fingerMap.js     # key→finger mapping
        ├── heatmap.js       # keyboard heatmap
        └── app.js           # UI wiring
```

## Hosting

Works on any host that runs Node + PostgreSQL (Render, Railway, Fly.io, etc.):

1. Provision a PostgreSQL database (most hosts offer one-click).
2. Set environment variables: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production`.
3. Run `npm run db:init` once (or as a release command).
4. Start command: `npm start`.

In production the DB connection uses SSL automatically (`NODE_ENV=production`).

## License
MIT
