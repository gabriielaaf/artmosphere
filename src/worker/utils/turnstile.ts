interface TurnstileResponse {
    success: boolean;
    hostname?: string;
    action?: string;
}

export async function verifyTurnstile(
    token: string,
    secretKey: string
): Promise<boolean> {
    if (!token || token.length > 2048) {
        return false;
    }

    const response = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                secret: secretKey,
                response: token,
            }),
            signal: AbortSignal.timeout(5000),
        }
    );

    if (!response.ok) {
        throw new Error("Turnstile verification unavailable");
    }

    const result = await response.json() as TurnstileResponse;

    return result.success === true;
}