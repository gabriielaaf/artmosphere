# Music Integration

> Branch: `feat/music-integration`

This branch implements the music discovery module of Artmosphere, allowing authenticated users to discover, search and explore artists, albums and tracks through the Spotify Web API. It also introduces reusable frontend components and custom React hooks to improve the organization and maintainability of the discovery system.

## Implemented Features

### Spotify Integration

- Integration with the Spotify Web API.
- Authentication using the Client Credentials Flow.
- Server-side access token generation and management.
- In-memory access token caching with expiration handling.
- Secure storage of API credentials using environment secrets.
- Shared HTTP client for Spotify API requests.
- Request timeouts and external API error handling.
- Type-safe API responses and normalized data mapping.
- MusicBrainz and Cover Art Archive exploration during the initial implementation.

### Artist Discovery

- Dedicated artist discovery page.
- Discovery sections organized by musical genre.
- Dynamic artist search starting from the first character.
- Genre and release period filters.
- Paginated search results.
- Artist images and available genre information.
- Detailed artist pages.
- Paginated artist discography.
- Navigation between artists and their albums.

### Album Discovery

- Dedicated album discovery page.
- New release discovery.
- Album discovery sections organized by decade.
- Dynamic album search.
- Artist name and release period filters.
- Album covers and release dates.
- Album type and track count information.
- Detailed album pages.
- Paginated album tracklists.
- Navigation between albums, artists and tracks.

### Track Discovery

- Dedicated track discovery page.
- Discovery sections organized by musical genre.
- Dynamic track search.
- Genre, artist and release period filters.
- Track covers, titles and artist information.
- Track duration formatting.
- Explicit content identification.
- Detailed track pages.
- Track and disc number information.
- Navigation between tracks, artists and their associated albums.

### Search and Filtering

- Live search with a 500-millisecond debounce for music.
- Search starting from the first character.
- Combination of supported Spotify search filters.
- Paginated search results.
- Active filter indicators.
- Search and filter reset functionality.
- Cancellation of outdated requests using AbortController.
- Independent loading of discovery sections.
- Preservation of discovery results while the corresponding page remains mounted.
- Loading skeletons, empty states and error messages.
- Retry functionality for failed music requests.

### Music Navigation

- Separate discovery routes for artists, albums and tracks.
- Automatic redirection to the artist discovery page.
- Internal navigation between music entities.
- Direct links to artist, album and track details.
- Navigation from artist discographies to album details.
- Navigation from album tracklists to track details.
- Navigation from tracks to their artists and associated albums.

### Spotify Attribution

- Spotify logo displayed within the music interface.
- Direct links to the original Spotify content.
- Display of available artwork without cropping.
- Fallback placeholders for unavailable images.

### Frontend Refactoring

- Separation of music discovery into dedicated pages.
- Reusable components for music cards and discovery sections.
- Separation of search logic from visual presentation.
- Shared discovery hook for movies and television series.
- Dedicated search hook for user discovery.
- Reduction of duplicated search and filtering logic.
- Consistent organization of services, hooks, components and pages.
- User search enabled from the first character.

## Database

The existing cultural database schema supports music-related entities through the following tables:

| Table | Description |
| --- | --- |
| `cultural_items` | Stores common information about cultural items. |
| `albums` | Stores album-specific information. |
| `tracks` | Stores track-specific information. |
| `album_tracks` | Represents relationships between albums and tracks. |
| `contributors` | Stores information about artists and other contributors. |
| `contributions` | Associates contributors with cultural items and their roles. |
| `external_references` | Associates cultural items with external API identifiers. |
| `contributor_external_references` | Associates contributors with external API identifiers. |
| `cultural_item_genres` | Stores genres associated with cultural items. |

The existing schema was preserved without introducing additional database migrations.

