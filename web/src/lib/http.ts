import axios, { isAxiosError } from 'axios'
import { useAuthStore } from '@/stores/authStore'

/** Shared API client. Every feature's api module goes through this instance. */
export const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
  // The session travels in an httpOnly cookie; the browser attaches it, scripts never see it.
  withCredentials: true,
})

const SafeMethods = new Set(['get', 'head', 'options'])

/** The CSRF token the server set next to the session cookie ("__Host-" prefixed over HTTPS). */
function csrfToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)(?:__Host-)?icu_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

http.interceptors.request.use((config) => {
  // Every change carries the CSRF token, proving the request comes from this app and not from another site.
  if (!SafeMethods.has((config.method ?? 'get').toLowerCase())) {
    const token = csrfToken()
    if (token) config.headers['X-CSRF-Token'] = token
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthEndpoint = isAxiosError(error) && error.config?.url?.startsWith('/auth/') && !error.config.url.endsWith('/me')
    if (isAxiosError(error) && error.response?.status === 401 && !isAuthEndpoint) {
      useAuthStore.getState().sessionEnded()
    }
    return Promise.reject(error)
  },
)

/** RFC 7807 problem body returned by the API for every error. */
interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

/** Turns any thrown value into a single human-readable sentence. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!isAxiosError<ProblemDetails>(error)) return error instanceof Error ? error.message : fallback
  if (!error.response) return 'Unable to reach the server. Check that the API is running and try again.'

  const problem = error.response.data
  const firstFieldError = problem?.errors ? Object.values(problem.errors).flat()[0] : undefined
  return firstFieldError ?? problem?.detail ?? problem?.title ?? fallback
}
