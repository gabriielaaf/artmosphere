# User Profile

This branch implements the user profile management system for Artmosphere, allowing users to personalize their profiles, manage profile images, discover other users' profiles, and control their privacy settings.

## Implemented Features

### Profile Management

- View personal profile.
- Edit display name and biography.
- Display username and membership date.
- Automatically provide default profile information for new users.
- Validate profile information on both the frontend and backend.

### Profile Picture

- Upload a profile picture.
- Replace an existing profile picture.
- Remove a profile picture.
- Display the user's initial when no profile picture is available.
- Automatically update the interface after image operations.

### Cover Image

- Upload a cover image.
- Replace an existing cover image.
- Remove a cover image.
- Display a default background when no cover image is available.

### Image Management

- Store profile pictures and cover images using Cloudflare R2.
- Store image references in Cloudflare D1.
- Generate unique storage keys using UUIDs.
- Validate image formats using MIME types and file signatures.
- Support JPEG, PNG, and WebP images.
- Enforce a maximum image size of 5 MiB.
- Remove previous images after successful replacement.
- Remove image references when images are deleted.
- Prevent stale images using cache busting.
- Reuse image management logic for profile pictures and cover images.
- Protect against conflicting image updates.

### User Profiles

- View other users' profiles by username.
- Display profile pictures, cover images, biographies, and membership dates.
- Distinguish between profile owners and visitors.
- Restrict profile editing to the authenticated owner.
- Redirect users visiting their own username to their personal profile.
- Handle private profiles and nonexistent users.

### Privacy Settings

- Choose between public and private profile visibility.
- Update privacy settings through the profile editing form.
- Display the current visibility setting on the personal profile.
- Allow authenticated users to view public profiles.
- Restrict private profiles to their owners.
- Enforce privacy restrictions on profile information and image endpoints.

## Database

The profile management system uses Cloudflare D1.

### Profiles Table

A new `profiles` table was introduced through a database migration.

| Column | Type | Description |
| --- | --- | --- |
| user_id | INTEGER | Primary key and foreign key referencing users |
| display_name | TEXT | User's display name |
| bio | TEXT | User's biography |
| avatar_key | TEXT | Reference to the profile picture in R2 |
| cover_key | TEXT | Reference to the cover image in R2 |
| is_public | INTEGER | Profile visibility (1 = public, 0 = private) |
| created_at | INTEGER | Profile creation timestamp |
| updated_at | INTEGER | Last profile update timestamp |

The relationship between users and profiles is one-to-zero-or-one.

Profile records are created when users first personalize their profiles. Users without a profile record can still access their profiles through default values provided by a LEFT JOIN.

### Migration

```text
migrations/
├── 0001_create_auth_tables.sql
└── 0002_create_profiles_table.sql
```

## API Endpoints

All profile endpoints require authentication.

### Personal Profile

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/profile/me | Retrieve personal profile |
| PUT | /api/profile/me | Update profile information and privacy |

### Profile Picture

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/profile/me/avatar | Retrieve profile picture |
| PUT | /api/profile/me/avatar | Upload or replace profile picture |
| DELETE | /api/profile/me/avatar | Remove profile picture |

### Cover Image

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/profile/me/cover | Retrieve cover image |
| PUT | /api/profile/me/cover | Upload or replace cover image |
| DELETE | /api/profile/me/cover | Remove cover image |

### Other User Profiles

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/profile/users/:username | Retrieve a user's profile |
| GET | /api/profile/users/:username/avatar | Retrieve a user's profile picture |
| GET | /api/profile/users/:username/cover | Retrieve a user's cover image |

## Frontend Routes

| Route | Description |
| --- | --- |
| /profile | Personal profile |
| /profile/:username | Another user's profile |

The same React page is reused for both personal and other user profiles, adapting the available actions according to profile ownership.

## Middleware and Security

The profile management system reuses the security mechanisms implemented in the authentication module.

- Authentication middleware.
- CSRF protection.
- Request body size limits for image uploads.
- Server-side input validation using Zod.
- Parameterized SQL queries.
- Profile ownership verification.
- Profile visibility enforcement.
- Restricted access to stored images.
- Private, non-cacheable image responses.
- Protection against conflicting image updates.

Profile lookup responses do not expose sensitive authentication information such as email addresses or password hashes.

## Cloudflare Services

### Cloudflare Workers

Used to implement profile management endpoints, image operations, validation, and access control.

### Cloudflare D1

Used to store profile information, privacy settings, and image references.

### Cloudflare R2

Used to store profile pictures and cover images.

Bucket name:

```text
artmosphere-media
```

Binding:

```text
media
```

Storage structure:

```text
artmosphere-media/
├── avatars/
│   └── {user_id}/
│       └── {uuid}.{extension}
└── covers/
    └── {user_id}/
        └── {uuid}.{extension}
```

Images are retrieved through authenticated Worker endpoints instead of being exposed through a public bucket.

## Project Structure

```text
src/
├── worker/
│   ├── repositories/
│   │   └── profile.repository.ts
│   ├── routes/
│   │   ├── profile.routes.ts
│   │   ├── profile-image.routes.ts
│   │   └── public-profile.routes.ts
│   ├── schemas/
│   │   └── profile.schema.ts
│   └── utils/
│       └── image.ts
│
└── react-app/
    ├── components/
    │   └── ProfileImageActions.tsx
    ├── pages/
    │   └── Profile.tsx
    └── services/
        └── profile.ts
```

The implementation follows separation of concerns and code reusability principles, sharing image management logic across profile pictures and cover images on both the frontend and backend.

## Technologies

- TypeScript
- React
- React Router
- Vite
- Tailwind CSS
- Hono
- Zod
- Cloudflare Workers
- Cloudflare D1
- Cloudflare R2

## Testing

The profile module was manually tested in the local development environment.

Tested scenarios include:

- Personal profile retrieval and editing.
- Profile picture upload, replacement, and removal.
- Cover image upload, replacement, and removal.
- Image persistence after page refresh.
- Image references stored in D1.
- Image storage and removal in R2.
- Image cache busting.
- Public profile retrieval.
- Profile ownership identification.
- Private profile access restrictions.
- Private profile image access restrictions.
- Profile visibility management.

Cloudflare Local Explorer was used to inspect R2 storage during development.

## Status

The user profile module is implemented in the local development environment.

Production deployment, automated tests, extended image validation, and orphaned image cleanup remain to be addressed.