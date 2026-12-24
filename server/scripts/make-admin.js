// Grants administrator access to an existing Clerk user.
//
//   npm run make-admin -- you@example.com
//
// 1. Create the user first in the Clerk dashboard (Users -> Create user).
// 2. Run this command with that user's email address.
import "dotenv/config";
import { createClerkClient } from "@clerk/express";

import { sql } from "../src/config/database.js";

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
    console.error("Usage: npm run make-admin -- <email>");
    process.exit(1);
}

if (!process.env.CLERK_SECRET_KEY) {
    console.error("CLERK_SECRET_KEY is missing in server/.env");
    process.exit(1);
}

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const { data: users } = await clerk.users.getUserList({ emailAddress: [email] });

if (!users.length) {
    console.error(`No Clerk user found for ${email}. Create the user in the Clerk dashboard first.`);
    process.exit(1);
}

const clerkUser = users[0];
const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;

// If a row already exists for this email (for example from an older Clerk
// instance), re-link it to this Clerk user instead of creating a duplicate.
const updated = await sql`
    UPDATE users
    SET clerk_user_id = ${clerkUser.id},
        full_name = COALESCE(${fullName}, full_name),
        role = 'admin',
        updated_at = NOW()
    WHERE LOWER(email) = ${email} OR clerk_user_id = ${clerkUser.id}
    RETURNING id
`;

if (updated.length === 0) {
    await sql`
        INSERT INTO users (clerk_user_id, full_name, email, role)
        VALUES (${clerkUser.id}, ${fullName}, ${email}, 'admin')
    `;
}

console.log(`${email} is now an administrator. They can sign in to the admin site.`);
