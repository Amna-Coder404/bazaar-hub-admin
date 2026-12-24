import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";

import { authenticate } from "./middleware/authenticate.js";
import { authorize } from "./middleware/authorize.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { UPLOADS_DIR } from "./config/uploads.js";

if (!process.env.CLERK_SECRET_KEY) {
    throw new Error("CLERK_SECRET_KEY is missing. Copy server/.env.example to server/.env.");
}

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
    cors({
        origin(origin, callback) {
            // Allow tools without an Origin header (curl, health checks).
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            callback(new Error(`Origin ${origin} is not allowed by CORS.`));
        },
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// Uploaded product images are public so the store can display them.
app.use(
    "/uploads",
    express.static(UPLOADS_DIR, {
        index: false,
        dotfiles: "ignore",
        maxAge: "7d",
        immutable: true,
        setHeaders(res) {
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        },
    })
);

app.use(express.json({ limit: "1mb" }));

app.use(
    clerkMiddleware({
        secretKey: process.env.CLERK_SECRET_KEY,
        publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    })
);

app.get("/api/health", (_req, res) => {
    res.json({
        success: true,
        message: "Bazaar Hub API is running",
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", authenticate, authorize("admin"), adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
