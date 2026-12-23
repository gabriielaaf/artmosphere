import { useOutletContext } from "react-router-dom";
import type { Profile } from "../services/profile";
import PostFeed from "../components/PostFeed";

interface HomeProps {
    feed?: "for-you" | "following";
}

export default function Home({
    feed = "for-you",
}: HomeProps) {
    const profile = useOutletContext<Profile>();

    return (
        <main className="min-h-[calc(100dvh-80px)] bg-background text-foreground sm:min-h-[calc(100dvh-88px)]">

            <section
                aria-label={
                    feed === "following"
                        ? "Following feed"
                        : "Personalized feed"
                }
                className="mx-auto w-full max-w-[560px] px-4 pt-2 pb-14 sm:px-0"
            >

                <h1 className="sr-only">
                    {feed === "following" ? "Following" : "For You"}
                </h1>

                <PostFeed
                    key={`${feed}:${profile.user_id}`}
                    feed={feed}
                />

            </section>

        </main>
    );
}