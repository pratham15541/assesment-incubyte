# Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with a Test-Driven Development (TDD) workflow. Users can register, log in, browse and search upcoming events, book tickets, and manage/cancel their bookings. Admin users can create, update, delete events, and add seats.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Backend** | Node.js, TypeScript, Express |
| **Database & ORM** | PostgreSQL (Docker), Prisma |
| **Authentication** | JWT (`jsonwebtoken`) + `bcrypt` |
| **Validation** | Zod |
| **API Documentation** | Swagger / OpenAPI (`swagger-jsdoc` + `swagger-ui-express`) |
| **Logging** | Pino (`pino` + `pino-http`) |
| **Frontend** | React (Vite), TypeScript, Tailwind CSS |
| **Routing & State** | React Router (`react-router-dom`), TanStack Query (`@tanstack/react-query`) |
| **Testing** | Vitest, Supertest, React Testing Library |
| **Infrastructure** | Docker Compose, GitHub Actions |

---

## Project Structure

```text
.
├── backend/                  # Express + TypeScript + Prisma REST API
│   ├── prisma/               # Prisma schema and database migrations
│   ├── src/
│   │   ├── config/           # Logger (Pino) and Swagger/OpenAPI config
│   │   ├── app.ts            # Express application setup
│   │   └── server.ts         # HTTP server entry point
│   └── tests/                # Vitest + Supertest tests
├── frontend/                 # React + Vite + Tailwind CSS SPA
│   ├── src/                  # Components, pages, router, and query client
│   └── tests/                # Vitest + React Testing Library tests
├── prompts/                  # Raw exported AI conversation logs
├── .github/workflows/ci.yml  # GitHub Actions CI pipeline
├── docker-compose.yml        # PostgreSQL 16 container setup
└── .env.example              # Environment variable template
```

---

## Local Setup & Running

### Prerequisites
- Node.js 22+
- Docker & Docker Compose

### 1. Start PostgreSQL
```bash
docker compose up -d
```

### 2. Backend Setup
```bash
cd backend
cp ../.env.example .env   # Adjust secrets if needed
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```
- API runs at `http://localhost:4000`
- Swagger UI is available at `http://localhost:4000/api-docs`
- Health check: `GET http://localhost:4000/health`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- Frontend runs at `http://localhost:5173`

---

## Running Tests

### Backend (Vitest + Supertest)
```bash
cd backend
npm test
```

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
```

### Current Test Status
- **Backend** (`4 test files passed, 22 tests passed`):
  - `tests/health.test.ts` — 1 passed
  - `tests/auth.test.ts` — 8 passed (register, login, refresh token rotation, logout revocation, `/api/auth/me`)
  - `tests/events.test.ts` — 7 passed (admin CRUD, duplicate `eventCode` rejection, search filters, `add-seats`)
  - `tests/bookings.test.ts` — 6 passed (atomic ticket booking, seat/past-event validation, owner-only pre-event cancellation)
- **Frontend** (`1 test file passed, 3 tests passed`):
  - `tests/App.test.tsx` — 3 passed (unauthenticated redirect, event listing + sold-out state + booking modal total calculation, and `My Bookings` cancellation button visibility)

---

## Screenshots

_Screenshots of the completed application will be added here._
![landing_page](images/landing_page.png)
![booking_cancel](images/booking_cancel.png)
![manage_event](images/manage_event.png)

https://github.com/user-attachments/assets/72cdd325-c9e4-409e-9727-03d1229bc341


---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used inside the workspace for architecture scaffolding, TDD test/implementation generation, and code review.

### How I Used AI (and My Role)
1. **Architecture & Tech Stack Decisions**: I specified the full-stack architecture (Express + TypeScript + Prisma + PostgreSQL in Docker, JWT access + refresh tokens, Zod, Pino, Swagger, React + Vite + Tailwind + TanStack Query + React Router) and used AI to scaffold the monorepo, `AGENT.md`, `docker-compose.yml`, and GitHub Actions CI.
2. **Database & Authentication**: I directed the dual-token JWT strategy (short-lived access token + persisted, rotatable refresh token) and reviewed the generated Prisma `RefreshToken` schema, `bcrypt` hashing, and auth integration tests (`tests/auth.test.ts`).
3. **Events, Bookings & Business Rules (TDD)**: Following Red-Green-Refactor, AI generated Supertest integration tests first and then implemented the Zod schemas, controllers, routes, and Prisma `$transaction` services for events and bookings. I audited the business rules (unique `eventCode`, whole-number ticket validation, past-event rejection, atomic seat decrement, and double-cancel protection) and requested additional edge-case tests and concurrency-safe cancellation updates.
4. **Frontend UI/UX & Integration**: I directed the visual system (white/charcoal/emerald/violet palette, reduced-motion support, and interactive spotlight cards) and used AI to build the auto-refreshing JWT fetch client, `AppShell`, Events search/filter dashboard, booking modal, `My Bookings` cancellation flow, Admin event management console, and React Testing Library tests (`tests/App.test.tsx`).
5. **Repository Hygiene & Verification**: I configured the global monorepo `.gitignore` and verified TypeScript compilation (`npm run build`) and all test suites (`npm test`) across both `backend/` and `frontend/`.

### Reflection on Workflow Impact
Treating AI as a pair programmer under strict TDD and explicit business-rule audits kept development fast without sacrificing correctness. Writing failing integration tests before implementation caught routing and schema details early, and reviewing concurrency edge cases (like atomic seat decrements and double-cancel protection) ensured production-grade transactional behavior.

Raw AI session logs are preserved unedited in the `prompts/` directory.
