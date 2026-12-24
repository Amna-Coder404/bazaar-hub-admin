export const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:4000"
).replace(/\/$/, "");

export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

export type TokenGetter = () => Promise<string | null>;

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    query?: Record<string, QueryValue>;
}

export type Api = <T>(path: string, options?: RequestOptions) => Promise<T>;

function buildQuery(query?: Record<string, QueryValue>) {
    if (!query) return "";

    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === "") continue;
        params.set(key, String(value));
    }

    const text = params.toString();
    return text ? `?${text}` : "";
}

export function createApi(getToken: TokenGetter): Api {
    return async function api<T>(
        path: string,
        options: RequestOptions = {}
    ): Promise<T> {
        const token = await getToken();

        if (!token) {
            throw new ApiError(401, "Your session has expired. Please sign in again.");
        }

        let response: Response;

        try {
            response = await fetch(
                `${API_URL}/api${path}${buildQuery(options.query)}`,
                {
                    method: options.method ?? "GET",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body:
                        options.body === undefined
                            ? undefined
                            : JSON.stringify(options.body),
                }
            );
        } catch {
            throw new ApiError(
                0,
                "Cannot reach the server. Check your connection and try again."
            );
        }

        let payload: unknown = null;

        try {
            payload = await response.json();
        } catch {
            payload = null;
        }

        if (!response.ok) {
            const message =
                payload &&
                typeof payload === "object" &&
                "message" in payload &&
                typeof payload.message === "string"
                    ? payload.message
                    : "Something went wrong.";

            throw new ApiError(response.status, message);
        }

        return payload as T;
    };
}

export function errorMessage(error: unknown, fallback = "Something went wrong.") {
    return error instanceof Error && error.message ? error.message : fallback;
}
