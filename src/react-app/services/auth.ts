import { clearCulturalCache } from "./api";

interface RegisterData {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    turnstileToken: string;
}

interface LoginData {
    identifier: string;
    password: string;
    turnstileToken: string;
}

export interface AuthUser {
    id: number;
    username: string;
    email: string;
}

export async function register(data: RegisterData) {
    const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Registration failed");
    }

    clearCulturalCache();

    return result as {
        message: string;
        user: AuthUser;
    };
}

export async function login(data: LoginData) {
    const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Login failed");
    }

    clearCulturalCache();

    return result as {
        message: string;
        user: AuthUser;
    };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
    const response = await fetch("/api/auth/me");

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Unable to retrieve user");
    }

    const result = await response.json();

    return result.user;
}

export async function logout(): Promise<void> {
    const response = await fetch("/api/auth/logout", {
        method: "POST",
    });

    if (!response.ok) {
        throw new Error("Logout failed");
    }

    clearCulturalCache();
}