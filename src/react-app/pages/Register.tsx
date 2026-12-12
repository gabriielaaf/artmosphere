import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { passwordSchema } from "../../shared/schemas/password.schema";
import { register } from "../services/auth";
import TurnstileWidget from "../components/TurnstileWidget";
import PasswordInput from "../components/PasswordInput";

function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const [turnstileKey, setTurnstileKey] = useState(0);

    const navigate = useNavigate();

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");

        // Validate password

        const validation = passwordSchema.safeParse(password);

        if (!validation.success) {
            setError(validation.error.issues[0].message);
            return;
        }

        // Confirm password

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        // Security verification

        if (!turnstileToken) {
            setError("Please complete the security verification");
            return;
        }

        setLoading(true);

        try {
            await register({
                username,
                email,
                password,
                confirmPassword,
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
                    Create your account
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">

                    {/* Username */}

                    <div>
                        <label htmlFor="username">
                            Username
                        </label>

                        <input
                            id="username"
                            type="text"
                            value={username}
                            onChange={event => setUsername(event.target.value)}
                            autoComplete="username"
                            minLength={3}
                            maxLength={30}
                            pattern="[a-zA-Z0-9_]+"
                            required
                            className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                        />
                    </div>

                    {/* Email */}

                    <div>
                        <label htmlFor="email">
                            Email
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            autoComplete="email"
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
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            required
                        />

                        <p className="text-xs text-neutral-400 mt-1">
                            At least 8 characters, including a letter,
                            a number and a special character.
                        </p>
                    </div>

                    {/* Confirm password */}

                    <div>
                        <label htmlFor="confirm-password">
                            Confirm password
                        </label>

                        <PasswordInput
                            id="confirm-password"
                            value={confirmPassword}
                            onChange={event => setConfirmPassword(event.target.value)}
                            autoComplete="new-password"
                            minLength={8}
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
                        action="register"
                        onTokenChange={setTurnstileToken}
                    />

                    <p className="text-sm text-neutral-400">
                        {turnstileToken
                            ? "Verification successful"
                            : "Waiting for verification..."}
                    </p>

                    {/* Submit */}

                    <button
                        type="submit"
                        disabled={loading || !turnstileToken}
                        className="w-full bg-orange-500 hover:bg-orange-600 text-black font-medium p-3 rounded disabled:opacity-50"
                    >
                        {loading
                            ? "Creating account..."
                            : "Create account"}
                    </button>

                </form>

                <p className="mt-6 text-sm text-neutral-400">
                    Already have an account?{" "}

                    <Link to="/login" className="text-orange-500">
                        Sign in
                    </Link>
                </p>

            </div>

        </main>
    );
}

export default Register;