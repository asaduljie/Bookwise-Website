/**
 * Database Schema Definition (MySQL version)
 * 
 * This file defines all database tables and their structure using Drizzle ORM for MySQL.
 * 
 * Schema Overview:
 * - users: User accounts (students, admins)
 * - books: Library book catalog
 * - borrowRecords: Book borrowing transactions
 * - bookReviews: User reviews and ratings
 * - adminRequests: Requests for admin privileges
 * - systemConfig: Dynamic system configuration (fines, limits, etc.)
 * 
 * Database: MySQL
 * ORM: Drizzle ORM
 * Naming Convention: snake_case in database, camelCase in TypeScript
 */

import {
  varchar,
  int,
  text,
  mysqlTable,
  date,
  mysqlEnum,
  datetime,
  boolean,
  decimal,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

/**
 * Users Table
 * 
 * Stores all user accounts (students and admins)
 */
export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  universityId: int("university_id").notNull().unique(),
  password: text("password").notNull(),
  universityCard: text("university_card").notNull(),
  status: mysqlEnum("status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING"),
  role: mysqlEnum("role", ["USER", "ADMIN"]).default("USER"),
  lastActivityDate: date("last_activity_date"),
  lastLogin: datetime("last_login"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/**
 * Books Table
 * 
 * Stores the library catalog with all book information
 */
export const books = mysqlTable("books", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  title: varchar("title", { length: 255 }).notNull(),
  author: varchar("author", { length: 255 }).notNull(),
  genre: text("genre").notNull(),
  rating: int("rating").notNull(),
  coverUrl: text("cover_url").notNull(),
  coverColor: varchar("cover_color", { length: 7 }).notNull(),
  description: text("description").notNull(),
  totalCopies: int("total_copies").notNull().default(1),
  availableCopies: int("available_copies").notNull().default(0),
  videoUrl: text("video_url").notNull(),
  summary: text("summary").notNull(),
  isbn: varchar("isbn", { length: 20 }),
  publicationYear: int("publication_year"),
  publisher: varchar("publisher", { length: 255 }),
  language: varchar("language", { length: 50 }).default("English"),
  pageCount: int("page_count"),
  edition: varchar("edition", { length: 50 }),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
  updatedBy: varchar("updated_by", { length: 36 }).references(() => users.id),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/**
 * Borrow Records Table
 * 
 * Tracks all book borrowing transactions and their lifecycle
 */
export const borrowRecords = mysqlTable("borrow_records", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  userId: varchar("user_id", { length: 36 })
    .references(() => users.id)
    .notNull(),
  bookId: varchar("book_id", { length: 36 })
    .references(() => books.id)
    .notNull(),
  borrowDate: datetime("borrow_date")
    .default(sql`CURRENT_TIMESTAMP`)
    .notNull(),
  dueDate: date("due_date"),
  returnDate: date("return_date"),
  status: mysqlEnum("status", ["PENDING", "BORROWED", "RETURNED"]).default("BORROWED").notNull(),
  borrowedBy: text("borrowed_by"),
  returnedBy: text("returned_by"),
  fineAmount: decimal("fine_amount", { precision: 10, scale: 2 }).default("0.00"),
  notes: text("notes"),
  renewalCount: int("renewal_count").default(0).notNull(),
  lastReminderSent: datetime("last_reminder_sent"),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
  updatedBy: text("updated_by"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/**
 * System Configuration Table
 * 
 * Stores dynamic system settings that can be changed without code deployment
 */
export const systemConfig = mysqlTable("system_config", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
  updatedBy: text("updated_by"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
});

/**
 * Book Reviews Table
 * 
 * Stores user reviews and ratings for books
 */
export const bookReviews = mysqlTable("book_reviews", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  bookId: varchar("book_id", { length: 36 })
    .references(() => books.id)
    .notNull(),
  userId: varchar("user_id", { length: 36 })
    .references(() => users.id)
    .notNull(),
  rating: int("rating").notNull(),
  comment: text("comment").notNull(),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

/**
 * Admin Requests Table
 * 
 * Tracks requests from users who want admin privileges
 */
export const adminRequests = mysqlTable("admin_requests", {
  id: varchar("id", { length: 36 })
    .notNull()
    .primaryKey()
    .unique()
    .$defaultFn(() => globalThis.crypto.randomUUID()),
  userId: varchar("user_id", { length: 36 })
    .references(() => users.id)
    .notNull(),
  requestReason: text("request_reason").notNull(),
  status: mysqlEnum("status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING").notNull(),
  reviewedBy: varchar("reviewed_by", { length: 36 }).references(() => users.id),
  reviewedAt: datetime("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  createdAt: datetime("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at").default(sql`CURRENT_TIMESTAMP`),
});
