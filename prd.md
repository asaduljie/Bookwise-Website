# Product Requirement Document (PRD)
## BookWise - University Library Management System

---

## 1. Introduction & Project Overview
**BookWise** is a production-grade university library management platform designed to streamline book borrowing, inventory control, book reviews, and system-wide analytics. 

The application is structured into two main interfaces:
*   **Customer-Facing Application (Root):** For students (Users) to explore catalogs, view personalized recommendations, request books, submit reviews, and track their borrows.
*   **Admin Dashboard:** For librarians (Admins) to approve borrow requests, manage book inventory, configure fine rules, run automated reminders, review user/admin requests, and export reports.

---

## 2. User Roles & Access Control
User authorization is determined by the `role` and `status` fields in the `users` table:

| Role | Privileges |
| :--- | :--- |
| **USER (Student)** | Register an account, browse catalog, request book borrows, check pending requests/history, submit reviews (if eligible), and submit an admin promotion request. |
| **ADMIN (Librarian)** | Access the Admin Dashboard, approve/reject borrow requests, manage users, CRUD books, manage system configurations, monitor analytics, trigger reminder emails, and export data. |

Mahasiswa accounts also go through a verification state (`status` column):
*   **PENDING:** Newly registered accounts waiting for admin verification.
*   **APPROVED:** Verified accounts with full borrowing access.
*   **REJECTED:** Disapproved accounts with restricted borrowing access.

---

## 3. Technology Stack & Core Integrations

### 3.1. Frontend & UI
*   **Next.js 15 (App Router):** Leverages Server Components for SSR/ISR and Client Components for TanStack Query interaction.
*   **Tailwind CSS & Shadcn/ui:** Rich Dark Mode design with smooth micro-animations.
*   **TanStack Query (React Query):** Client-side state synchronization and data caching.
*   **React Hook Form & Zod:** Client and server validation schemas.

### 3.2. Backend & Database
*   **Next.js API Routes:** Protected endpoints for client-server communication.
*   **NextAuth.js:** Credentials-based authentication (Email & Password).
*   **MySQL & Drizzle ORM:** Relational database with a type-safe schema. Drizzle Kit handles database migrations.
*   **Upstash Redis:** Caching and IP-based rate limiting via `@upstash/ratelimit`.

### 3.3. Third-Party Integrations
*   **ImageKit:** Cloud-based image storage and optimization for book covers and student card uploads.
*   **Brevo (Sendinblue) & Resend:** Dual-provider email delivery system. Brevo is the primary API client; Resend is the fallback if Brevo fails.
*   **Upstash QStash:** Handles background jobs and background workflows (e.g. onboarding queues).

---

## 4. Implemented Functional Features

```mermaid
graph TD
    A[BookWise Platform] --> B[Authentication & Onboarding]
    A --> C[Catalog & Recommendation]
    A --> D[Borrowing & Return Lifecycle]
    A --> E[Rating & Review System]
    A --> F[Admin Portal & Business Insights]
    A --> G[System Configuration]
```

### 4.1. Authentication & Security
*   **Sign-Up (`/sign-up`):** Collects Full Name, Email, University ID (validated positive integer up to 8 digits), and Password. Passwords are encrypted using a 16-byte random salt + SHA256.
*   **Sign-In (`/sign-in`):** Secure credentials login integrated with NextAuth.
*   **Rate Limiting:** Protects sign-up, sign-in, and health endpoints using Upstash Redis rate limiting. Exceeding limits redirects the IP to `/too-fast`.
*   **Onboarding Workflow:** Signup triggers an automated Upstash workflow in production/enabled environments:
    *   Sends a welcome email immediately.
    *   Waits 3 days (`sleep`), then checks `lastActivityDate` in database.
    *   Sends a re-engagement email ("Are you still there?") if inactive, or a retention email ("Welcome back!") if active.
    *   Repeats check and follow-ups every 30 days.

### 4.2. Catalog Explorer & Recommendations
*   **Hero Section:** Highlights the latest added book dynamically on the homepage.
*   **Search & Filters:** Real-time searching by title, author, and filtering by genre on the `/all-books` page.
*   **Personalized Recommendations:**
    *   Checks the student's borrowed books with status `RETURNED`.
    *   Suggests books with matching genres/authors that the user has not borrowed yet.
    *   Falls back to top-rated active books if there is no borrowing history.
