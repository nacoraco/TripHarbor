import { readFile } from 'node:fs/promises'
import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import * as z from 'zod/v4'
import { TripHarborApi } from './api.js'

const api = new TripHarborApi()
const dataModelUrl = new URL('../resources/data-model.md', import.meta.url)

const tripId = z
  .string()
  .uuid()
  .describe('Trip UUID returned by list_published_trips or get_trip_details')

function textResult(value: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text:
          typeof value === 'string'
            ? value
            : JSON.stringify(value, null, 2),
      },
    ],
  }
}

function errorResult(error: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text:
          error instanceof Error
            ? error.message
            : 'Unknown TripHarbor MCP error.',
      },
    ],
    isError: true,
  }
}

function createServer() {
  const server = new McpServer({
    name: 'tripharbor',
    version: '1.0.0',
  })

  server.registerTool(
    'list_published_trips',
    {
      title: 'List published trips',
      description:
        'Search published TripHarbor trips. Returns trip IDs and summaries; use get_trip_details for the itinerary. Read-only.',
      inputSchema: z.object({
        search: z
          .string()
          .trim()
          .min(1)
          .max(100)
          .optional()
          .describe('Destination or title substring'),
        category: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe('Trip category, e.g. Nature or City Break'),
        difficulty: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .optional()
          .describe('Difficulty, e.g. Easy or Hard'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe('Maximum number of trips to return (default 9)'),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ search, category, difficulty, limit }) => {
      try {
        const params = new URLSearchParams({
          limit: String(limit ?? 9),
        })

        if (search) params.set('search', search)
        if (category) params.set('category', category)
        if (difficulty) params.set('difficulty', difficulty)

        return textResult(
          await api.request(`/api/trips?${params.toString()}`)
        )
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'get_trip_details',
    {
      title: 'Get trip details',
      description:
        'Get one published trip with its itinerary. Use the trip UUID from list_published_trips. Read-only.',
      inputSchema: z.object({ tripId }),
      annotations: { readOnlyHint: true },
    },
    async ({ tripId: id }) => {
      try {
        return textResult(await api.request(`/api/trips/${id}`))
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'get_trip_expenses',
    {
      title: 'Get estimated trip costs',
      description:
        'Get estimated cost items and totals grouped by currency for a published trip. Read-only.',
      inputSchema: z.object({ tripId }),
      annotations: { readOnlyHint: true },
    },
    async ({ tripId: id }) => {
      try {
        return textResult(await api.request(`/api/trips/${id}/expenses`))
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'get_my_favorites',
    {
      title: 'Get my favorite trips',
      description:
        'List the signed-in agent account’s favorite published trips. Read-only.',
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        return textResult(
          await api.request('/api/users/me/favorites', { auth: true })
        )
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'add_trip_to_favorites',
    {
      title: 'Add trip to favorites',
      description:
        'Save a published trip to the agent account’s favorites. Use only when the user asks to save a trip. Writes to TripHarbor.',
      inputSchema: z.object({ tripId }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
      },
    },
    async ({ tripId: id }) => {
      try {
        return textResult(
          await api.request(`/api/trips/${id}/favorites`, {
            method: 'POST',
            auth: true,
          })
        )
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'remove_trip_from_favorites',
    {
      title: 'Remove trip from favorites',
      description:
        'Remove a trip from the agent account’s favorites. Use only when the user asks to remove it. Writes to TripHarbor.',
      inputSchema: z.object({ tripId }),
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
    },
    async ({ tripId: id }) => {
      try {
        return textResult(
          await api.request(`/api/trips/${id}/favorites`, {
            method: 'DELETE',
            auth: true,
          })
        )
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerTool(
    'list_my_registrations',
    {
      title: 'List my registrations',
      description:
        'List trip registrations belonging to the signed-in agent account. Read-only.',
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        return textResult(
          await api.request('/api/users/me/registrations', { auth: true })
        )
      } catch (error) {
        return errorResult(error)
      }
    }
  )

  server.registerResource(
    'trip-data-model',
    'tripharbor://data-model',
    {
      title: 'TripHarbor data model',
      description:
        'Entities, relationships, statuses and REST endpoints of the TripHarbor backend.',
      mimeType: 'text/markdown',
    },
    async (uri) => {
      const text = await readFile(dataModelUrl, 'utf8')

      return {
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text,
          },
        ],
      }
    }
  )

  return server
}

void serveStdio(createServer)
console.error('TripHarbor MCP server running on stdio')
