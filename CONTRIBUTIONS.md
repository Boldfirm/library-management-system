# Contributions

## Author & Maintainer
- **Name:** Olajide Olufemi Balogun
- **GitHub:** [@Boldfirm](https://github.com/Boldfirm)
- **Role:** Full-Stack Engineer (Architecture, Database Modeling, Backend APIs, Frontend UI, Testing & Deployment)

---

## Contribution Log

### 1. System Architecture & Repository Structure
- Architected a full-stack TypeScript/JavaScript monorepo pairing a modular NestJS REST API (`src/` and synchronized `api/` mirror) with a React + Vite + Tailwind CSS v4 single-page application (`client/`).
- Configured global request validation (`ValidationPipe` with `whitelist: true` and `transform: true`), environment-driven CORS (`FRONTEND_URL`), and Vite development proxy routing for seamless local and cloud operation.

### 2. Database Modeling & Prisma Migrations
- Designed and migrated the relational PostgreSQL schema on Neon Serverless across 6 versioned Prisma migrations:
  - `Genre` and `Book` catalog entities with unique ISBN/slug constraints and copy inventory tracking.
  - `User` accounts with hashed passwords and `Role` (`PATRON`, `LIBRARIAN`) access levels.
  - `BorrowRequest` transactional records with `BorrowStatus` enum, snapshotted book metadata, due/return timestamps, and server-side fine storage.
  - `Space` and `Booking` models with `BookingStatus` enum to support conflict-checked study room reservations.
  - `Review` model enforcing `@@unique([userId, bookId])` for one updatable star rating and review per patron per book.
- Authored idempotent database seeding (`prisma/seed.ts`) and automatic startup space seeding (`BookingsService.onModuleInit`).

### 3. Backend REST APIs & Business Logic
- **Authentication & RBAC (`src/auth/`, `src/users/`):** Implemented JWT issuance, Passport JWT strategy, `JwtAuthGuard`, `RolesGuard`, and `@Roles(...)` decorator enforcement.
- **Catalog Management (`src/books/`, `src/genres/`):** Built paginated, searchable, genre-filtered book endpoints with review rating aggregates (`averageRating`, `totalReviews`).
- **Borrow Tracking & Fine Calculation (`src/borrow-requests/`):** Implemented patron loan submission, staff status transitions (`/borrow-requests/:id`, `/admin/borrow-requests/:id`), and the pure `calculateFine()` calculator.
- **Space Reservations (`src/bookings/`):** Implemented room listing (`GET /spaces`), time-range validation, two-sided double-booking overlap checks (`409 Conflict`), patron cancellation, and admin views.
- **Book Reviews & Ratings (`src/reviews/`):** Implemented `GET /books/:bookId/reviews`, authenticated upsert `POST /books/:bookId/reviews`, and owner/staff deletion `DELETE /reviews/:id`.

### 4. React Frontend & User Experience (`client/`)
- Built the catalog browsing experience (`HomePage`, debounced `SearchBar`, `GenreFilter`, `BookGrid`, `BookCard`, `BookDetail`) with Tailwind CSS v4 styling.
- Implemented persistent JWT auth state (`AuthContext`), protected routes (`ProtectedRoute`), and `ReadingListContext` with `useReducer` + automatic guest-to-account list merging on login.
- Connected patron workflows for submitting borrow requests, tracking loan fines, booking study rooms with live `409` conflict handling, submitting/deleting star-rated book reviews, and operating the Librarian Admin Dashboard (`AdminPage`).

### 5. Automated Testing & Deployment Readiness
- Wrote Jest unit test suites for `calculateFine`, `BookingsService` (open slot vs. `409 Conflict`), and `BorrowRequestsService` (metadata snapshotting & overdue fine calculation).
- Built Supertest end-to-end integration tests (`test/books.e2e-spec.ts` and `api/test/books.e2e-spec.ts`) verifying `401` auth guards, `403` vs. `200`/`201` RBAC, and `201` vs. `409` booking conflicts.
- Created production SPA routing rules (`client/vercel.json`, `client/public/_redirects`), comprehensive Postman collection (`docs/postman_collection.json`), `README.md`, and `DEPLOYMENT.md`.
