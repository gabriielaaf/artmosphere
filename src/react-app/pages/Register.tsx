import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { passwordSchema, passwordRequirements } from "../../shared/schemas/password.schema";
import { register } from "../services/auth";
import useAvailability from "../hooks/useAvailability";
import TurnstileWidget from "../components/TurnstileWidget";
import PasswordInput from "../components/PasswordInput";

const inputStyle =
    "w-full mt-1 p-3 rounded border bg-neutral-900 outline-none transition-colors focus:border-orange-500";

function Register() {
    const username = useAvailability("username");
    const email = useAvailability("email");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const [turnstileKey, setTurnstileKey] = useState(0);

    const navigate = useNavigate();

    // Password validation

    const passwordValid = passwordSchema.safeParse(password).success;

    const passwordsMatch =
        confirmPassword.length > 0 &&
        password === confirmPassword;

    const confirmationInvalid =
        confirmPassword.length > 0 &&
        !passwordsMatch;

    // Form validation

    const canSubmit =
        username.valid &&
        email.valid &&
        passwordValid &&
        passwordsMatch &&
        Boolean(turnstileToken) &&
        !loading;

    // Field validation colors

    function getFieldColor(
        invalid: boolean,
        available: boolean
    ) {
        if (invalid) {
            return "border-red-500";
        }

        if (available) {
            return "border-green-500";
        }

        return "border-neutral-700";
    }

    // Register

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!canSubmit) return;

        setError("");
        setLoading(true);

        try {
            await register({
                username: username.value,
                email: email.value,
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

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-4"
                >

                    {/* Username */}

                    <div>

                        <label htmlFor="username">
                            Username
                        </label>

                        <input
                            id="username"
                            type="text"
                            value={username.value}
                            onChange={event => username.changeValue(event.target.value)}
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            minLength={3}
                            maxLength={30}
                            required
                            disabled={loading}
                            aria-invalid={username.invalid}
                            aria-describedby="username-feedback"
                            className={`${inputStyle} ${getFieldColor(
                                username.invalid,
                                username.status === "available"
                            )}`}
                        />

                        <p
                            id="username-feedback"
                            aria-live="polite"
                            className={`mt-1 min-h-4 text-xs ${
                                username.invalid
                                    ? "text-red-400"
                                    : username.status === "available"
                                        ? "text-green-400"
                                        : "text-neutral-400"
                            }`}
                        >
                            {username.message}
                        </p>

                    </div>

                    {/* Email */}

                    <div>

                        <label htmlFor="email">
                            Email
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email.value}
                            onChange={event => email.changeValue(event.target.value)}
                            autoComplete="email"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={254}
                            required
                            disabled={loading}
                            aria-invalid={email.invalid}
                            aria-describedby="email-feedback"
                            className={`${inputStyle} ${getFieldColor(
                                email.invalid,
                                email.status === "available"
                            )}`}
                        />

                        <p
                            id="email-feedback"
                            aria-live="polite"
                            className={`mt-1 min-h-4 text-xs ${
                                email.invalid
                                    ? "text-red-400"
                                    : email.status === "available"
                                        ? "text-green-400"
                                        : "text-neutral-400"
                            }`}
                        >
                            {email.message}
                        </p>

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
                            disabled={loading}
                            aria-invalid={Boolean(password) && !passwordValid}
                            aria-describedby="password-requirements"
                            className="aria-invalid:border-red-500"
                        />

                        {/* Live password requirements */}

                        <ul
                            id="password-requirements"
                            className="mt-3 space-y-1.5"
                        >

                            {passwordRequirements.map(requirement => {
                                const valid = requirement.validate(password);

                                return (
                                    <li
                                        key={requirement.label}
                                        className={`flex items-center gap-2 text-xs transition-colors ${
                                            valid
                                                ? "text-green-400"
                                                : password.length > 0
                                                    ? "text-red-400"
                                                    : "text-neutral-500"
                                        }`}
                                    >

                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-4 w-4 shrink-0"
                                            aria-hidden="true"
                                        >
                                            {valid ? (
                                                <path d="m5 12 4 4L19 6" />
                                            ) : password.length > 0 ? (
                                                <>
                                                    <path d="m6 6 12 12" />
                                                    <path d="M18 6 6 18" />
                                                </>
                                            ) : (
                                                <circle cx="12" cy="12" r="3" />
                                            )}
                                        </svg>

                                        <span className="sr-only">
                                            {valid ? "Met: " : "Not met: "}
                                        </span>

                                        {requirement.label}

                                    </li>
                                );
                            })}

                        </ul>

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
                            disabled={loading}
                            aria-invalid={confirmationInvalid}
                            aria-describedby="confirmation-feedback"
                            className="aria-invalid:border-red-500"
                        />

                        <div
                            id="confirmation-feedback"
                            aria-live="polite"
                            className="mt-2 min-h-4 text-xs"
                        >

                            {confirmationInvalid && (
                                <p className="flex items-center gap-2 text-red-400">

                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    >
                                        <path d="m6 6 12 12" />
                                        <path d="M18 6 6 18" />
                                    </svg>

                                    Passwords do not match

                                </p>
                            )}

                            {passwordsMatch && (
                                <p className="flex items-center gap-2 text-green-400">

                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    >
                                        <path d="m5 12 4 4L19 6" />
                                    </svg>

                                    Passwords match

                                </p>
                            )}

                        </div>

                    </div>

                    {/* Registration error */}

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
                        disabled={!canSubmit}
                        className="w-full cursor-pointer rounded bg-orange-500 p-3 font-medium text-black transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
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