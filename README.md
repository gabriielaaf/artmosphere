# Authentication

> Branch: `feat/authentication`

This branch implements the authentication module of Artmosphere,
providing user registration, login, logout, session management
and security mechanisms using Cloudflare services.

## Implemented Features

### User Authentication

- User registration with unique usernames and email addresses.
- User login with email and password.
- User logout and session invalidation.
- Persistent authentication across page reloads.
- Protected routes for authenticated users.
- Input validation and normalization using Zod.

### Password Security

- Password hashing using scrypt.
- Cryptographically secure random salts.
- Timing-safe password comparison.
- Dummy hash verification to mitigate account enumeration through timing attacks.
- Minimum password length of 15 characters during registration.

### Session Management

- Cryptographically secure session token generation.
- SHA-256 hashing of session tokens before database storage.
- Seven-day session lifetime.
- HttpOnly and SameSite cookies.
- Secure cookies over HTTPS.
- Session validation through reusable authentication middleware.

### Cloudflare Turnstile

- Bot protection during registration and login.
- Reusable React Turnstile component.
- Server-side token validation through the Siteverify API.
- Automatic token renewal after authentication attempts.
- Local development using Cloudflare test credentials.

### Rate Limiting

- Reusable rate limiting middleware.
- Independent rate limiters for registration and login.
- Registration: 5 requests per minute per IP.
- Login: 10 requests per minute per IP.
- HTTP 429 responses when request limits are exceeded.

### CSRF Protection

- Global CSRF protection middleware for API routes.
- Same-origin validation for unsafe HTTP methods.
- Rejection of requests with missing or unauthorized origins.

### Automatic Session Cleanup

- Scheduled cleanup using Cloudflare Cron Triggers.
- Hourly deletion of expired sessions.
- Preservation of active sessions.
- Database indexing to support efficient cleanup operations.

## Database

Two relational tables were implemented using Cloudflare D1:

| Table | Description |
| --- | --- |
| `users` | Stores user account information and password hashes. |
| `sessions` | Stores hashed session tokens and expiration timestamps. |

The database schema includes primary keys, foreign keys,
unique constraints, indexes and cascading deletion.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | Invalidate the current session |
| GET | `/api/auth/me` | Retrieve the authenticated user |

## Middleware

| Middleware | Responsibility |
| --- | --- |
| `requireAuth` | Validates user sessions |
| `rateLimit` | Restricts excessive requests |
| `csrfProtection` | Validates request origins |

## Cloudflare Services

| Service | Implementation |
| --- | --- |
| Workers | Authentication API execution |
| D1 | User and session storage |
| Turnstile | Bot protection |
| Rate Limiting API | Authentication request throttling |
| Cron Triggers | Automatic session cleanup |

## Technologies

- TypeScript
- React
- Hono
- Zod
- SQLite
- Cloudflare Workers
- Cloudflare Wrangler

## Testing

The following functionalities were manually tested
in the local development environment:

- [x] User registration
- [x] User login and logout
- [x] Session persistence
- [x] Authentication middleware
- [x] Turnstile integration with test credentials
- [x] Registration rate limiting
- [x] Login rate limiting
- [x] CSRF protection
- [x] Expired session deletion
- [x] Active session preservation
- [x] TypeScript compilation
- [x] ESLint validation

## Status

Authentication module completed for local development.
Production security configuration and validation are pending.