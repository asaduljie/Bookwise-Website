import dummyBooks from "../dummybooks.json";
import { books, users, borrowRecords, bookReviews, systemConfig, adminRequests } from "@/database/schema";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import { config } from "dotenv";
import crypto from "crypto";
import { sha256 } from "@noble/hashes/sha256";
import { randomBytes } from "@noble/hashes/utils";

config({ path: ".env.local" });
config({ path: ".env" });

const pool = mysql.createPool(process.env.DATABASE_URL!);
export const db = drizzle(pool);

function concatUint8Arrays(a: Uint8Array, b: Uint8Array): Uint8Array {
  const c = new Uint8Array(a.length + b.length);
  c.set(a, 0);
  c.set(b, a.length);
  return c;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const passwordBytes = new TextEncoder().encode(password);
  const hashBuffer = sha256(concatUint8Arrays(passwordBytes, salt));
  return `${Buffer.from(salt).toString("base64")}:${Buffer.from(hashBuffer).toString("base64")}`;
}

const seed = async () => {
  console.log("Cleaning existing database data...");

  try {
    // Delete in order of dependencies (child tables first)
    await db.delete(adminRequests);
    await db.delete(bookReviews);
    await db.delete(borrowRecords);
    await db.delete(books);
    await db.delete(users);
    await db.delete(systemConfig);
    console.log("Database cleared!");

    console.log("Seeding system configuration...");
    await db.insert(systemConfig).values([
      {
        id: crypto.randomUUID(),
        key: "borrow_limit",
        value: "5",
        description: "Maximum number of books a user can borrow at one time",
      },
      {
        id: crypto.randomUUID(),
        key: "borrow_duration",
        value: "14",
        description: "Borrow duration in days",
      },
      {
        id: crypto.randomUUID(),
        key: "fine_rate",
        value: "0.50",
        description: "Fine rate per day in USD",
      },
    ]);

    console.log("Seeding users...");
    const adminId = crypto.randomUUID();
    const userId = crypto.randomUUID();

    const adminUser = {
      id: adminId,
      fullName: "Admin User",
      email: "admin@user.com",
      universityId: 10000001,
      password: hashPassword("admin123"),
      universityCard: "https://placehold.co/600x400?text=Admin+ID+Card",
      status: "APPROVED" as const,
      role: "ADMIN" as const,
      createdAt: new Date(),
    };

    const regularUser = {
      id: userId,
      fullName: "Test User",
      email: "test@user.com",
      universityId: 10000002,
      password: hashPassword("password123"),
      universityCard: "https://placehold.co/600x400?text=User+ID+Card",
      status: "APPROVED" as const,
      role: "USER" as const,
      createdAt: new Date(),
    };

    const testAdminId = crypto.randomUUID();
    const testAdminUser = {
      id: testAdminId,
      fullName: "Test Admin",
      email: "test@admin.com",
      universityId: 10000003,
      password: hashPassword("12345678"),
      universityCard: "https://placehold.co/600x400?text=Admin+ID+Card",
      status: "APPROVED" as const,
      role: "ADMIN" as const,
      createdAt: new Date(),
    };

    await db.insert(users).values([adminUser, regularUser, testAdminUser]);

    console.log("Seeding books...");
    // Track some book IDs to link with reviews and borrow records
    const insertedBooks: string[] = [];

    for (const book of dummyBooks) {
      const bookId = crypto.randomUUID();
      insertedBooks.push(bookId);

      await db.insert(books).values({
        id: bookId,
        title: book.title,
        author: book.author,
        genre: book.genre,
        rating: book.rating,
        coverUrl: book.coverUrl,
        coverColor: book.coverColor,
        description: book.description,
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        videoUrl: book.videoUrl,
        summary: book.summary,
        isbn: book.isbn || null,
        publicationYear: book.publicationYear || null,
        publisher: book.publisher || null,
        language: book.language || "English",
        pageCount: book.pageCount || null,
        edition: book.edition || null,
        isActive: book.isActive !== undefined ? book.isActive : true,
      });
    }

    console.log("Seeding borrow records...");
    // Let's create some dummy borrow records for the test user
    if (insertedBooks.length >= 3) {
      const borrowDate1 = new Date();
      borrowDate1.setDate(borrowDate1.getDate() - 5);
      const dueDate1 = new Date(borrowDate1);
      dueDate1.setDate(dueDate1.getDate() + 14);

      const borrowDate2 = new Date();
      borrowDate2.setDate(borrowDate2.getDate() - 20);
      const dueDate2 = new Date(borrowDate2);
      dueDate2.setDate(dueDate2.getDate() + 14);
      const returnDate2 = new Date(borrowDate2);
      returnDate2.setDate(returnDate2.getDate() + 10);

      const borrowDate3 = new Date();
      borrowDate3.setDate(borrowDate3.getDate() - 1);
      const dueDate3 = new Date(borrowDate3);
      dueDate3.setDate(dueDate3.getDate() + 14);

      await db.insert(borrowRecords).values([
        {
          id: crypto.randomUUID(),
          userId: userId,
          bookId: insertedBooks[0],
          borrowDate: borrowDate1,
          dueDate: dueDate1,
          status: "BORROWED" as const,
          renewalCount: 0,
        },
        {
          id: crypto.randomUUID(),
          userId: userId,
          bookId: insertedBooks[1],
          borrowDate: borrowDate2,
          dueDate: dueDate2,
          returnDate: returnDate2,
          status: "RETURNED" as const,
          renewalCount: 0,
        },
        {
          id: crypto.randomUUID(),
          userId: userId,
          bookId: insertedBooks[2],
          borrowDate: borrowDate3,
          dueDate: dueDate3,
          status: "PENDING" as const,
          renewalCount: 0,
        },
      ]);
    }

    console.log("Seeding book reviews...");
    if (insertedBooks.length >= 2) {
      await db.insert(bookReviews).values([
        {
          id: crypto.randomUUID(),
          bookId: insertedBooks[0],
          userId: userId,
          rating: 5,
          comment: "Buku yang sangat luar biasa dan wajib dibaca!",
        },
        {
          id: crypto.randomUUID(),
          bookId: insertedBooks[1],
          userId: userId,
          rating: 4,
          comment: "Penjelasannya sangat terperinci dan mudah dipahami.",
        },
      ]);
    }

    console.log("Database seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding data:", error);
    process.exit(1);
  }
};

seed();
