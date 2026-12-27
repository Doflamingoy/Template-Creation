// Dev talks to the API on :3000; a published build defaults to its own domain, where
// Caddy (apps/web/Caddyfile) forwards /auth/* to the API.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3000' : '')

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const body = isJson ? await response.json() : undefined

  if (!response.ok) {
    const message: unknown = body?.message
    const text = Array.isArray(message) ? message.join(', ') : (message ?? response.statusText)
    throw new ApiError(String(text), response.status)
  }

  return body as T
}

function authHeaders(token?: string): HeadersInit {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const api = {
  get: <T>(path: string, token?: string) =>
    request<T>(path, { method: 'GET', headers: authHeaders(token) }),
  post: <T>(path: string, data: unknown, token?: string) =>
    request<T>(path, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: authHeaders(token),
    }),
  put: <T>(path: string, data: unknown, headers: HeadersInit = {}) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(data), headers }),
}
