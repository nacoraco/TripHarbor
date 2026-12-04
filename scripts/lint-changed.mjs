import { spawnSync } from 'node:child_process'
import path from 'node:path'

const file = process.argv[2]

if (!file) {
  process.exit(0)
}

const root = path.resolve(import.meta.dirname, '..')
const relative = path.relative(root, file).replaceAll('\\', '/')
const workspace = relative.startsWith('backend/')
  ? 'backend'
  : relative.startsWith('frontend/')
    ? 'frontend'
    : null

if (!workspace) {
  process.exit(0)
}

const executable = process.platform === 'win32' ? 'npx.cmd' : 'npx'
const result = spawnSync(executable, ['oxlint', '--fix', file], {
  cwd: path.join(root, workspace),
  stdio: 'inherit',
})

process.exit(result.status ?? 0)
