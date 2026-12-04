import { SignJWT, jwtVerify } from 'jose'
import type { AccessToken, AuthenticatedUser, Clock, TokenService } from '../../application/common/interfaces.js'

/** Claim names kept from the former API so tokens read the same way. */
export const ClaimTypes = {
  NameIdentifier: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
  Email: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
  Name: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
  Role: 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
} as const

export interface JwtSettings {
  secret: string
  issuer: string
  audience: string
  expiryMinutes: number
}

export interface VerifiedToken {
  userId: string
  email: string
  name: string
  role: string
}

export class JwtTokenService implements TokenService {
  private readonly key: Uint8Array

  constructor(private readonly settings: JwtSettings, private readonly clock: Clock) {
    this.key = new TextEncoder().encode(settings.secret)
  }

  async createToken(user: AuthenticatedUser): Promise<AccessToken> {
    const now = this.clock.utcNow()
    const expiresAt = new Date(now.getTime() + this.settings.expiryMinutes * 60_000)
    const value = await new SignJWT({
      [ClaimTypes.NameIdentifier]: user.userId,
      [ClaimTypes.Email]: user.email,
      [ClaimTypes.Name]: user.fullName,
      [ClaimTypes.Role]: user.role,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuer(this.settings.issuer)
      .setAudience(this.settings.audience)
      .setNotBefore(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.key)
    return { value, expiresAt }
  }

  /** Validates signature, issuer, audience and lifetime (one minute of clock skew). Returns null when invalid. */
  async verify(token: string): Promise<VerifiedToken | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        issuer: this.settings.issuer, audience: this.settings.audience, algorithms: ['HS256'], clockTolerance: 60,
      })
      const userId = payload[ClaimTypes.NameIdentifier]
      const role = payload[ClaimTypes.Role]
      if (typeof userId !== 'string' || typeof role !== 'string') return null
      return { userId, role, email: String(payload[ClaimTypes.Email] ?? ''), name: String(payload[ClaimTypes.Name] ?? '') }
    } catch {
      return null
    }
  }
}
