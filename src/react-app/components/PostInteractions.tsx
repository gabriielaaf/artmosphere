import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { likePost, unlikePost } from "../services/posts";
import PostLikesModal from "./PostLikesModal";
import PostCommentsModal from "./PostCommentsModal";
import type { PostLikeState, PostComment, PostCommentState } from "../../shared/types/post.types";
import type { Profile } from "../services/profile";

interface Props {
    postId: number;
    likesCount: number;
    likedByMe: boolean;
    commentsCount: number;
    latestComment: PostComment | null;
}

export default function PostInteractions({
    postId,
    likesCount,
    likedByMe,
    commentsCount,
    latestComment,
}: Props) {
    const viewer = useOutletContext<Profile>();

    // Likes state

    const [state, setState] = useState<PostLikeState>({
        likes_count: likesCount,
        liked_by_me: likedByMe,
    });

    // Comments state

    const [commentState, setCommentState] = useState<PostCommentState>({
        comments_count: commentsCount,
        latest_comment: latestComment,
    });

    // Interaction state

    const [updating, setUpdating] = useState(false);
    const [showLikes, setShowLikes] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [error, setError] = useState("");

    const pendingRef = useRef(false);

    // Synchronize likes with publication data

    useEffect(() => {
        if (pendingRef.current) return;

        setState({
            likes_count: likesCount,
            liked_by_me: likedByMe,
        });
    }, [postId, likesCount, likedByMe]);

    // Synchronize comments with publication data

    useEffect(() => {
        setCommentState({
            comments_count: commentsCount,
            latest_comment: latestComment,
        });
    }, [postId, commentsCount, latestComment]);

    // Update comments after an interaction

    const handleCommentsChange = useCallback(
        (result: PostCommentState) => {
            setCommentState({
                comments_count: result.comments_count,
                latest_comment: result.latest_comment,
            });
        },
        []
    );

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
            const result = nextLiked
                ? await likePost(postId)
                : await unlikePost(postId);

            setState(result);

        } catch (error) {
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

    const preview = commentState.latest_comment;
    const totalComments = commentState.comments_count;

    return (
        <section
            aria-label="Publication interactions"
            className="mt-4"
        >

            {/* Interaction buttons */}

            <div className="flex items-center gap-5">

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

                {/* Publication comments */}

                <button
                    type="button"
                    aria-label={`View ${totalComments} comments`}
                    aria-haspopup="dialog"
                    onClick={() => setShowComments(true)}
                    className="group flex h-9 cursor-pointer items-center gap-2 text-muted transition-colors hover:text-primary"
                >

                    <div className="flex h-9 w-9 items-center justify-center rounded-full transition-colors group-hover:bg-primary/10">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6"
                            aria-hidden="true"
                        >
                            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                        </svg>

                    </div>

                    <span className="text-sm tabular-nums">
                        {totalComments}
                    </span>

                </button>

            </div>

            {/* Latest comment preview */}

            {preview && (

                <div className="mt-3 px-1">

                    <p className="line-clamp-2 whitespace-pre-wrap break-words text-sm leading-relaxed">

                        <Link
                            to={`/profile/${encodeURIComponent(preview.author.username)}`}
                            className="mr-2 font-semibold transition-colors hover:text-primary"
                        >
                            {preview.author.username}
                        </Link>

                        {preview.content}

                    </p>

                    <button
                        type="button"
                        onClick={() => setShowComments(true)}
                        className="mt-2 cursor-pointer text-xs text-muted transition-colors hover:text-foreground"
                    >
                        {totalComments === 1
                            ? "View comment"
                            : `View all ${totalComments} comments`}
                    </button>

                </div>

            )}

            {/* Interaction errors */}

            {error && (

                <p role="alert" className="mt-2 text-xs text-red-400">
                    {error}
                </p>

            )}

            {/* Likes modal */}

            {showLikes && (

                <PostLikesModal
                    postId={postId}
                    onClose={() => setShowLikes(false)}
                />

            )}

            {/* Comments modal */}

            {showComments && (

                <PostCommentsModal
                    postId={postId}
                    viewer={viewer}
                    onClose={() => setShowComments(false)}
                    onChange={handleCommentsChange}
                />

            )}

        </section>
    );
}