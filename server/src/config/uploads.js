import { fileURLToPath } from "node:url";

// Uploaded product images are stored here (server/uploads) and served at /uploads.
export const UPLOADS_DIR = fileURLToPath(new URL("../../uploads/", import.meta.url));

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