*   **Book Details (`/books/[id]`):** Displays description, publication year, publisher, language, pages, ISBN, and embed video trailer (`videoUrl`).

### 4.3. Borrowing & Return Lifecycle
*   **Borrow Request:** User requests a book; this creates a `PENDING` record in `borrow_records`. Copies are not decremented yet.
*   **Admin Approval:** Librarian approves via the Admin panel. Status transitions to `BORROWED`, the book's `availableCopies` decrements by 1, and the `dueDate` is set to 7 days from approval (set to end-of-day 23:59:59).
*   **Book Return:** Librarian processes the return. Status becomes `RETURNED`, `availableCopies` increments by 1, and `returnDate` is updated.
*   **Fine Calculation:** If `returnDate` exceeds `dueDate`, a fine is calculated based on days overdue multiplied by the configured fee (default $1.00/day). Overdue fine updates can be triggered via `/api/admin/update-overdue-fines`.

### 4.4. Review & Rating System
*   **Eligibility Rules:** To review a book:
    1.  User must have borrowed and returned the book (`status = 'RETURNED'`).
    2.  User must not currently have the book borrowed (`status = 'BORROWED'`).
    3.  User must not have reviewed this book previously (max 1 review per user-book pair).
*   **Review Submission:** Eligible users submit ratings (1-5 stars) and comments. Under the book details, reviews are listed showing author name, rating, comment, and date.
*   **Edit & Delete:** API endpoints support editing (`PUT /api/reviews/edit/[reviewId]`) and deleting (`DELETE /api/reviews/delete/[reviewId]`) reviews.

### 4.5. Admin Promotion Requests
*   Mahasiswa can request admin role upgrade by submitting a request with `requestReason`.
*   Users are blocked from creating a new request if they already have one `PENDING`.
*   Librarians approve (promotes user to `ADMIN`) or reject (records `rejectionReason`) the request.

### 4.6. Admin Dashboard, Analytics, & Reminders
*   **Overview Stats:** Total users, approved/pending/admin user counts, book count details (total/available copies, active/inactive counts), and borrow statistics.
*   **Business Insights (`/admin/business-insights`):** Displays borrowing trends over 30 days, popular books/genres, user activity rankings, and overdue books list.
*   **Data Export:** Allows librarians to export Books, Users, Borrows, and Analytics records to **CSV** or **JSON** format.
*   **automated Reminders:** Endpoint queries books that are due soon (<= 2 days) or overdue and triggers notification emails.

### 4.7. Dynamic System Configuration
*   Admin can update runtime parameters (such as the daily fine rate: `daily_fine_amount`) stored in the `system_config` table without redeploying code.

### 4.8. Health Status & Diagnostics (`/api-status` & `/api/status/*`)
*   Provides diagnostic monitoring checking `/api/status/health` for:
    *   API Server: Status, uptime, and memory usage.
    *   Database: Connectivity test executing `SELECT 1 as test`.
    *   Redis, Email Provider API, File Storage, and External APIS.

---

## 5. Verified Application Routes (Sitemap for Testing)
To prevent `404 Not Found` or `Blocked` errors during automated testing (e.g. Testprite), crawler bots must only target the following verified active routes:

### 5.1. Guest-Accessible Routes
*   `/sign-in` - Login Page
*   `/sign-up` - Registration Page
*   `/too-fast` - Rate-limit blocker page

### 5.2. Authenticated User Routes (Require User Login Session)
*   `/` - Student Homepage
*   `/all-books` - Book catalog listings and filters
*   `/books/[id]` - Book detail display, trailer playback, and reviews list
*   `/my-profile` - Student profile dashboard (tabs: Active Borrows, Pending Requests, Borrow History)
*   `/performance` - Performance logging wrapper page
*   `/api-docs` - API documentation page (requires authenticated session)
*   `/api-status` - Application and service health monitoring status page

### 5.3. Admin-Only Routes (Require Admin Role Session)
*   `/admin` - Overview statistics dashboard
*   `/admin/books` - Book management list
*   `/admin/books/new` - Book creation form
*   `/admin/users` - Member management list
*   `/admin/book-requests` - Borrow requests approval list
*   `/admin/account-requests` - User registration approval list
*   `/admin/business-insights` - Charts page showing borrowing trends, popular genres, and overdue analysis
*   `/admin/automation` - Panel for manual recommendation caches and configs

