import mysql from "mysql2/promise";
import { config } from "dotenv";

config({ path: ".env.local" });

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined in environment variables");
  }

  const dbUrl = process.env.DATABASE_URL;
  
  // Extract database name and build connection string without database name
  // To avoid failing if the database does not exist yet
  const url = new URL(dbUrl);
  const dbName = url.pathname.slice(1);
  
  // Connect to MySQL server without database selected
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: parseInt(url.port) || 3306,
    user: url.username,
    password: url.password,
  });

  console.log(`Resetting database: ${dbName}`);
  await connection.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await connection.query(`CREATE DATABASE \`${dbName}\``);
  
  await connection.end();
  console.log("Database successfully dropped and recreated!");
}

main().catch((err) => {
  console.error("Failed to reset database:", err);
  process.exit(1);
});
