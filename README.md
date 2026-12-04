# Voting UI — Advanced College Demo

A full-stack demonstration project built with React, Node.js, Express and SQLite.

## Features
- User registration and login
- Candidate listing and one-vote-per-account enforcement
- Vote confirmation
- Results dashboard
- Admin-only candidate management and election open/close controls
- Password hashing, JWT authentication, role checks, Helmet and rate limiting

> **Important:** This is an educational prototype. It is not suitable for public elections or handling real voter identities. A real election system needs independent security audits, privacy/secret-ballot design, legal compliance, accessibility testing and robust operational controls.

## Requirements
- Node.js 20 or newer
- npm
- VS Code (recommended)

## 1. Backend setup
Open a terminal in the `server` folder:

```bash
cd server
npm install
```

Copy `.env.example` to `.env` and change the JWT secret and admin password.

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Create the database and initial demo admin/candidates:
```bash
npm run seed
```

Start the API:
```bash
npm run dev
```

The API runs at `http://localhost:5000`.

Demo admin credentials are the values in `.env`:
- Email: `ADMIN_EMAIL`
- Password: `ADMIN_PASSWORD`

## 2. Frontend setup
Open a second terminal in the project root:

```bash
cd client
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## 3. How to test
1. Register a normal demo account.
2. Log in and view the candidates.
3. Select a candidate and confirm your demo vote.
4. Open Results to view aggregate counts.
5. Log out and log in using the admin credentials.
6. Open Admin to add candidates or open/close the demo election.

## Project structure
```text
voting-ui-advanced/
  server/
    src/
      db.js
      middleware.js
      routes.js
      index.js
      seed.js
    .env.example
    package.json
  client/
    src/
      main.jsx
      App.jsx
      styles.css
    index.html
    package.json
    vite.config.js
```

## Main components
- `Login/Register`: creates a demo account and authenticates the user.
- `Dashboard`: shows the election state and candidate cards.
- `CandidateCard`: presents a candidate and lets an eligible user select them.
- `Vote confirmation`: asks the user to confirm before sending the vote.
- `Results`: shows aggregate vote totals and percentages.
- `Admin`: lets an administrator add candidates and change election status.
- `Auth middleware`: validates the JWT on protected API routes.
- `Admin middleware`: blocks non-admin users from admin endpoints.
- `SQLite database`: stores users, candidates, election state and vote records.

## API routes
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create a voter account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/me` | Get current account and vote status |
| GET | `/api/election` | Get election status |
| GET | `/api/candidates` | List active candidates |
| POST | `/api/votes` | Submit one vote per account |
| GET | `/api/results` | Get aggregate results |
| POST | `/api/admin/candidates` | Add a candidate (admin only) |
| PATCH | `/api/admin/election` | Open/close election (admin only) |

## Reset demo data
Stop the server, delete `server/voting-demo.db`, then run `npm run seed` again.
