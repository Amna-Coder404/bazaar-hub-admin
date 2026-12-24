import "dotenv/config";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Copy server/.env.example to server/.env.");
}

export const sql = neon(process.env.DATABASE_URL);

// Variants with this many units or fewer are shown as "low stock".
export const LOW_STOCK_THRESHOLD = 5;
