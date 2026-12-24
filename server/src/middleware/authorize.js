// Allows the request only when the authenticated user has one of the roles.
// Usage: router.use(authenticate, authorize("admin"))
export function authorize(...roles) {
    return function authorizeRole(req, res, next) {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required.",
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Administrator permissions required.",
            });
        }

        next();
    };
}
