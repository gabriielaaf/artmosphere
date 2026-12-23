import { Link } from "react-router-dom";
import { formatArtists, formatTrackDuration } from "../services/music";
import type { MusicSearchItem } from "../services/music";

export default function MusicCard({
    item,
}: {
    item: MusicSearchItem;
}) {
    const title = item.type === "artist"
        ? item.name
        : item.title;

    const subtitle = item.type === "artist"
        ? "Artist"
        : formatArtists(item.artists);

    const information = item.type === "album"
        ? [
            item.album_type,
            item.release_date?.slice(0, 4),
        ].filter(Boolean).join(" · ")
        : item.type === "track"
            ? formatTrackDuration(item.duration)
            : "";

    return (
        <article className="min-w-0">

            <Link
                to={`/music/${item.type}s/${item.id}`}
                className="group block"
            >

                {/* Artwork */}

                <div className="relative aspect-square overflow-hidden rounded-md bg-surface-hover">

                    <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">
                        No image available
                    </div>

                    {item.image_url && (

                        <img
                            key={item.image_url}
                            src={item.image_url}
                            alt={title}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-contain"
                            onError={event => {
                                event.currentTarget.style.display = "none";
                            }}
                        />

                    )}

                </div>

                {/* Information */}

                <div className="mt-2">

                    <h3
                        title={title}
                        className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary"
                    >
                        {title}
                    </h3>

                    <p
                        title={subtitle}
                        className="mt-1 truncate text-xs text-muted"
                    >
                        {subtitle}
                    </p>

                </div>

            </Link>

            {/* Additional information and Spotify link */}

            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">

                {(information || (item.type === "track" && item.explicit)) && (

                    <div className="flex flex-wrap items-center gap-2 text-muted">

                        {information && (
                            <span className="capitalize">
                                {information}
                            </span>
                        )}

                        {item.type === "track" && item.explicit && (
                            <span className="text-muted">
                                Explicit
                            </span>
                        )}

                    </div>

                )}

                <a
                    href={item.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-muted transition-colors hover:text-foreground"
                >
                    Open Spotify ↗
                </a>

            </div>

        </article>
    );
}