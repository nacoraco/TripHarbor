import fs from 'node:fs'

const jsonPath = process.argv[2] ?? 'snyk-agent-scan-report.json'
const summaryPath = process.argv[3] ?? 'snyk-agent-scan-summary.md'
const inspectPath = process.env.SCAN_INSPECT_PATH ?? ''
const stderrPath = process.env.SCAN_STDERR_PATH ?? ''
const scanExitRaw = process.env.SCAN_EXIT_CODE ?? ''
const scanExit = /^-?\d+$/.test(scanExitRaw) ? Number(scanExitRaw) : Number.NaN

let parseError = Number.isNaN(scanExit)
  ? 'Snyk Agent Scan did not report an exit code.'
  : null
let data = null

try {
  data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
} catch (error) {
  parseError = error instanceof Error ? error.message : String(error)
}

const risks = []
const failures = []
const warnings = []
const skippedServers = []
let scannedPaths = 0
let serverCount = 0
let skillCount = 0

if (data && Array.isArray(data.scan_path_responses)) {
  for (const pathResponse of data.scan_path_responses) {
    scannedPaths += 1
    const path = pathResponse.path ?? 'unknown'

    if (pathResponse.error?.is_failure) {
      const message = pathResponse.error.message ?? 'Path error'
      if (pathResponse.error.category === 'analysis_error' && /daily usage limit/i.test(message)) {
        warnings.push(message)
      } else {
        failures.push({ path, component: null, message })
      }
    }

    for (const server of pathResponse.server_risks ?? []) {
      serverCount += 1

      if (server.error?.is_failure) {
        const message = server.error.message ?? 'MCP server error'
        if (server.error.category === 'user_declined') {
          // Expected when MCP stdio servers are intentionally not started on PRs.
          skippedServers.push({ path, component: server.name ?? 'MCP server' })
        } else if (
          server.error.category === 'analysis_error' &&
          /daily usage limit/i.test(message)
        ) {
          warnings.push(message)
        } else {
          failures.push({
            path,
            component: server.name ?? 'MCP server',
            message,
          })
        }
      }

      for (const [riskName, risk] of Object.entries(server.risk_indexes ?? {})) {
        risks.push({
          path,
          kind: 'MCP server',
          component: server.name ?? 'unknown',
          riskName,
          score: risk.score ?? 0,
          evidence: risk.evidence ?? '',
        })
      }
    }

    for (const skill of pathResponse.skill_risks ?? []) {
      skillCount += 1

      if (skill.error?.is_failure) {
        const message = skill.error.message ?? 'Skill error'
        if (
          skill.error.category === 'analysis_error' &&
          /daily usage limit/i.test(message)
        ) {
          warnings.push(message)
        } else {
          failures.push({
            path,
            component: skill.name ?? 'skill',
            message,
          })
        }
      }

      for (const [riskName, risk] of Object.entries(skill.risk_indexes ?? {})) {
        risks.push({
          path,
          kind: 'skill',
          component: skill.name ?? 'unknown',
          riskName,
          score: risk.score ?? 0,
          evidence: risk.evidence ?? '',
        })
      }
    }
  }
} else if (!parseError) {
  parseError = 'Unexpected JSON output: missing scan_path_responses.'
}

if (!Number.isNaN(scanExit) && scanExit !== 0 && !parseError) {
  const onlyQuotaWarning =
    risks.length === 0 && failures.length === 0 && warnings.length > 0
  if (!onlyQuotaWarning) {
    parseError = `Snyk Agent Scan exited with code ${scanExit}.`
  }
}

const uniqueWarnings = [...new Set(warnings)]