---

## 6. Database Schema Reference

### 6.1. `users` Table
```sql
CREATE TABLE users (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  university_id INT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  university_card TEXT NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
  role ENUM('USER', 'ADMIN') DEFAULT 'USER',
  last_activity_date DATE,
  last_login DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 6.2. `books` Table
```sql
CREATE TABLE books (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  genre TEXT NOT NULL,
  rating INT NOT NULL,
  cover_url TEXT NOT NULL,
  cover_color VARCHAR(7) NOT NULL,
  description TEXT NOT NULL,
  total_copies INT NOT NULL DEFAULT 1,
  available_copies INT NOT NULL DEFAULT 0,
  video_url TEXT NOT NULL,
  summary TEXT NOT NULL,
  isbn VARCHAR(20),
  publication_year INT,
  publisher VARCHAR(255),
  language VARCHAR(50) DEFAULT 'English',
  page_count INT,
  edition VARCHAR(50),
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(36) REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 6.3. `borrow_records` Table
```sql
CREATE TABLE borrow_records (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  book_id VARCHAR(36) NOT NULL REFERENCES books(id),
  borrow_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  due_date DATE,
  return_date DATE,
  status ENUM('PENDING', 'BORROWED', 'RETURNED') DEFAULT 'BORROWED' NOT NULL,
  borrowed_by TEXT,
  returned_by TEXT,
  fine_amount DECIMAL(10,2) DEFAULT '0.00',
  notes TEXT,
  renewal_count INT DEFAULT 0 NOT NULL,
  last_reminder_sent DATETIME,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 6.4. `book_reviews` Table
```sql
CREATE TABLE book_reviews (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  book_id VARCHAR(36) NOT NULL REFERENCES books(id),
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  rating INT NOT NULL,
  comment TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 6.5. `admin_requests` Table
```sql
CREATE TABLE admin_requests (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id),
  request_reason TEXT NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING' NOT NULL,
  reviewed_by VARCHAR(36) REFERENCES users(id),
  reviewed_at DATETIME,
  rejection_reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 6.6. `system_config` Table
```sql
CREATE TABLE system_config (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  key VARCHAR(100) NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 7. API Endpoints
All API endpoints require NextAuth sessions (cookies) except authentication/public routes:

### 7.1. Authentication
*   `POST /api/auth/signin` - User sign-in (Credentials)
*   `POST /api/auth/signout` - User sign-out

### 7.2. Media Storage
*   `POST /api/auth/imagekit` - Fetch transient authentication tokens for ImageKit uploads

### 7.3. Reviews & Ratings
*   `GET /api/reviews/[bookId]` - Fetch reviews list for a book
*   `POST /api/reviews/[bookId]` - Create review for a book (Requires session)
*   `PUT /api/reviews/edit/[reviewId]` - Update review (Requires session)
*   `DELETE /api/reviews/delete/[reviewId]` - Remove review (Requires session)
*   `GET /api/reviews/eligibility/[bookId]` - Fetch user review eligibility status

### 7.4. Workflows & Onboarding
*   `POST /api/workflows/onboarding` - Automated onboarding engine handler

### 7.5. Admin Utilities (Admins Only)
*   `POST /api/admin/export/books` - Trigger books CSV/JSON download
*   `POST /api/admin/export/users` - Trigger users CSV/JSON download
*   `POST /api/admin/export/borrows` - Trigger borrows CSV/JSON download
*   `POST /api/admin/export/borrows-range` - Trigger date-range borrows CSV/JSON download
*   `POST /api/admin/export/analytics` - Trigger analytics summary CSV/JSON download
*   `GET /api/admin/fine-config` - Retrieve current dynamic fine configuration
*   `POST /api/admin/fine-config` - Modify dynamic fine configuration
*   `POST /api/admin/update-overdue-fines` - Recalculate and set overdue fines
*   `POST /api/admin/send-due-soon-reminders` - Send emails for borrows due soon (<= 2 days)
*   `POST /api/admin/send-overdue-reminders` - Send emails for overdue borrows

### 7.6. System Status
*   `GET /api/status/health` - Live system health checks and status report
