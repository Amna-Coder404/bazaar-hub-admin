import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { MAX_UPLOAD_BYTES, UPLOADS_DIR } from "../config/uploads.js";
import { HttpError } from "../utils/http.js";

const router = express.Router();

// Detects the real image type from the file's first bytes, so a renamed
// .exe or .html file can never be stored as an "image".
function detectImageType(buffer) {
    if (buffer.length < 12) return null;

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { ext: "jpg", mime: "image/jpeg" };
    }

    if (
        buffer.subarray(0, 8).equals(
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        )
    ) {
        return { ext: "png", mime: "image/png" };
    }

    if (buffer.subarray(0, 4).toString("ascii") === "GIF8") {
        return { ext: "gif", mime: "image/gif" };
    }

    if (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return { ext: "webp", mime: "image/webp" };
    }

    return null;
}

// The browser sends the raw image bytes as the request body.
router.post(
    "/",
    express.raw({
        type: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        limit: MAX_UPLOAD_BYTES,
    }),
    async (req, res) => {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            throw new HttpError(400, "Send a JPG, PNG, WebP or GIF image.");
        }

        const type = detectImageType(req.body);

        if (!type) {
            throw new HttpError(400, "That file is not a valid JPG, PNG, WebP or GIF image.");
        }

        const filename = `${randomUUID()}.${type.ext}`;

        await mkdir(UPLOADS_DIR, { recursive: true });
        await writeFile(path.join(UPLOADS_DIR, filename), req.body);

        const baseUrl = (
            process.env.PUBLIC_API_URL || `${req.protocol}://${req.get("host")}`
        ).replace(/\/$/, "");

        res.status(201).json({
            success: true,
            data: { url: `${baseUrl}/uploads/${filename}` },
        });
    }
);

export default router;
