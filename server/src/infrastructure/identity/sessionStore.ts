import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import type { AuthenticatedUser, Clock, Db, IssuedSession, RequestInfo, SessionInfo, SessionStore } from '../../application/common/interfaces.js'

export interface SessionSettings {
  idleMinutes: number
  absoluteMinutes: number
}

/** lastSeenAt is written at most this often per session, so busy pages do not write on every request. */
const TouchIntervalMs = 60_000

/** The database key of a session: a SHA-256 hash of its token. The token itself is never stored. */
export const sessionKey = (token: string) => createHash('sha256').update(token).digest('hex')

/** A new session token: 256 random bits. */
const newToken = () => randomBytes(32).toString('base64url')

const clip = (value: string | null, max: number) => (value === null ? null : value.length <= max ? value : value.slice(0, max))

/**
 * The CSRF token that goes with a session: an HMAC of the session token under the server secret. The browser reads
 * it from a (non-httpOnly) cookie and echoes it in a header on every change; another site can neither read the cookie
 * nor work the value out, so a forged request fails. Nothing extra is stored.
 */
export function csrfTokenFor(sessionToken: string, secret: string): string {
  return createHmac('sha256', secret).update(`csrf|${sessionToken}`).digest('base64url')
}

export function csrfTokenMatches(sessionToken: string, secret: string, presented: string | undefined): boolean {
  if (!presented) return false
  const expected = Buffer.from(csrfTokenFor(sessionToken, secret))
  const actual = Buffer.from(presented)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

/** Sessions kept in the UserSessions table. Used inside the request (or its transaction). */
export class PrismaSessionStore implements SessionStore {
  constructor(private readonly db: Db, private readonly settings: SessionSettings, private readonly clock: Clock) {}

  async create(user: AuthenticatedUser, request: RequestInfo): Promise<IssuedSession> {
    const now = this.clock.utcNow()
    const token = newToken()
    const publicId = randomUUID()
    const expiresAt = new Date(now.getTime() + this.settings.absoluteMinutes * 60_000)
    await this.db.userSession.create({
      data: {
        id: sessionKey(token), publicId, userId: user.userId, createdAt: now, lastSeenAt: now, expiresAt,
        ipAddress: clip(request.ipAddress, 64), userAgent: clip(request.userAgent, 300),
      },
    })
    return { token, publicId, expiresAt, idleMinutes: this.settings.idleMinutes }
  }

  async listActive(userId: string, currentSessionId?: string | null): Promise<SessionInfo[]> {
    const now = this.clock.utcNow()
    const rows = await this.db.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now }, lastSeenAt: { gt: this.idleCutoff(now) } },
      orderBy: { lastSeenAt: 'desc' },
    })
    return rows.map((r) => ({
      id: r.publicId, createdAt: r.createdAt, lastSeenAt: r.lastSeenAt, expiresAt: r.expiresAt,
      ipAddress: r.ipAddress, userAgent: r.userAgent, current: r.publicId === currentSessionId,
    }))
  }

  async revoke(userId: string, sessionId: string, reason: string): Promise<boolean> {
    const result = await this.db.userSession.updateMany({
      where: { userId, publicId: sessionId, revokedAt: null },
      data: { revokedAt: this.clock.utcNow(), revokedReason: reason },
    })
    return result.count > 0
  }

  async revokeAll(userId: string, reason: string, exceptSessionId?: string | null): Promise<number> {
    const result = await this.db.userSession.updateMany({
      where: { userId, revokedAt: null, ...(exceptSessionId ? { NOT: { publicId: exceptSessionId } } : {}) },
      data: { revokedAt: this.clock.utcNow(), revokedReason: reason },
    })
    return result.count
  }

  private idleCutoff(now: Date) {
    return new Date(now.getTime() - this.settings.idleMinutes * 60_000)
  }
}

/** The account behind a valid session token. */
export interface ValidSession {
  userId: string
  role: string
  sessionId: string
}

/**
 * Checks the session cookie on every request: the session must exist, not be revoked, not be idle too long, be
 * within its absolute lifetime, and belong to an active account. Keeps lastSeenAt current (the idle timer).
 */
export class SessionValidator {
  constructor(private readonly db: Db, private readonly settings: SessionSettings, private readonly clock: Clock) {}

  async validate(token: string): Promise<ValidSession | null> {
    if (token.length < 20 || token.length > 100) return null
    const now = this.clock.utcNow()
    const row = await this.db.userSession.findUnique({
      where: { id: sessionKey(token) },
      select: { id: true, publicId: true, lastSeenAt: true, expiresAt: true, revokedAt: true, user: { select: { id: true, role: true, isActive: true } } },
    })
    if (!row || row.revokedAt || row.expiresAt <= now || !row.user.isActive) return null
    if (row.lastSeenAt.getTime() + this.settings.idleMinutes * 60_000 <= now.getTime()) {
      await this.db.userSession.update({ where: { id: row.id }, data: { revokedAt: now, revokedReason: 'idle-timeout' } })
      return null
    }
    if (now.getTime() - row.lastSeenAt.getTime() >= TouchIntervalMs)
      await this.db.userSession.update({ where: { id: row.id }, data: { lastSeenAt: now } })
    return { userId: row.user.id, role: row.user.role, sessionId: row.publicId }
  }
}
