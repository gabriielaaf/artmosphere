# Social Connections

> Branch: `feat/social-connections`

This branch implements the social connection module of Artmosphere, allowing users to discover, follow and connect with other users while respecting their profile privacy settings.

## Implemented Features

### User Discovery

- User search by username and display name.
- Case-insensitive search for basic Latin characters.
- Debounced search requests.
- Display of user avatars, display names and usernames.
- Identification of private profiles.
- Exclusion of the authenticated user from search results.
- Preservation of search queries during profile navigation.

### Follow and Unfollow

- Directional relationships between users.
- Immediate following of public profiles.
- Follow requests for private profiles.
- Unfollowing of existing connections.
- Cancellation of pending follow requests.
- Prevention of duplicate relationships and self-following.
- Reusable follow button with dynamic relationship states.

### Follow Request Management

- Dedicated page for received follow requests.
- Acceptance and rejection of pending requests.
- Restriction of request management to the recipient.
- Automatic removal of processed requests from the interface.
- Handling of requests that are no longer available.
- Restricted access to follow request management for public profiles.

### Profile Privacy

- Basic profile information visible to all authenticated users.
- Unrestricted access to public profile content.
- Restricted access to private profile content.
- Content access for accepted followers and profile owners.
- Reusable backend utility for relationship-based access control.
- Dynamic privacy indicators following relationship changes.

### Profile Visibility Transitions

- Automatic acceptance of pending requests when a private profile becomes public.
- Preservation of existing followers when a public profile becomes private.
- Atomic profile updates and request acceptance using D1 batch transactions.
- Conditional display of follow request management based on profile visibility.

### Followers and Following

- Dedicated followers and following lists.
- Display of user avatars and profile information.
- Navigation between connection lists and user profiles.
- Exclusion of pending relationships.
- Privacy-based access control for connection lists.
- Empty states for profiles without connections.

### Social Counters

- Followers and following counters on user profiles.
- Database-driven counters using SQL aggregate functions.
- Exclusive counting of accepted relationships.
- Counter visibility on both public and private profiles.
- Dynamic counter updates after follow and unfollow operations.
- Clickable counters based on profile access permissions.

## Database

One relational table was implemented using Cloudflare D1:

| Table | Description |
| ----- | ----------- |
| `follows` | Stores directional user relationships, relationship states and timestamps. |

The database schema includes a composite primary key, foreign keys, cascading deletion, status validation, self-follow prevention and indexes for efficient relationship queries.

Relationships support two persistent states: `pending` and `accepted`. Cancelled requests, rejected requests and removed connections are deleted from the database.

## API Endpoints

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| GET | `/api/users/search` | Search users |
| GET | `/api/users/:username/follow` | Retrieve relationship status |
| POST | `/api/users/:username/follow` | Follow a user or send a request |
| DELETE | `/api/users/:username/follow` | Unfollow a user or cancel a request |
| GET | `/api/users/follow-requests` | Retrieve received follow requests |
| PATCH | `/api/users/follow-requests/:username` | Accept a follow request |
| DELETE | `/api/users/follow-requests/:username` | Reject a follow request |
| GET | `/api/users/:username/followers` | Retrieve followers |
| GET | `/api/users/:username/following` | Retrieve following users |

Existing profile endpoints were extended to support social counters, relationship-based access control and automatic handling of profile visibility transitions.

## Middleware

| Middleware | Responsibility |
| ---------- | -------------- |
| `requireAuth` | Validates user sessions |
| `csrfProtection` | Validates request origins |

Additional server-side authorization is implemented through the reusable `canViewProfileContent` utility, which determines access permissions based on profile visibility and relationship status.

## Cloudflare Services

| Service | Implementation |
| ------- | -------------- |
| Workers | Social connection API execution and access control |
| D1 | Relationship storage, social counters and atomic visibility transitions |
| R2 | Profile image retrieval in search results, requests and connection lists |

## Technologies

- TypeScript
- React
- React Router
- Tailwind CSS
- Hono
- Zod
- SQLite
- Cloudflare Workers
- Cloudflare Wrangler

## Testing

The following functionalities were manually tested in the local development environment:

- [x] User search
- [x] Search query preservation
- [x] Database constraints and relationship integrity
- [x] Public profile following
- [x] Private profile follow requests
- [x] Duplicate relationship prevention
- [x] Self-follow prevention
- [x] Follow and unfollow operations
- [x] Follow request cancellation
- [x] Follow request acceptance and rejection
- [x] Relationship-based profile access
- [x] Followers and following lists
- [x] Conditional follow request visibility
- [x] Automatic acceptance during profile visibility transitions
- [x] Followers and following counter validation
- [x] TypeScript compilation
- [x] ESLint validation

## Status

Social connection module implemented for local development. Final validation, production deployment, real-time social updates and automated integration testing are pending.