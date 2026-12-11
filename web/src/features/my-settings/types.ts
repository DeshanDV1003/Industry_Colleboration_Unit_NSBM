/** Mirrors Features/EmailPreferences/Dtos/EmailPreferencesDto. */
export interface EmailPreferences {
  notificationsByEmail: boolean
  weeklyDigestByEmail: boolean
  /** False when this server does not send e-mail at all. */
  emailEnabled: boolean
}

export type EmailPreferencesInput = Omit<EmailPreferences, 'emailEnabled'>

/** Mirrors Features/Sessions/SessionDto: one signed-in browser or device. */
export interface SignedInSession {
  id: string
  createdAt: string
  lastSeenAt: string
  expiresAt: string
  ipAddress: string | null
  device: string
  current: boolean
}
