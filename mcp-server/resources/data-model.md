# TripHarbor data model and API

This resource is a static snapshot of the live TripHarbor backend. Use the MCP
tools for current data; use this document to understand IDs, statuses and
relationships before calling them.

## Entities

- **User** (`users`): `id` (UUID), `firstName`, `lastName`, `email`, `role`
  (`PARTICIPANT`, `ORGANIZER`, `ADMIN`), `accountStatus`.
- **Destination** (`destinations`): `id`, `name`, `country`, `latitude`,
  `longitude`, `externalPlaceId`.
- **Trip** (`trips`): `id`, `organizerId`, `destinationId`, `title`,
  `description`, `coverUrl`, `category`, `difficulty`, `startDate`, `endDate`,
  `maxParticipants`, `meetingPoint`, `status`, `createdAt`.
  - Statuses: `DRAFT`, `PENDING`, `PUBLISHED`, `REJECTED`, `CANCELLED`.
  - Only `PUBLISHED` trips are visible in public search and on the map.
- **TripActivity** (`trip_activities`): `id`, `tripId`, `title`, `description`,
  `activityDate`, `startTime`, `locationName`, `latitude`, `longitude`,
  `sortOrder`.
- **Registration** (`registrations`): `id`, `tripId`, `userId`, `status`,
  `registeredAt`, `reviewedAt`.
  - Statuses: `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`.
  - A user can have at most one registration per trip.
- **Favorite** (`favorites`): `id`, `userId`, `tripId`, `createdAt`.
  - Unique pair `(userId, tripId)`; only published trips can be added.
- **TripExpense** (`trip_expenses`): `id`, `tripId`, `description`,
  `amount` (`DECIMAL(10,2)`), `currency` (3-letter code), `createdAt`,
  `updatedAt`.
  - Totals are grouped by currency; currencies are not converted.

## Relationships

- `User 1:N Trip` (organizer owns many trips)
- `Trip 1:N TripActivity`
- `User N:M Trip` through `Registration`
- `User N:M Trip` through `Favorite`
- `Trip 1:N TripExpense`

## REST API used by the MCP server

Base URL: `TRIPHARBOR_API_URL`, default `http://localhost:3000`.

Public reads:

- `GET /api/trips?search=&category=&difficulty=&limit=` – published trip list.
- `GET /api/trips/:tripId` – published trip details with activities.
- `GET /api/trips/:tripId/expenses` – expenses and totals by currency.

Authenticated reads/writes (Bearer JWT from `POST /api/auth/login`):

- `GET /api/users/me/favorites`
- `POST /api/trips/:tripId/favorites`
- `DELETE /api/trips/:tripId/favorites`
- `GET /api/users/me/registrations`

Response envelopes are `{ data }` or `{ message, data }`. Errors are
`{ message }` with a 4xx/5xx status. Dates are ISO 8601 strings; UUIDs identify
trips and users.
