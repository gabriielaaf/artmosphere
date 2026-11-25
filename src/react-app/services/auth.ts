interface RegisterData {
    username: string;
    email: string;
    password: string;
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

    return result;
}