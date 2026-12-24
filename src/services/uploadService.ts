import { API_URL, ApiError, type TokenGetter } from "./api";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const MAX_SIDE = 1600;

// Phone photos are often 4000px+ and several MB. Shrinking them first makes
// uploads fast and keeps the store pages light.
async function shrink(file: File): Promise<Blob> {
    if (file.type === "image/gif") return file;

    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));

        if (scale === 1 && file.size <= 1.5 * 1024 * 1024) {
            bitmap.close();
            return file;
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
            bitmap.close();
            return file;
        }

        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();

        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, file.type, 0.88)
        );

        // Always keep the downscaled copy of an oversized image; otherwise keep whichever is smaller.
        if (blob && ALLOWED_IMAGE_TYPES.includes(blob.type) && (scale < 1 || blob.size < file.size)) {
            return blob;
        }

        return file;
    } catch {
        return file;
    }
}

export async function uploadImage(getToken: TokenGetter, file: File): Promise<string> {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        throw new ApiError(400, `"${file.name}" is not supported. Use a JPG, PNG, WebP or GIF image.`);
    }

    const body = await shrink(file);

    if (body.size > MAX_IMAGE_BYTES) {
        throw new ApiError(400, `"${file.name}" is too large. The maximum size is 10 MB.`);
    }

    const token = await getToken();

    if (!token) {
        throw new ApiError(401, "Your session has expired. Please sign in again.");
    }

    let response: Response;

    try {
        response = await fetch(`${API_URL}/api/admin/uploads`, {
            method: "POST",
            headers: {
                "Content-Type": body.type || file.type,
                Authorization: `Bearer ${token}`,
            },
            body,
        });
    } catch {
        throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
    }

    let payload: { message?: string; data?: { url?: string } } | null = null;

    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok || !payload?.data?.url) {
        throw new ApiError(response.status, payload?.message || "Upload failed. Please try again.");
    }

    return payload.data.url;
}
