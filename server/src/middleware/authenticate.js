import { getAuth } from "@clerk/express";

import { sql } from "../config/database.js";

// Verifies the Clerk session token and loads the matching Bazaar Hub user.
export async function authenticate(req, res, next) {
    try {
        const { userId } = getAuth(req);

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
        }

        const users = await sql`
            SELECT id, clerk_user_id, full_name, email, role
            FROM users
            WHERE clerk_user_id = ${userId}
            LIMIT 1
        `;

        if (!users.length) {
            return res.status(403).json({
                success: false,
                message:
                    "Your account is not registered in Bazaar Hub. Ask an administrator to grant you access.",
            });
        }

        req.user = users[0];

        next();
    } catch (error) {
        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed.",
        });
    }
}
