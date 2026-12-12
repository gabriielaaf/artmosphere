import { useEffect, useRef, useState } from "react";
import { likePost, unlikePost } from "../services/posts";
import PostLikesModal from "./PostLikesModal";
import type { PostLikeState } from "../../shared/types/post.types";

interface Props {
    postId: number;
    likesCount: number;
    likedByMe: boolean;
}

export default function PostInteractions({
    postId,
    likesCount,
    likedByMe,
}: Props) {
    const [state, setState] = useState<PostLikeState>({
        likes_count: likesCount,
        liked_by_me: likedByMe,
    });

    const [updating, setUpdating] = useState(false);
    const [showLikes, setShowLikes] = useState(false);
    const [error, setError] = useState("");

    const pendingRef = useRef(false);

    // Synchronize with publication data

    useEffect(() => {
        setState({
            likes_count: likesCount,
            liked_by_me: likedByMe,
        });
    }, [postId, likesCount, likedByMe]);

    // Like or unlike publication

    async function handleLike() {
        if (pendingRef.current) return;

        pendingRef.current = true;

        const previousState = state;
        const nextLiked = !previousState.liked_by_me;

        setUpdating(true);
        setError("");

        // Optimistic update

        setState({
            liked_by_me: nextLiked,
            likes_count: Math.max(
                0,
                previousState.likes_count + (nextLiked ? 1 : -1)
            ),
        });

        try {

            // Synchronize with server response

            const result = nextLiked
                ? await likePost(postId)
                : await unlikePost(postId);

            setState(result);

        } catch (error) {

            // Restore previous state

            setState(previousState);

            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to update your like."
            );

        } finally {
            pendingRef.current = false;
            setUpdating(false);
        }
    }

    return (
        <section
            aria-label="Publication interactions"
            className="mt-4"
        >

            <div className="flex items-center gap-6">

                {/* Publication likes */}

                <div className="flex items-center gap-2">

                    <button
                        type="button"
                        aria-label={state.liked_by_me ? "Unlike post" : "Like post"}
                        aria-pressed={state.liked_by_me}
                        disabled={updating}
                        onClick={() => void handleLike()}
                        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors disabled:cursor-default ${
                            state.liked_by_me
                                ? "text-primary hover:bg-primary/10"
                                : "text-muted hover:bg-primary/10 hover:text-primary"
                        }`}
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill={state.liked_by_me ? "currentColor" : "none"}
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6"
                            aria-hidden="true"
                        >
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
                        </svg>

                    </button>

                    {/* Open list of likes */}

                    <button
                        type="button"
                        aria-label={`View ${state.likes_count} likes`}
                        aria-haspopup="dialog"
                        disabled={updating}
                        onClick={() => setShowLikes(true)}
                        className="cursor-pointer text-sm tabular-nums text-muted transition-colors hover:text-foreground disabled:cursor-default"
                    >
                        {state.likes_count}
                    </button>

                </div>

            </div>

            {/* Interaction error */}

            {error && (

                <p role="alert" className="mt-2 text-xs text-red-400">
                    {error}
                </p>

            )}

            {/* Publication likes modal */}

            {showLikes && (

                <PostLikesModal
                    postId={postId}
                    onClose={() => setShowLikes(false)}
                />

            )}

        </section>
    );
}