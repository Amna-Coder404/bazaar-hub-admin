import { randomBytes } from "node:crypto";

export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.name = "HttpError";
        this.status = status;
    }
}

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
    return typeof value === "string" && UUID_PATTERN.test(value);
}

export function requireUuid(value, label = "id") {
    if (!isUuid(value)) {
        throw new HttpError(400, `Invalid ${label}.`);
    }

    return value;
}

export function parsePagination(query, defaultLimit = 20) {
    const page = Math.max(1, Math.floor(Number(query.page)) || 1);
    const limit = Math.min(
        100,
        Math.max(1, Math.floor(Number(query.limit)) || defaultLimit)
    );

    return { page, limit, offset: (page - 1) * limit };
}

export function paginationMeta(total, page, limit) {
    return {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
    };
}

// Returns a trimmed string, or null when empty / not provided.
export function cleanText(value, maxLength, label) {
    if (value === undefined || value === null) return null;

    if (typeof value !== "string") {
        throw new HttpError(400, `${label} must be text.`);
    }

    const text = value.trim();

    if (!text) return null;

    if (text.length > maxLength) {
        throw new HttpError(400, `${label} must be ${maxLength} characters or fewer.`);
    }

    return text;
}

export function requireText(value, maxLength, label) {
    const text = cleanText(value, maxLength, label);

    if (!text) throw new HttpError(400, `${label} is required.`);

    return text;
}

export function parseMoney(value, label, { required = true } = {}) {
    if (value === undefined || value === null || value === "") {
        if (required) throw new HttpError(400, `${label} is required.`);
        return null;
    }

    const number = Number(value);

    if (!Number.isFinite(number) || number < 0 || number > 99999999) {
        throw new HttpError(400, `${label} must be a valid amount.`);
    }

    return Math.round(number * 100) / 100;
}

export function parseStock(value, label = "Stock quantity") {
    const number = Number(value);

    if (
        value === "" ||
        value === null ||
        value === undefined ||
        !Number.isInteger(number) ||
        number < 0 ||
        number > 1000000
    ) {
        throw new HttpError(400, `${label} must be a whole number of 0 or more.`);
    }

    return number;
}

export function parseBoolean(value, fallback = false) {
    if (value === undefined || value === null) return fallback;
    return value === true || value === "true";
}

export function parseDateOnly(value, label) {
    if (!value) return null;

    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new HttpError(400, `${label} must be a date in YYYY-MM-DD format.`);
    }

    if (Number.isNaN(Date.parse(value))) {
        throw new HttpError(400, `${label} is not a valid date.`);
    }

    return value;
}

export function parseUrl(value, label) {
    const text = cleanText(value, 2000, label);

    if (!text) return null;

    let url;

    try {
        url = new URL(text);
    } catch {
        throw new HttpError(400, `${label} must be a valid URL.`);
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new HttpError(400, `${label} must start with http:// or https://.`);
    }

    return text;
}

// Builds an ILIKE pattern that treats user input literally.
export function likePattern(search) {
    const text = typeof search === "string" ? search.trim() : "";

    if (!text) return null;

    return `%${text.slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
}

export function slugify(text) {
    return (
        text
            .toLowerCase()
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 80) || "item"
    );
}

export function randomSuffix() {
    return randomBytes(2).toString("hex");
}
