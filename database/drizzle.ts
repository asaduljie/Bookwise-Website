/**
 * Database Connection Configuration
 * 
 * This file sets up the PostgreSQL database connection using:
 * - pg (node-postgres): PostgreSQL client for Node.js
 * - drizzle-orm/node-postgres: Drizzle ORM adapter for PostgreSQL
 * 
 * Connection Details:
 * - Uses connection pooling for efficient database access
 * - Configured for Hetzner VPS PostgreSQL (migrated from NeonDB)
 * - Connection string format: postgresql://user:password@host:port/database
 * 
 * IMPORTANT: This file must NOT be imported in Edge runtime contexts
 * (like middleware). Use lazy imports in auth.ts instead.
 */

import config from "@/lib/config";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

// Validate database connection string exists (except during production build)
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
if (!config.env.databaseUrl && !isBuildPhase) {
  throw new Error(
    "No database connection string was provided. Please check your DATABASE_URL environment variable."
  );
}

const pool = mysql.createPool(config.env.databaseUrl || "mysql://localhost:3306/dummy_db");

/**
 * Drizzle ORM Database Instance
 * 
 * Export the database instance for use throughout the application
 * 
 * Configuration:
 * - casing: "snake_case" - Converts camelCase to snake_case for database columns
 *   Example: userId -> user_id, createdAt -> created_at
 * 
 * Usage:
 * import { db } from "@/database/drizzle";
 * const users = await db.select().from(users).where(eq(users.id, userId));
 */
export const db = drizzle(pool, { casing: "snake_case" });
