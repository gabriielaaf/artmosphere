import { useEffect, useState } from "react";
import { searchUsers } from "../services/users";
import type { UserSearchResult } from "../services/users";

const SEARCH_DEBOUNCE = 350;

export default function useUserSearch(query: string) {
    const [users, setUsers] = useState<UserSearchResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [unauthenticated, setUnauthenticated] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            try {
                const results = await searchUsers(
                    query,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (results === null) {
                    setUnauthenticated(true);
                    return;
                }

                setUsers(results);
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong"
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, SEARCH_DEBOUNCE);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [query]);

    return {
        users,
        loading,
        error,
        unauthenticated,
    };
}