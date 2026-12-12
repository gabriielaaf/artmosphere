import { useEffect, useState } from "react";
import { checkAvailability } from "../services/auth";
import { usernameSchema, emailSchema } from "../../shared/schemas/registration.schema";
import type { RegistrationField } from "../../shared/schemas/registration.schema";

type AvailabilityStatus =
    | "idle"
    | "invalid"
    | "checking"
    | "available"
    | "taken"
    | "error";

interface AvailabilityResult {
    value: string;
    status: "available" | "taken" | "error";
}

const DEBOUNCE_MS = 600;

export default function useAvailability(field: RegistrationField) {
    const [value, setValue] = useState("");
    const [result, setResult] = useState<AvailabilityResult | null>(null);

    const schema = field === "username"
        ? usernameSchema
        : emailSchema;

    const validation = schema.safeParse(value);

    const normalizedValue = validation.success
        ? validation.data
        : null;

    // Check availability after typing stops

    useEffect(() => {
        if (normalizedValue === null) return;

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const available = await checkAvailability(
                    field,
                    normalizedValue,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setResult({
                        value,
                        status: available ? "available" : "taken",
                    });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setResult({
                        value,
                        status: "error",
                    });
                }
            }
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [field, value, normalizedValue]);

    function changeValue(nextValue: string) {
        if (nextValue === value) return;

        setValue(nextValue);
        setResult(null);
    }

    // Determine current validation status

    let status: AvailabilityStatus;

    if (!value) {
        status = "idle";
    } else if (!validation.success) {
        status = "invalid";
    } else if (result?.value !== value) {
        status = "checking";
    } else {
        status = result.status;
    }

    const fieldName = field === "username"
        ? "Username"
        : "Email";

    let message = "";

    switch (status) {
        case "invalid":
            message = validation.error?.issues[0]?.message
                ?? `Invalid ${field}`;
            break;

        case "checking":
            message = "Checking availability...";
            break;

        case "available":
            message = `${fieldName} is available`;
            break;

        case "taken":
            message = `${fieldName} is already in use`;
            break;

        case "error":
            message = "Unable to check availability. You can still submit.";
            break;
    }

    return {
        value,
        changeValue,
        status,
        message,
        valid: validation.success &&
            (status === "available" || status === "error"),
        invalid: status === "invalid" || status === "taken",
    };
}