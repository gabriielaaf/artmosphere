import { Link } from "react-router-dom";
import type { MovieSummary } from "../services/movies";

interface MovieCardProps {
    movie: MovieSummary;
}

export default function MovieCard({ movie }: MovieCardProps) {
    const year = movie.release_date?.slice(0, 4);

    return (
        <Link
            to={`/movies/${movie.id}`}
            className="group block min-w-0"
        >
            <article>
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                        No poster available
                    </div>

                    {movie.image_url && (
                        <img
                            key={movie.image_url}
                            src={movie.image_url}
                            alt={movie.title}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}
                </div>

                <div className="mt-3">
                    <h3 className="truncate font-semibold text-white group-hover:text-orange-500">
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
        </Link>
    );
}