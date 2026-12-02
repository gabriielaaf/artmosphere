import { DurableObject } from "cloudflare:workers";

const REQUEST_INTERVAL = 1100;
const REQUEST_TIMEOUT = 8000;
const DEFAULT_BACKOFF = 5000;

export class OpenLibraryLimiter extends DurableObject<Env> {
    async fetch(request: Request): Promise<Response> {
        const url = new URL(request.url);

        if (
            request.method !== "GET" ||
            url.origin !== "https://openlibrary.org"
        ) {
            return new Response("Invalid request", { status: 400 });
        }

        // Reserve the next available request slot.
        const wait = await this.ctx.storage.transaction(async (txn) => {
            const now = Date.now();
            const next = await txn.get<number>("nextAllowedAt") ?? 0;

            if (next > now) {
                return next - now;
            }

            await txn.put(
                "nextAllowedAt",
                now + REQUEST_INTERVAL
            );

            return 0;
        });

        if (wait > 0) {
            return new Response(null, {
                status: 429,
                headers: {
                    "Retry-After": String(Math.ceil(wait / 1000)),
                    "X-Artmosphere-Retry-Ms": String(wait),
                },
            });
        }

        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Accept: "application/json",
                "User-Agent": `Artmosphere (${this.env.OPEN_LIBRARY_CONTACT})`,
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT),
            redirect: "manual",
        });

        // Respect upstream rate limiting.
        if (response.status === 429 || response.status === 503) {
            const retryAfter = response.headers.get("Retry-After");

            let delay = DEFAULT_BACKOFF;

            if (retryAfter) {
                const seconds = Number(retryAfter);

                if (Number.isFinite(seconds)) {
                    delay = Math.max(delay, seconds * 1000);
                } else {
                    const date = Date.parse(retryAfter);

                    if (Number.isFinite(date)) {
                        delay = Math.max(delay, date - Date.now());
                    }
                }
            }

            await this.ctx.storage.transaction(async (txn) => {
                const next = await txn.get<number>("nextAllowedAt") ?? 0;

                await txn.put(
                    "nextAllowedAt",
                    Math.max(next, Date.now() + delay)
                );
            });
        }

        return response;
    }
}