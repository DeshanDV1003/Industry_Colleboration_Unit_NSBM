/** A signed-in browser or device, as its owner (or the Unit admin) sees it. */
export interface SessionDto {
  id: string
  createdAt: Date
  lastSeenAt: Date
  expiresAt: Date
  ipAddress: string | null
  device: string
  current: boolean
}

/** "Edge on Windows", "Safari on iPhone"... from the browser's user-agent string; never more than that. */
export function describeDevice(userAgent: string | null): string {
  if (!userAgent) return 'Unknown device'
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /OPR\/|Opera/.test(userAgent) ? 'Opera' : /Firefox\//.test(userAgent) ? 'Firefox'
    : /Chrome\//.test(userAgent) ? 'Chrome' : /Safari\//.test(userAgent) ? 'Safari' : /python|curl|axios|node|okhttp|Playwright/i.test(userAgent) ? 'App or script' : 'Browser'
  const os = /iPhone|iPad/.test(userAgent) ? (/iPad/.test(userAgent) ? 'iPad' : 'iPhone') : /Android/.test(userAgent) ? 'Android'
    : /Windows/.test(userAgent) ? 'Windows' : /Mac OS X|Macintosh/.test(userAgent) ? 'macOS' : /Linux/.test(userAgent) ? 'Linux' : null
  return os ? `${browser} on ${os}` : browser
}
