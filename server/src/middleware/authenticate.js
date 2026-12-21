
import { getAuth } from "@clerk/express";

export function authenticate(req, res, next) {
    try {
        const { isAuthenticated, userId } = getAuth(req);

        if (!isAuthenticated || !userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        req.authUserId = userId;

        next();
    } catch (error) {
        console.error("Authentication error:", error);

        return res.status(401).json({
            success: false,
            message: "Invalid authentication session",
        });
    }
}
