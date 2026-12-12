import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/auth";
import TurnstileWidget from "../components/TurnstileWidget";
import PasswordInput from "../components/PasswordInput";

function Login() {
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const [turnstileKey, setTurnstileKey] = useState(0);

    const navigate = useNavigate();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");

        if (!turnstileToken) {
            setError("Please complete the security verification");
            return;
        }

        setLoading(true);

        try {
            await login({
                identifier,
                password,
                turnstileToken,
            });

            navigate("/", { replace: true });

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);
            setTurnstileToken("");
            setTurnstileKey(previous => previous + 1);
        }
    }

    return (
        <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-6">

            <div className="w-full max-w-sm">

                <h1 className="text-3xl font-bold mb-2">
                    artmosphere<span className="text-orange-500">.</span>
                </h1>

                <p className="text-neutral-400 mb-8">
                    Welcome back
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">

                    {/* Email or username */}

                    <div>
                        <label htmlFor="identifier">
                            Email or username
                        </label>

                        <input
                            id="identifier"
                            type="text"
                            value={identifier}
                            onChange={event => setIdentifier(event.target.value)}
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={254}
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />
                    </div>

                    {/* Password */}

                    <div>
                        <label htmlFor="password">
                            Password
                        </label>

                        <PasswordInput
                            id="password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            autoComplete="current-password"
                            maxLength={128}
                            required
                        />
                    </div>

                    {/* Error message */}

                    {error && (
                        <p role="alert" className="text-red-400 text-sm">
                            {error}
                        </p>
                    )}

                    {/* Security verification */}

                    <TurnstileWidget
                        key={turnstileKey}
                        action="login"
                        onTokenChange={setTurnstileToken}
                    />

                    {/* Submit */}

                    <button
                        type="submit"
                        disabled={loading || !turnstileToken}
                        className="w-full bg-orange-500 text-black font-medium p-3 rounded disabled:opacity-50"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>

                </form>

                <p className="mt-6 text-sm text-neutral-400">
                    Don't have an account?{" "}

                    <Link to="/register" className="text-orange-500">
                        Register
                    </Link>
                </p>

            </div>

        </main>
    );
}

export default Login;