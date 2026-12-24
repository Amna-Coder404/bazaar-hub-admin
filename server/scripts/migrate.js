// Runs a SQL file against your Neon database, one statement at a time.
//
//   npm run db:migrate   -> applies database/schema.sql
//   npm run db:seed      -> loads optional demo data (database/seed.sql)
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { sql } from "../src/config/database.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.resolve(root, process.argv[2] || "database/schema.sql");

function splitStatements(text) {
    const withoutComments = text
        .split("\n")
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n");

    return withoutComments
        .split(/;\s*(?:\n|$)/)
        .map((statement) => statement.trim())
        .filter(Boolean);
}

const statements = splitStatements(await readFile(file, "utf8"));

console.log(`Running ${statements.length} statements from ${path.relative(root, file)} ...`);

let done = 0;

for (const statement of statements) {
    try {
        await sql.query(statement);
        done += 1;
    } catch (error) {
        console.error(`\nStatement ${done + 1} failed:\n${statement.slice(0, 300)}\n`);
        console.error(error.message);
        process.exit(1);
    }
}

console.log(`Done. ${done} statements applied.`);
