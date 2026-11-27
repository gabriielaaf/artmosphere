import { useState } from "react";
import type { FormEvent } from "react";
import { register } from "../services/auth";

import TurnstileWidget from "../components/TurnstileWidget";

function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const [turnstileKey, setTurnstileKey] = useState(0);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!turnstileToken) {
            setError("Please complete the security verification");
            return;
        }

        setLoading(true);

        try {
            const result = await register({
                username,
                email,
                password,
                turnstileToken,
            });

            setSuccess(result.message);

            setUsername("");
            setEmail("");
            setPassword("");
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);

            setTurnstileToken("");
            setTurnstileKey((previous) => previous + 1);
        }
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-6">
            <div className="w-full max-w-sm">

                <h1 className="text-3xl font-bold mb-2">
                    artmosphere<span className="text-orange-500">.</span>
                </h1>

                <p className="text-neutral-400 mb-8">
                    Create your account
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">

                    <div>
                        <label htmlFor="username">Username</label>

                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            minLength={3}
                            maxLength={30}
                            pattern="[a-zA-Z0-9_]+"
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />
                    </div>

                    <div>
                        <label htmlFor="email">Email</label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            maxLength={254}
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />
                    </div>

                    <div>
                        <label htmlFor="password">Password</label>

                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength={15}
                            maxLength={128}
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />

                        <p className="text-xs text-neutral-400 mt-1">
                            At least 15 characters.
                        </p>
                    </div>

                    {error && (
                        <p role="alert" className="text-red-400 text-sm">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p role="status" className="text-green-400 text-sm">
                            {success}
                        </p>
                    )}

                    <TurnstileWidget
                        key={turnstileKey}
                        action="register"
                        onTokenChange={setTurnstileToken}
                    />

                    <p className="text-sm text-neutral-400">
                        {turnstileToken
                            ? "Verification successful"
                            : "Waiting for verification..."}
                    </p>

                    <button
                        type="submit"
                        disabled={loading || !turnstileToken}
                        className="w-full bg-orange-500 hover:bg-orange-600 text-black font-medium p-3 rounded disabled:opacity-50"
                    >
                        {loading ? "Creating account..." : "Create account"}
                    </button>

                </form>
            </div>
        </main>
    );
}

export default Register;