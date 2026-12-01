# Cultural Discovery — Movies & Series

> Branch: `feat/cultural-discovery`

This branch implements the movie and series discovery module of Artmosphere, allowing users to discover, search and explore cultural content through external API integration, normalized data models and relational persistence using Cloudflare services.

## Implemented Features

### External API Integration

- Integration with The Movie Database (TMDB).
- Server-side API authentication using protected credentials.
- Reusable HTTP client with centralized error handling.
- Separate API clients for movies and series.
- Data normalization through dedicated mappers.
- Poster, backdrop and contributor image integration.

### Movie Discovery

- Weekly trending movies.
- Popular and top-rated movies.
- Automatic search by movie title.
- Filtering by genre and release year.
- Sorting by popularity, rating and release date.
- Paginated search and discovery results.

### Series Discovery

- Weekly trending series.
- Popular and top-rated series.
- Automatic search by series title.
- Filtering by genre and first air year.
- Sorting by popularity, rating and first air date.
- Paginated search and discovery results.

### Movie Details

- Dedicated movie details page.
- Movie posters and backdrops.
- Overview, release year, runtime and genres.
- Director and writer information.
- Cast information with character names.
- Expandable cast list.

### Series Details

- Dedicated series details page.
- Series posters and backdrops.
- Overview, first air year and genres.
- Representative episode runtime.
- Number of seasons and episodes.
- Production status.
- Series creator information.
- Aggregated cast information across seasons.
- Multiple character grouping per actor.
- Expandable cast list.

### Cultural Data Architecture

- Shared cultural item representation.
- Separate movie and series data models.
- Separation between external API types and internal application types.
- Dedicated clients, mappers, repositories, schemas and routes.
- Shared contributor and contribution models.
- Unique external references for cultural items and contributors.

### Cultural Persistence

- Relational persistence using Cloudflare D1.
- Movie and series creation and updates.
- Duplicate prevention through unique external references.
- Transactional cultural item persistence using database batches.
- Genre association management.
- Shared contributor persistence across cultural categories.
- Contributor role association.
- Cultural item retrieval through internal identifiers and external references.
- On-demand persistence architecture for future cultural interactions.

### Search Interface

- Integrated discovery and search pages.
- Automatic search with a 350 ms debounce.
- Automatic filter application.
- Request cancellation using AbortController.
- Pagination controls.
- Loading, error and empty result states.
- Missing image and metadata handling.

## Database

The cultural database schema was implemented using Cloudflare D1.

The following tables support the movie and series integration:

| Table | Description |
| --- | --- |
| `cultural_items` | Stores shared cultural item information. |
| `movies` | Stores movie-specific attributes. |
| `tv_shows` | Stores series-specific attributes. |
| `cultural_item_genres` | Associates genres with cultural items. |
| `contributors` | Stores people and groups associated with cultural items. |
| `contributions` | Associates contributors with cultural items and their roles. |
| `external_references` | Stores external cultural item identifiers. |
| `contributor_external_references` | Stores external contributor identifiers. |

The database schema includes primary keys, foreign keys, unique constraints, indexes, cascading deletion and triggers to enforce cultural item specialization.

Additional tables for albums, tracks and books were created as part of the shared cultural database schema, preparing the application for future integrations.

## API Endpoints

### Movies

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/movies/search` | Search movies by title |
| GET | `/api/movies/trending` | Retrieve trending movies |
| GET | `/api/movies/popular` | Retrieve popular movies |
| GET | `/api/movies/top-rated` | Retrieve top-rated movies |
| GET | `/api/movies/discover` | Discover movies using filters |
| GET | `/api/movies/genres` | Retrieve available movie genres |
| GET | `/api/movies/:id` | Retrieve movie details |
| GET | `/api/movies/:id/credits` | Retrieve movie contributors |

### Series

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/series/search` | Search series by title |
| GET | `/api/series/trending` | Retrieve trending series |
| GET | `/api/series/popular` | Retrieve popular series |
| GET | `/api/series/top-rated` | Retrieve top-rated series |
| GET | `/api/series/discover` | Discover series using filters |
| GET | `/api/series/genres` | Retrieve available series genres |
| GET | `/api/series/:id` | Retrieve series details |
| GET | `/api/series/:id/credits` | Retrieve series creators and cast |

## Middleware

| Middleware | Responsibility |
| --- | --- |
| `requireAuth` | Restricts cultural API access to authenticated users |
| `csrfProtection` | Validates request origins for unsafe HTTP methods |

## External Services

| Service | Implementation |
| --- | --- |
| TMDB API | Movie and series metadata, discovery, search and credits |
| TMDB Image API | Posters, backdrops and contributor images |

## Cloudflare Services

| Service | Implementation |
| --- | --- |
| Workers | Cultural API execution and external API communication |
| D1 | Cultural items, contributors and external reference persistence |
| Worker Secrets | Secure external API credential configuration |

## Technologies

- TypeScript
- React
- React Router
- Tailwind CSS
- Hono
- Zod
- SQLite
- Fetch API
- TMDB API
- Cloudflare Workers
- Cloudflare D1
- Cloudflare Wrangler

## Testing

The following functionalities were implemented and evaluated in the local development environment:

- [x] TMDB API authentication
- [x] Cultural database schema validation
- [x] Movie search and discovery
- [x] Movie details retrieval
- [x] Movie contributor retrieval
- [x] Movie persistence and duplicate prevention
- [x] Contributor and contribution persistence
- [x] Series search endpoint
- [x] Series discovery endpoints
- [x] Series details endpoint
- [x] Series credits endpoint
- [x] Series genre retrieval
- [x] Movie discovery interface
- [x] TypeScript compilation after integration refactoring
- [x] ESLint validation after integration refactoring
- [x] Production build after integration refactoring
- [x] Final movie and series frontend validation
- [x] Series persistence runtime validation
- [x] Final production build
- [ ] Automated integration tests
- [ ] External API failure and rate limit testing

## Status

Movie and series discovery integrations implemented for local development. Final integration validation, cultural metadata caching, external API attribution and production configuration are pending.

Music and book integrations will be developed in subsequent branches.