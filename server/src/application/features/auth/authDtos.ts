import type { AccessToken, AuthenticatedUser } from '../../common/interfaces.js'

export interface AuthResponseDto {
  accessToken: string
  expiresAt: Date
  userId: string
  email: string
  fullName: string
  role: string
}

export const authResponse = (user: AuthenticatedUser, token: AccessToken): AuthResponseDto => ({
  accessToken: token.value, expiresAt: token.expiresAt, userId: user.userId, email: user.email, fullName: user.fullName, role: user.role,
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
