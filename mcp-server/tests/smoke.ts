import assert from 'node:assert/strict'
import path from 'node:path'
import { Client } from '@modelcontextprotocol/client'
import {
  StdioClientTransport,
  getDefaultEnvironment,
} from '@modelcontextprotocol/client/stdio'

const root = path.resolve(import.meta.dirname, '..')
const serverEntry = path.join(root, 'dist', 'index.js')

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverEntry],
  cwd: root,
  env: {
    ...getDefaultEnvironment(),
    TRIPHARBOR_API_URL: 'http://localhost:3000',
    TRIPHARBOR_AGENT_EMAIL: 'smoke-test@example.com',
    TRIPHARBOR_AGENT_PASSWORD: 'smoke-test-password',
  },
})

const client = new Client(
  { name: 'tripharbor-smoke-test', version: '1.0.0' },
  { versionNegotiation: { mode: 'auto' } }
)

try {
  await client.connect(transport)

  const { tools } = await client.listTools()
  const names = tools.map((tool) => tool.name)

  assert.ok(names.includes('list_published_trips'))
  assert.ok(names.includes('get_trip_details'))
  assert.ok(names.includes('get_trip_expenses'))
  assert.ok(names.includes('get_my_favorites'))
  assert.ok(names.includes('add_trip_to_favorites'))
  assert.ok(names.includes('remove_trip_from_favorites'))
  assert.ok(names.includes('list_my_registrations'))

  const { resources } = await client.listResources()
  assert.ok(
    resources.some(
      (resource) => resource.uri === 'tripharbor://data-model'
    )
  )

  const model = await client.readResource({
    uri: 'tripharbor://data-model',
  })

  assert.ok(
    model.contents.some(
      (item) =>
        'text' in item &&
        typeof item.text === 'string' &&
        item.text.includes('TripExpense')
    )
  )

  const invalid = await client.callTool({
    name: 'get_trip_details',
    arguments: { tripId: 'not-a-uuid' },
  })

  assert.equal(invalid.isError, true)

  console.log(
    `Smoke test passed: ${tools.length} tools, ${resources.length} resource(s), resource content and input validation work.`
  )
} finally {
  await client.close()
}
