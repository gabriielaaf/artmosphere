import { Link } from "react-router-dom";
import { formatArtists, formatTrackDuration } from "../services/music";
import type { MusicSearchItem } from "../services/music";

export default function MusicCard({ item }: { item: MusicSearchItem }) {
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

    const content = (
        <>
            <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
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

            <div className="mt-3">
                <h3 className="break-words font-semibold text-white group-hover:text-orange-500">
                    {title}
                </h3>

                <p className="mt-1 text-sm text-neutral-400">
                    {subtitle}
                </p>

                {information && (
                    <p className="mt-1 text-xs capitalize text-neutral-500">
                        {information}
                    </p>
                )}

                {item.type === "track" && item.explicit && (
                    <span className="mt-2 inline-block rounded bg-neutral-700 px-1.5 py-0.5 text-xs text-neutral-300">
                        Explicit
                    </span>
                )}
            </div>
        </>
    );

    return (
        <article className="min-w-0">
            {item.type === "track" ? (
                <a
                    href={item.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                >
                    {content}
                </a>
            ) : (
                <Link
                    to={`/music/${item.type}s/${item.id}`}
                    className="group block"
                >
                    {content}
                </Link>
            )}

            <a
                href={item.spotify_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs text-neutral-400 hover:text-white"
            >
                Open Spotify ↗
            </a>
        </article>
    );
}