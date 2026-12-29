import { useOutletContext } from "react-router-dom";
import type { Profile } from "../services/profile";
import PostFeed from "../components/PostFeed";
import UserSuggestions from "../components/UserSuggestions";

interface HomeProps {
    feed?: "for-you" | "following";
}

export default function Home({
    feed = "for-you",
}: HomeProps) {
    const profile = useOutletContext<Profile>();

    return (
        <main className="min-h-[calc(100dvh-80px)] bg-background text-foreground sm:min-h-[calc(100dvh-88px)]">

            <div className="mx-auto flex w-full max-w-[1080px] justify-center gap-12 px-4 sm:px-6 xl:gap-16">

                {/* Feed */}

                <section
                    aria-label={
                        feed === "following"
                            ? "Following feed"
                            : "Personalized feed"
                    }
                    className="min-w-0 w-full max-w-[560px] pt-2 pb-14"
                >
                    <h1 className="sr-only">
                        {feed === "following" ? "Following" : "For You"}
                    </h1>

                    <PostFeed
                        key={`${feed}:${profile.user_id}`}
                        feed={feed}
                    />
                </section>

                {/* Suggested users */}

                {feed === "for-you" && (
                    <div className="hidden w-[280px] shrink-0 pt-5 xl:block">
                        <div className="sticky top-28">
                            <UserSuggestions profile={profile} />
                        </div>
                    </div>
                )}

            </div>
        </main>
    );
}