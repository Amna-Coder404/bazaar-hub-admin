import { HttpError } from "../utils/http.js";

export function notFound(req, res) {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
}

// Central error handler. Express 5 forwards rejected async handlers here.
export function errorHandler(error, req, res, _next) {
    if (res.headersSent) return;

    if (error instanceof HttpError) {
        return res.status(error.status).json({
            success: false,
            message: error.message,
        });
    }

    if (error?.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Request body is not valid JSON.",
        });
    }

    if (error?.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "That file is too large. The maximum image size is 10 MB.",
        });
    }

    // PostgreSQL error codes
    switch (error?.code) {
        case "23505":
            return res.status(409).json({
                success: false,
                message: /sku/i.test(error.constraint ?? error.detail ?? "")
                    ? "One of the SKUs is already used by another product."
                    : "A record with the same value already exists.",
            });
        case "23503":
            return res.status(409).json({
                success: false,
                message: "This record is linked to other data and cannot be changed this way.",
            });
        case "22P02":
        case "22007":
        case "22008":
            return res.status(400).json({
                success: false,
                message: "One of the values sent is not valid.",
            });
        case "23514":
        case "23502":
            return res.status(400).json({
                success: false,
                message: "One of the values sent is not allowed.",
            });
        default:
            break;
    }

    console.error("Unhandled error:", error);

    res.status(500).json({
        success: false,
        message: "Something went wrong on the server.",
    });
}
