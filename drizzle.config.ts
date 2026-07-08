import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env" });

const drizzleConfig = {
  schema: "./database/schema.ts",
  out: "./migrations",
  dialect: "mysql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
};

export default drizzleConfig;