let inspectSummary = null
if (inspectPath && fs.existsSync(inspectPath)) {
  try {
    const inspectData = JSON.parse(fs.readFileSync(inspectPath, 'utf8'))
    let inspectSkills = 0
    let inspectServers = 0
    let inspectErrors = 0
    for (const entry of Object.values(inspectData)) {
      if (!entry || typeof entry !== 'object') continue
      inspectSkills += Array.isArray(entry.skills) ? entry.skills.length : 0
      inspectServers += Array.isArray(entry.servers) ? entry.servers.length : 0
      if (entry.error) inspectErrors += 1
      for (const component of [
        ...(entry.skills ?? []),
        ...(entry.servers ?? []),
      ]) {
        if (
          component?.error &&
          component.error.category !== 'user_declined'
        ) {
          inspectErrors += 1
        }
      }
    }
    inspectSummary = {
      skills: inspectSkills,
      servers: inspectServers,
      errors: inspectErrors,
    }
  } catch {
    inspectSummary = null
  }
}

let stderrSnippet = ''
if (parseError && stderrPath && fs.existsSync(stderrPath)) {
  const stderr = fs.readFileSync(stderrPath, 'utf8').trim()
  if (stderr) {
    stderrSnippet =
      stderr.length > 4000 ? `${stderr.slice(0, 4000)}\n...[truncated]` : stderr
  }
}

const failed = parseError !== null || risks.length > 0 || failures.length > 0
const statusLabel = failed ? 'failed' : uniqueWarnings.length > 0 ? 'completed with warnings' : 'passed'
const icon = failed ? '❌' : uniqueWarnings.length > 0 ? '⚠️' : '✅'

const lines = []
lines.push(`## ${icon} Snyk Agent Scan ${statusLabel}`)
lines.push('')
lines.push(`- Exit code: \`${Number.isNaN(scanExit) ? 'missing' : scanExit}\``)
if (inspectSummary) {
  lines.push(
    `- Local component discovery (Snyk inspect): **${inspectSummary.skills}** skills, **${inspectSummary.servers}** MCP servers, **${inspectSummary.errors}** parse errors`
  )
}
lines.push(`- Analysis scan paths: **${scannedPaths}**`)
lines.push(`- Discovered in analysis: **${serverCount}** MCP servers, **${skillCount}** skills`)
lines.push(`- Risks: **${risks.length}**, operational failures: **${failures.length}**, warnings: **${uniqueWarnings.length}**`)
lines.push(`- Skipped MCP servers (auto-start disabled): **${skippedServers.length}**`)
lines.push('- MCP server auto-start: **disabled** (`--dangerously-run-mcp-servers` not used)')

if (skippedServers.length > 0) {
  lines.push('')
  lines.push('Servers intentionally not started (declined by non-interactive consent):')
  for (const server of skippedServers) {
    lines.push(`- \`${server.component}\` (\`${server.path}\`)`)
  }
}

if (uniqueWarnings.length > 0) {
  lines.push('')
  lines.push('### Warnings')
  for (const warning of uniqueWarnings) {
    lines.push(`- ${warning}`)
  }
  lines.push('')
  lines.push(
    'The Snyk public Agent Scan analysis API enforces a daily usage limit for free accounts; component discovery via `inspect` succeeded and no MCP server was started. Re-run this workflow after the quota resets to obtain fresh analysis results.'
  )
}

if (parseError) {
  lines.push('')
  lines.push('### Scan error')
  lines.push(parseError)
  if (stderrSnippet) {
    lines.push('')
    lines.push('```text')
    lines.push(stderrSnippet)
    lines.push('```')
  }
}

if (risks.length > 0) {
  lines.push('')
  lines.push('### Risks')
  for (const risk of risks) {
    const evidence = risk.evidence ? ` — ${risk.evidence}` : ''
    lines.push(
      `- \`${risk.path}\` / ${risk.kind} \`${risk.component}\`: **${risk.riskName}** (${risk.score}/1000)${evidence}`
    )
  }
}

if (failures.length > 0) {
  lines.push('')
  lines.push('### Operational failures')
  for (const failure of failures) {
    const component = failure.component ? ` \`${failure.component}\`` : ''
    lines.push(`- \`${failure.path}\`${component}: ${failure.message}`)
  }
}

if (!failed && uniqueWarnings.length === 0) {
  lines.push('')
  lines.push('No security risks or operational failures were reported.')
}

fs.writeFileSync(summaryPath, `${lines.join('\n')}\n`, 'utf8')
process.exit(failed ? 1 : 0)
