
import { sql } from "../config/database.js";

export async function authorizeAdmin(req, res, next) {
    try {
        const users = await sql`
            SELECT id, clerk_user_id, full_name, email, role
            FROM users
            WHERE clerk_user_id = ${req.authUserId}
            LIMIT 1
        `;

        const user = users[0];

        if (!user) {
            return res.status(403).json({
                success: false,
                message: "Your account is not registered in Bazaar Hub.",
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator permissions required.",
            });
        }

        req.adminUser = user;

        next();
    } catch (error) {
        console.error("Admin authorization error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify administrator permissions.",
        });
    }
}
