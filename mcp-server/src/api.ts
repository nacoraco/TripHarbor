import { config } from './config.js'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
}

export class TripHarborApi {
  private token: string | null = null
  private loginPromise: Promise<void> | null = null

  private async login() {
    const response = await fetch(`${this.baseUrl()}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: config.TRIPHARBOR_AGENT_EMAIL,
        password: config.TRIPHARBOR_AGENT_PASSWORD,
      }),
      signal: AbortSignal.timeout(20_000),
    })

    const data = (await response.json().catch(() => null)) as {
      token?: string
      message?: string
    } | null

    if (!response.ok || !data?.token) {
      throw new Error(
        `TripHarbor login failed (${response.status}): ${
          data?.message ?? 'no token returned'
        }`
      )
    }

    this.token = data.token
  }

  private baseUrl() {
    return config.TRIPHARBOR_API_URL.replace(/\/$/, '')
  }

  private async ensureToken() {
    if (this.token) return

    if (!this.loginPromise) {
      this.loginPromise = this.login().finally(() => {
        this.loginPromise = null
      })
    }

    await this.loginPromise
  }

  async request<T>(
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const auth = options.auth ?? false

    const execute = async (): Promise<Response> => {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      }

      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json'
      }

      if (auth) {
        await this.ensureToken()
        headers.Authorization = `Bearer ${this.token}`
      }

      return fetch(`${this.baseUrl()}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body:
          options.body !== undefined
            ? JSON.stringify(options.body)
            : undefined,
        signal: AbortSignal.timeout(20_000),
      })
    }

    let response = await execute()

    // The stored JWT can expire while the MCP server is running.
    if (response.status === 401 && auth) {
      this.token = null
      response = await execute()
    }

    const raw = await response.text()
    let data: unknown = null

    if (raw) {
      try {
        data = JSON.parse(raw)
      } catch {
        data = raw
      }
    }

    if (!response.ok) {
      const message =
        data &&
        typeof data === 'object' &&
        'message' in data &&
        typeof (data as { message: unknown }).message === 'string'
          ? (data as { message: string }).message
          : `TripHarbor API error ${response.status}`

      throw new Error(message)
    }

    return data as T
  }
}