Spotify content is currently retrieved directly from the external API and is not persistently stored in Cloudflare D1. Music persistence remains pending further evaluation of Spotify's usage requirements.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/music/artists/search` | Search artists |
| GET | `/api/music/albums/search` | Search albums |
| GET | `/api/music/tracks/search` | Search tracks |
| GET | `/api/music/artists/:id` | Retrieve artist details |
| GET | `/api/music/artists/:id/albums` | Retrieve artist discography |
| GET | `/api/music/albums/:id` | Retrieve album details |
| GET | `/api/music/albums/:id/tracks` | Retrieve album tracklist |
| GET | `/api/music/tracks/:id` | Retrieve track details |

All music endpoints are protected by authentication middleware and use Zod for request parameter validation.

## Frontend Routes

| Route | Description |
| --- | --- |
| `/discover/music` | Music discovery entry point |
| `/discover/music/artists` | Artist discovery |
| `/discover/music/albums` | Album discovery |
| `/discover/music/tracks` | Track discovery |
| `/music/artists/:id` | Artist details |
| `/music/albums/:id` | Album details |
| `/music/tracks/:id` | Track details |

## Reusable Components

| Component | Responsibility |
| --- | --- |
| `MusicCard` | Displays artists, albums and tracks |
| `MusicDiscovery` | Provides the shared music discovery interface |
| `MusicSection` | Loads and displays individual discovery sections |
| `MusicSkeleton` | Provides loading placeholders for music content |

## Custom Hooks

| Hook | Responsibility |
| --- | --- |
| `useMusicSearch` | Music search, filters, debounce and pagination |
| `useMediaDiscovery` | Shared discovery and search logic for movies and television series |
| `useUserSearch` | User search, debounce and request state management |

## Cloudflare Services

| Service | Implementation |
| --- | --- |
| Workers | Music API execution and external API communication |
| Workers Secrets | Secure management of Spotify API credentials |
| D1 | Existing cultural database schema |
| Workers KV | Namespace configured for future cultural data caching |

Spotify metadata is not currently cached in Workers KV.

## Environment Variables

The following additional secrets are required for local development:

| Variable | Description |
| --- | --- |
| `SPOTIFY_CLIENT_ID` | Spotify application client identifier |
| `SPOTIFY_CLIENT_SECRET` | Spotify application client secret |

Credentials must remain server-side and must not be committed to the repository.

## Technologies

- TypeScript
- React
- React Router
- Tailwind CSS
- Hono
- Zod
- SQLite
- Spotify Web API
- Cloudflare Workers
- Cloudflare D1
- Cloudflare Workers KV
- Cloudflare Wrangler

## Testing

The following functionalities were implemented and evaluated in the local development environment:

- [x] Spotify API authentication
- [x] Spotify access token retrieval
- [x] Artist search
- [x] Album search
- [x] Track search
- [x] Artist image retrieval
- [x] Artist details
- [x] Artist discography
- [x] Artist discovery sections
- [x] Track discovery
- [x] TypeScript compilation
- [x] Cloudflare Worker production build
- [x] React production build
- [x] ESLint validation without errors
- [x] Complete album details validation
- [x] Complete track details validation
- [x] End-to-end navigation validation
- [x] Comprehensive search filter validation
- [ ] Automated integration tests
- [ ] Production configuration and validation

ESLint currently reports one existing warning in the `FollowButton` component. Production builds complete successfully.

## Limitations

- Music discovery sections are based on Spotify search results rather than streaming popularity rankings.
- Artist genre information depends on its availability through the external API.
- Audio playback and Spotify account integration are outside the current scope.
- Spotify metadata is not persistently stored.
- API availability and request limits depend on Spotify.
- Spotify licensing and content integration requirements must be reviewed before public deployment.

## Status

Music discovery and entity navigation have been implemented for local development, including dedicated artist, album and track pages.

TypeScript compilation and production builds have completed successfully. Final runtime validation, automated testing and Spotify licensing verification remain pending.

The Spotify integration remains experimental until its usage requirements have been clarified.  