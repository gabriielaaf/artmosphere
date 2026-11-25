import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/auth";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            await login({ email, password });
            navigate("/");
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setLoading(false);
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

                    <div>
                        <label htmlFor="email">Email</label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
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
                            autoComplete="current-password"
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />
                    </div>

                    {error && (
                        <p role="alert" className="text-red-400 text-sm">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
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