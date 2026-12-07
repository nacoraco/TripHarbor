---
name: Add backend API endpoint
description: Use when adding or changing an Express REST endpoint in backend/src, including validation, authentication, Prisma access and API tests.
---

# Add backend API endpoint

Follow the existing modular-monolith pattern; do not introduce a new framework.

## 1. Read first

- `AGENTS.md` (commands, conventions, protected files)
- `docs/specs/<active-spec>/spec.md` and `plan.md`
- `docs/03-podatkovni-model.md` if the endpoint touches the schema
- the closest existing route file in `backend/src/routes/`

## 2. Route checklist

1. Create or extend `backend/src/routes/<domain>.routes.ts`.
2. Export a `Router` and register it in `backend/src/app.ts`.
3. Validate every path parameter and request body with `zod`. UUIDs use
   `z.string().uuid()`.
4. Use `authenticate` and, when roles matter, `authorize(...)` from
   `backend/src/middleware/` before touching the database.
5. Query through `prisma` from `backend/src/lib/prisma.js`; keep relations and
   indexes in `backend/prisma/schema.prisma` (protected file, ask first).
6. Return the project response shapes:
   - success: `{ message?, data }`
   - error: `res.status(4xx).json({ message })`
   - unexpected: `next(error)` inside `try/catch`.
7. Never expose password hashes, tokens or other users' rows.
8. Add an index or unique constraint for every lookup/duplicate rule.
9. For money use `Decimal(10,2)` in Prisma, convert to a JSON number with at
   most two decimals in the response, and group totals by currency; never add
   different currencies without an explicit conversion rule.

## 3. Example skeleton

```ts
import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js'

export const exampleRouter = Router()

const idSchema = z.string().uuid()

exampleRouter.get(
  '/:id',
  authenticate,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = idSchema.safeParse(req.params.id)
      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid ID.' })
      }

      const row = await prisma.example.findFirst({
        where: { id: parsed.data, userId: req.user!.id },
      })

      if (!row) {
        return res.status(404).json({ message: 'Not found.' })
      }

      return res.json({ data: row })
    } catch (error) {
      next(error)
    }
  }
)
```

## 4. Tests

Append a `describe` block to `backend/tests/api.test.ts` using the existing
`createUser`, `createDestination`, `createTrip` and `authToken` helpers. Cover:

- success and response body,
- missing/invalid input,
- unauthenticated (401) and forbidden (403) access,
- duplicate or conflict rules (409),
- not found (404),
- isolation between users.

If you add a Prisma model, add it to `cleanDatabase()` in the test file and run
the migration before tests.

## 5. Verify

```bash
cd backend
npm run lint
npm test
npm run build
```

Update `tasks.md` checkboxes and document any decision in `plan.md` or an ADR.
