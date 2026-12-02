# Sovereign Library Management System

A full-stack Library Management System built with **NestJS**, **Prisma ORM**, **PostgreSQL (Neon)**, **React 19**, **Vite**, and **Tailwind CSS v4**. Designed across a 6-week capstone arc from relational modeling and JWT RBAC APIs through transactional borrow tracking, double-booking-safe space reservations, reader reviews & star ratings, automated tests, and cloud deployment readiness.

---

## Live Deployment & Screenshots

> Update these placeholders once your cloud deployments are live.

- **Frontend URL:** `https://<your-frontend-app>.vercel.app`
- **Backend API URL:** `https://<your-backend-api>.onrender.com`

### Screenshots

| View | Preview |
| --- | --- |
| Book Catalog & Ratings | _Add screenshot (`docs/screenshots/catalog.png`)_ |
| Book Detail & Reader Reviews | _Add screenshot (`docs/screenshots/book-detail-reviews.png`)_ |
| Reading List & Borrow Tracking | _Add screenshot (`docs/screenshots/reading-list.png`)_ |
| Space Booking & Conflict Protection | _Add screenshot (`docs/screenshots/space-booking.png`)_ |
| Librarian Admin Dashboard | _Add screenshot (`docs/screenshots/admin-dashboard.png`)_ |

---

## Core Features

- **Book Catalog & Filtering:** Debounced live search by title/author, genre filter, alphabetical sorting, availability indicators, and rating badges.
- **Book Reviews & Star Ratings (Capstone Feature):** One review per patron per book (`@@unique([userId, bookId])`), upsert API (`POST /books/:bookId/reviews`), live average rating & review count aggregation, interactive 1–5 star rating selector, and owner/staff deletion (`DELETE /reviews/:id`).
- **Authentication & RBAC:** JWT authentication (`/auth/register`, `/auth/login`, `/auth/profile`) with bcrypt password hashing and `PATRON` / `LIBRARIAN` role guards.
- **Reading List with Guest-to-Account Merge:** `useReducer` + `localStorage` persistence (`reading_list_guest` / `reading_list_<user>`) that automatically merges guest saved books into the authenticated patron's list on login.
- **Borrow Request Lifecycle & Fine Calculator:** Submit borrow requests (`POST /borrow-requests`), snapshot book metadata, track loan statuses (`REQUESTED`, `APPROVED`, `BORROWED`, `RETURNED`, `OVERDUE`, `CANCELLED`), and compute overdue fines server-side via a pure unit-tested `calculateFine()` helper.
- **Study Space Booking with Double-Booking Prevention:** Load study rooms (`GET /spaces`), validate time ranges, prevent overlapping confirmed reservations with a two-sided overlap check returning `409 Conflict`, and allow booking cancellation.
- **Librarian Admin Dashboard (`/admin`):** Role-protected portal for staff to approve/borrow/return/cancel borrow requests with live fine calculations and monitor all space bookings.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Backend** | NestJS 12, TypeScript, Passport JWT, `class-validator`, `class-transformer`, `bcrypt` |
| **Database & ORM** | PostgreSQL (Neon Serverless), Prisma ORM 5 |
| **Frontend** | React 19, React Router v7, Vite 8, Tailwind CSS v4, Axios |
| **Testing** | Jest, ts-jest, `@nestjs/testing`, Supertest |
| **API Tooling** | Postman Collection (`docs/postman_collection.json`) |

---

## Folder Structure

```text
library-backend/
├── src/                        # Active NestJS backend application
│   ├── auth/                   # JWT auth, Passport strategy, RolesGuard
│   ├── books/                  # Book catalog CRUD + rating aggregates
│   ├── genres/                 # Genre CRUD
│   ├── reviews/                # Book reviews & star ratings module
│   ├── borrow-requests/        # Borrow tracking & pure fine-calculator
│   ├── bookings/               # Study spaces & conflict-checked bookings
│   ├── users/                  # User profile endpoints
│   └── prisma/                 # PrismaService module
├── prisma/                     # Prisma schema, migrations, and seed script
├── api/                        # Synchronized grading mirror of backend + Prisma + tests
├── client/                     # React + Vite + Tailwind CSS v4 frontend
│   ├── public/_redirects       # Netlify SPA routing fallback
│   ├── vercel.json             # Vercel SPA routing rewrites
│   └── src/
│       ├── components/         # Navbar, ProtectedRoute, BookCard, BookGrid, GenreFilter, SearchBar
│       ├── context/            # AuthContext, ReadingListContext
│       └── pages/              # HomePage, BookDetail, ReadingListPage, SpaceBookingPage, AdminPage, LoginPage, RegisterPage
├── test/                       # Supertest E2E test suites
├── docs/postman_collection.json
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 18+ and npm
- PostgreSQL database (local or Neon Serverless PostgreSQL)

### 2. Backend Setup
```bash
# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Set DATABASE_URL, JWT_SECRET, PORT (default 3000), and FRONTEND_URL

# Run Prisma migrations & generate client
npx prisma migrate deploy
npx prisma generate

# Optional: seed initial genres, books, users, sample review, and study spaces
npx prisma db seed

# Start NestJS API server (http://127.0.0.1:3000)
npm run start:dev
```

### 3. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
# Set VITE_API_URL=http://127.0.0.1:3000 (or leave empty to use Vite dev proxy)

# Start Vite dev server (http://127.0.0.1:3001)
npm run dev -- --host 127.0.0.1 --port 3001
```

### 4. Running Tests & Production Builds
```bash
# Backend unit tests (fine calculator, bookings service, borrow-requests service)
npm test

# Supertest E2E tests (RBAC, 401 auth guards, 409 booking conflict checks)
npm run test:e2e

# Production builds
npm run build
npm run build --prefix client
```

---

## Schema Design Notes

- **Normalized Genres:** `Book` references `Genre` via `genreId` foreign key to prevent update anomalies and enforce consistent slugs.
- **Unique Patron Reviews:** `Review` enforces `@@unique([userId, bookId])` so each patron maintains one updatable rating and review per book.
- **Snapshotted Borrow Records:** `BorrowRequest` stores `bookTitle` and `bookAuthor` at request creation to preserve historical loan audit trails.

For cloud hosting instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md). For contributor history, see [CONTRIBUTIONS.md](./CONTRIBUTIONS.md).
