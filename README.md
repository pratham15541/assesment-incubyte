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
- **Backend**: `tests/health.test.ts` — 1 passed (1 test)
- **Frontend**: `tests/App.test.tsx` — 1 passed (1 test)

---

## Screenshots

_Screenshots of the completed application will be added here._

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used directly inside the workspace for architecture planning, monorepo scaffolding, configuration, and initial test setup.

### How AI Was Used
1. **Project Architecture & Documentation**: Summarized the assessment requirements and tech stack into `AGENT.md` and `README.md` so development conventions and TDD rules are documented clearly.
2. **Infrastructure & Database Setup**: Generated `docker-compose.yml` for PostgreSQL 16, `.github/workflows/ci.yml` for automated CI builds and tests, and the initial Prisma schema (`User`, `Event`, `Booking`) with its first migration.
3. **Backend & Frontend Scaffolding**: Created the Express + TypeScript + Pino + Swagger + Vitest/Supertest backend starter and scaffolded the React + Vite + Tailwind CSS + React Router + TanStack Query + React Testing Library frontend starter.
4. **Repository Hygiene**: Consolidated `.gitignore` at the monorepo root and verified both backend and frontend build and test pipelines pass.

### Reflection on Workflow Impact
Using AI significantly accelerated the initial project setup—eliminating repetitive boilerplate across Docker, Prisma, Express middleware, Vite, Tailwind, and testing configs—while keeping everything aligned with strict TypeScript and TDD tooling from the first commit. Reviewing every generated config and running builds/tests immediately after each step ensured there were no hidden setup issues before starting feature implementation.

Raw AI session logs are preserved unedited in the `prompts/` directory.
