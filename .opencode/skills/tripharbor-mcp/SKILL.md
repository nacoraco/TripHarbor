---
name: TripHarbor MCP
description: Use when you need live TripHarbor data or actions through the tripharbor MCP server (trips, expenses, favorites, registrations), especially to search trips and save or remove favorites.
---

# TripHarbor MCP

The `tripharbor` MCP server calls the existing backend API and logs in with a
dedicated agent account. It is configured in `opencode.json`; check it with:

```bash
opencode mcp list
```

A healthy setup shows `tripharbor connected`. Credentials live in
`mcp-server/.env` (gitignored) or environment variables:
`TRIPHARBOR_API_URL`, `TRIPHARBOR_AGENT_EMAIL`,
`TRIPHARBOR_AGENT_PASSWORD`.

## Read the resource first

Read `tripharbor://data-model` before a non-trivial task. It contains entity
names, statuses, relationships and the REST endpoints the server uses.

## Tools

Read-only:

- `list_published_trips` – search published trips by `search`, `category`,
  `difficulty`; returns IDs needed by other tools.
- `get_trip_details` – one published trip with itinerary.
- `get_trip_expenses` – expense items and totals grouped by currency.
- `get_my_favorites` – favorites of the agent account.
- `list_my_registrations` – registrations of the agent account.

Writes (only when the user explicitly asks):

- `add_trip_to_favorites` – save a published trip for the agent account.
- `remove_trip_from_favorites` – remove it (idempotent).

## Standard flow

1. `list_published_trips` with a destination or category.
2. `get_trip_details` for the chosen trip ID.
3. If the user wants to save it, `add_trip_to_favorites`.
4. Verify with `get_my_favorites` (and remove with
   `remove_trip_from_favorites` if the action was only a test).
5. Report the trip title, destination, dates and the resulting favorite state.

## Rules

- Never print or commit credentials.
- Do not join trips, cancel registrations or modify data unless the user asked.
- If the MCP server is not connected, say so; do not fall back to fabricated
  data. You may use the REST API directly only for read-only troubleshooting.
- Keep IDs as UUID strings; do not invent trip IDs.
