import { Link, useOutletContext } from "react-router-dom";
import type { Profile } from "../services/profile";
import PeopleSearch from "../components/PeopleSearch";

interface HomeProps {
    feed?: "for-you" | "following";
}

const categories = [
    {
        label: "Movies",
        path: "/discover/movies",
        icon: [
            "M3 9h18v12H3z",
            "m3 9-1-5 18-3 1 5Z",
            "m7 3 3 5",
            "m14 2 3 5",
        ],
    },
    {
        label: "Series",
        path: "/discover/series",
        icon: [
            "M2 3h20v14H2z",
            "M8 21h8",
            "M12 17v4",
        ],
    },
    {
        label: "Music",
        path: "/discover/music",
        icon: [
            "M9 18V5l12-3v13",
            "M9 18a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z",
            "M21 15a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z",
        ],
    },
    {
        label: "Books",
        path: "/discover/books",
        icon: [
            "M12 6v15",
            "M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2",
            "M12 6c4-3 8-3 10-2v15c-4-1-7 0-10 2",
        ],
    },
];

export default function Home({
    feed = "for-you",
}: HomeProps) {
    const profile = useOutletContext<Profile>();

    const isFollowing = feed === "following";
    const username = encodeURIComponent(profile.username);

    return (
        <main className="grid min-h-[calc(100dvh-72px)] content-start bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(19rem,34%)] lg:content-stretch">

            {/* Social feed */}

            <section
                aria-label={isFollowing ? "Following feed" : "Personalized feed"}
                className="min-w-0 px-6 py-10 lg:px-10"
            >

                <h1 className="sr-only">
                    {isFollowing ? "Following" : "For You"}
                </h1>

                <div className="mx-auto max-w-3xl">

                    {/* Future posts */}

                    <div className="border-b border-border pb-8">

                        <p className="text-base leading-relaxed text-muted">
                            {isFollowing
                                ? "The social feed is not available yet. Posts from people you follow will appear here."
                                : "The personalized feed is not available yet. Posts based on your interests will appear here."}
                        </p>

                        {isFollowing ? (
                            <a
                                href="#people-search"
                                className="mt-4 inline-block text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                            >
                                Discover people
                            </a>
                        ) : (
                            <Link
                                to="/discover"
                                className="mt-4 inline-block text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                            >
                                Explore culture
                            </Link>
                        )}

                    </div>

                </div>

            </section>

            {/* Contextual panel */}

            <aside className="order-first min-w-0 bg-panel px-5 py-6 lg:order-none lg:border-l lg:border-border lg:px-8 lg:py-9 2xl:px-12">

                {/* People search */}

                <div className="border-b border-border pb-7">
                    <PeopleSearch />
                </div>

                {/* Social connections */}

                <section className="hidden border-b border-border py-8 lg:block">

                    <h2 className="mb-6 text-lg font-semibold 2xl:text-xl">
                        Your network
                    </h2>

                    <div className="space-y-5">

                        <Link
                            to={`/profile/${username}/connections/followers`}
                            className="flex items-center justify-between text-base transition-colors hover:text-primary"
                        >
                            <span>Followers</span>

                            <span className="text-muted">
                                {profile.followers_count}
                            </span>
                        </Link>

                        <Link
                            to={`/profile/${username}/connections/following`}
                            className="flex items-center justify-between text-base transition-colors hover:text-primary"
                        >
                            <span>Following</span>

                            <span className="text-muted">
                                {profile.following_count}
                            </span>
                        </Link>

                    </div>

                </section>

                {/* Cultural categories */}

                <section className="hidden py-8 lg:block">

                    <h2 className="mb-5 text-lg font-semibold 2xl:text-xl">
                        Explore culture
                    </h2>

                    <div className="space-y-1">

                        {categories.map(category => (
                            <Link
                                key={category.path}
                                to={category.path}
                                className="group flex items-center gap-4 rounded-md py-3 text-base transition-colors hover:text-primary"
                            >

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-6 w-6 shrink-0"
                                    aria-hidden="true"
                                >
                                    {category.icon.map((path, index) => (
                                        <path
                                            key={index}
                                            d={path}
                                        />
                                    ))}
                                </svg>

                                <span className="flex-1">
                                    {category.label}
                                </span>

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4 text-muted transition-colors group-hover:text-primary"
                                    aria-hidden="true"
                                >
                                    <path d="m9 18 6-6-6-6" />
                                </svg>

                            </Link>
                        ))}

                    </div>

                </section>

            </aside>

        </main>
    );
}