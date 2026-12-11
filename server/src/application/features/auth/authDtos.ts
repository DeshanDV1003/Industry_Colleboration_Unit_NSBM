import type { AuthenticatedUser, IssuedSession } from '../../common/interfaces.js'

/**
 * What a successful sign-in returns. The session token itself is not here: it travels only in an httpOnly cookie
 * that page scripts cannot read.
 */
export interface AuthResponseDto {
  expiresAt: Date
  idleMinutes: number
  sessionId: string
  userId: string
  email: string
  fullName: string
  role: string
}

/** A sign-in: the body for the client and the new session for the cookie. */
export interface SignInResult {
  response: AuthResponseDto
  session: IssuedSession
}

export const signInResult = (user: AuthenticatedUser, session: IssuedSession): SignInResult => ({
  response: {
    expiresAt: session.expiresAt, idleMinutes: session.idleMinutes, sessionId: session.publicId,
    userId: user.userId, email: user.email, fullName: user.fullName, role: user.role,
  },
  session,
})

/** The signed-in account together with the headline facts of its role profile. */
export interface CurrentUserDto {
  userId: string
  email: string
  fullName: string
  role: string
  profileId: number | null
  headline: string | null
  organisation: string | null
}

export interface PasswordResetAvailabilityDto {
  available: boolean
  linkValidMinutes: number
}
