import type { MovieSummary } from "../services/movies";

interface MovieCardProps {
    movie: MovieSummary;
}

export default function MovieCard({ movie }: MovieCardProps) {
    const year = movie.release_date?.slice(0, 4);

    return (
        <article className="min-w-0">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                    No poster available
                </div>

                {movie.image_url && (
                    <img
                        src={movie.image_url}
                        alt={movie.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                        onError={(event) => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                )}
            </div>

            <div className="mt-3">
                <h3 className="truncate font-semibold text-white">
                    {movie.title}
                </h3>

                <p className="mt-1 text-sm text-neutral-400">
                    {year ?? "Unknown year"}
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                    {movie.genres.slice(0, 2).join(" · ")}
                </p>
            </div>
        </article>
    );
}