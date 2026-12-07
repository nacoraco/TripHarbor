import 'dotenv/config'
import * as z from 'zod/v4'

const configSchema = z.object({
  TRIPHARBOR_API_URL: z.string().url().default('http://localhost:3000'),
  TRIPHARBOR_AGENT_EMAIL: z.string().email(),
  TRIPHARBOR_AGENT_PASSWORD: z.string().min(8),
})

const parsed = configSchema.safeParse(process.env)

if (!parsed.success) {
  console.error(
    'Invalid TripHarbor MCP configuration. Set TRIPHARBOR_AGENT_EMAIL and TRIPHARBOR_AGENT_PASSWORD in the environment or in mcp-server/.env.'
  )
  console.error(
    parsed.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
  )
  process.exit(1)
}

export const config = parsed.data
