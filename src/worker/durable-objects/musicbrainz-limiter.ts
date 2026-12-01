import { DurableObject } from "cloudflare:workers";

const MUSICBRAINZ_ORIGIN = "https://musicbrainz.org";

const MUSICBRAINZ_USER_AGENT =
    "Artmosphere/0.1.0 (https://github.com/gabriielaaf/artmosphere)";

const REQUEST_INTERVAL = 1100;
const MAX_PENDING_REQUESTS = 6;
const MAX_WAIT_TIME = 5000;
const REQUEST_TIMEOUT = 10000;
const DEFAULT_BACKOFF = 5000;

export class MusicBrainzLimiter extends DurableObject<Env> {
    private nextAllowedAt = Date.now() + REQUEST_INTERVAL;
    private pendingRequests = 0;

    private unavailable(): Response {
        return new Response("MusicBrainz is temporarily unavailable", {
            status: 503,
            headers: {
                "Retry-After": "5",
            },
        });
    }

    private async waitForSlot(): Promise<boolean> {
        const deadline = Date.now() + MAX_WAIT_TIME;

        while (true) {
            const now = Date.now();

            if (now > deadline) {
                return false;
            }

            const delay = this.nextAllowedAt - now;

            if (delay <= 0) {
                this.nextAllowedAt = now + REQUEST_INTERVAL;
                return true;
            }

            if (this.nextAllowedAt > deadline) {
                return false;
            }

            await new Promise<void>((resolve) => {
                setTimeout(resolve, delay);
            });
        }
    }

    private applyBackoff(response: Response): void {
        const retryAfter = response.headers.get("Retry-After");

        let delay = DEFAULT_BACKOFF;

        if (retryAfter) {
            if (/^\d+$/.test(retryAfter)) {
                delay = Math.max(delay, Number(retryAfter) * 1000);
            } else {
                const retryDate = Date.parse(retryAfter);

                if (Number.isFinite(retryDate)) {
                    delay = Math.max(delay, retryDate - Date.now());
                }
            }
        }

        this.nextAllowedAt = Math.max(
            this.nextAllowedAt,
            Date.now() + delay
        );
    }

    async fetch(request: Request): Promise<Response> {
        const url = new URL(request.url);

        if (
            request.method !== "GET" ||
            url.origin !== MUSICBRAINZ_ORIGIN ||
            !url.pathname.startsWith("/ws/2/")
        ) {
            return new Response("Invalid MusicBrainz request", {
                status: 400,
            });
        }

        if (this.pendingRequests >= MAX_PENDING_REQUESTS) {
            console.warn("MusicBrainz limiter: too many pending requests");
            return this.unavailable();
        }

        this.pendingRequests++;

        try {
            const allowed = await this.waitForSlot();

            if (!allowed) {
                console.warn("MusicBrainz limiter: waiting time exceeded");
                return this.unavailable();
            }

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    "User-Agent": MUSICBRAINZ_USER_AGENT,
                    Accept: "application/json",
                },
                signal: AbortSignal.timeout(REQUEST_TIMEOUT),
                redirect: "manual",
            });

            if (response.status === 429 || response.status === 503) {
                console.warn("MusicBrainz upstream rate limit or unavailable", {
                    status: response.status,
                    retryAfter: response.headers.get("Retry-After"),
                    path: url.pathname,
                });

                this.applyBackoff(response);
            }

            return response;
        } finally {
            this.pendingRequests--;
        }
    }
}