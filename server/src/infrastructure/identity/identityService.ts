import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import type { AccountStatus, AuthenticatedUser, Clock, Db, IdentityService, NewAccount, NewProfile, PasswordResetTicket, SignInOutcome } from '../../application/common/interfaces.js'
import { NotFoundError, ValidationError, type FieldFailure } from '../../application/common/errors.js'
import { demoAccountForRole } from './demoAccounts.js'
import { hashPassword, newSecurityStamp, verifyPassword } from './passwordHasher.js'

export interface IdentitySettings {
  demoEnabled: boolean
  /** Signs password-reset tokens. Derived from the JWT secret. */
  tokenSecret: string
  resetLinkValidMinutes: number
  /** Failed sign-ins in a row that lock the account, and for how long. */
  maxFailedSignIns: number
  lockoutMinutes: number
  clock: Clock
}

/** Settings for seeders, which only create accounts (no sign-in, no reset links). */
export const accountCreationSettings = (demoEnabled: boolean): IdentitySettings => ({
  demoEnabled, tokenSecret: 'account-creation-only', resetLinkValidMinutes: 60, maxFailedSignIns: 5, lockoutMinutes: 15,
  clock: { utcNow: () => new Date() },
})

/** Checked against when the e-mail is unknown, so a wrong address takes as long as a wrong password. */
let dummyHash: Promise<string> | null = null

const InvalidLink = 'This link has expired or was already used. Ask for a new one.'
const DuplicateEmail = 'An account with this e-mail already exists.'

export const normalizeEmail = (email: string) => email.trim().toUpperCase()

type UserRow = { id: string; email: string; firstName: string; lastName: string; role: string; isActive: boolean }
const toAuthenticated = (u: UserRow): AuthenticatedUser => ({ userId: u.id, email: u.email, fullName: `${u.firstName} ${u.lastName}`.trim(), role: u.role })

/** The identity rules every new password must meet (8+ characters with a digit), with the identity system's wording. */
function passwordFailures(password: string, field: string): FieldFailure[] {
  const failures: FieldFailure[] = []
  if (password.length < 8) failures.push({ field, message: 'Passwords must be at least 8 characters.' })
  if (!/[0-9]/.test(password)) failures.push({ field, message: "Passwords must have at least one digit ('0'-'9')." })
  return failures
}

const b64url = (buf: Buffer | string) => Buffer.from(buf).toString('base64url')

/**
 * Sign-in accounts stored in the Users table. Passwords are hashed with scrypt. The security stamp changes with every
 * password change, which retires outstanding reset links: a reset link is single-use and expires.
 */
export class PrismaIdentityService implements IdentityService {
  constructor(private readonly db: Db, private readonly settings: IdentitySettings) {}

  private findByEmail(email: string) {
    return this.db.user.findUnique({ where: { normalizedEmail: normalizeEmail(email) } })
  }

  async signIn(email: string, password: string): Promise<SignInOutcome> {
    const now = this.settings.clock.utcNow()
    const user = await this.findByEmail(email ?? '')
    if (!user) {
      await verifyPassword(password ?? '', await (dummyHash ??= hashPassword('not-a-real-password-0')))
      return { kind: 'invalid', userId: null, lockedNow: false, lockedUntil: null }
    }
    if (user.lockedUntil && user.lockedUntil > now) return { kind: 'locked', userId: user.id, lockedUntil: user.lockedUntil }
    const passwordOk = await verifyPassword(password ?? '', user.passwordHash)
    if (!passwordOk) {
      // A lock that has run out starts a fresh count.
      const previous = user.lockedUntil && user.lockedUntil <= now ? 0 : user.failedSignInCount
      const failed = previous + 1
      const lockedNow = failed >= this.settings.maxFailedSignIns
      const lockedUntil = lockedNow ? new Date(now.getTime() + this.settings.lockoutMinutes * 60_000) : null
      await this.db.user.update({ where: { id: user.id }, data: { failedSignInCount: lockedNow ? 0 : failed, lockedUntil } })
      return { kind: 'invalid', userId: user.id, lockedNow, lockedUntil }
    }
    if (!user.isActive) return { kind: 'inactive', userId: user.id }
    await this.db.user.update({ where: { id: user.id }, data: { failedSignInCount: 0, lockedUntil: null, lastSignInAt: now } })
    return { kind: 'success', user: toAuthenticated(user) }
  }

  async findDemoAccount(role: string): Promise<AuthenticatedUser | null> {
    const account = demoAccountForRole(role)
    if (!this.settings.demoEnabled || !account) return null
    const user = await this.findByEmail(account.email)
    return user?.isActive ? toAuthenticated(user) : null
  }

  async findById(userId: string): Promise<AuthenticatedUser | null> {
    const user = await this.db.user.findUnique({ where: { id: userId } })
    return user?.isActive ? toAuthenticated(user) : null
  }

  async isActive(userId: string): Promise<boolean> {
    return (await this.db.user.count({ where: { id: userId, isActive: true } })) > 0
  }

  async createAccount(account: NewAccount, profile: NewProfile): Promise<string> {
    const failures = passwordFailures(account.password, 'Password')
    if (await this.findByEmail(account.email)) failures.unshift({ field: 'Email', message: DuplicateEmail })
    if (failures.length > 0) throw new ValidationError(failures)

    const id = randomUUID()
    await this.db.user.create({
      data: {
        id, email: account.email, normalizedEmail: normalizeEmail(account.email), firstName: account.firstName, lastName: account.lastName,
        role: account.role, passwordHash: await hashPassword(account.password), securityStamp: newSecurityStamp(), isActive: true,
      },
    })
    const person = { userId: id, firstName: account.firstName, lastName: account.lastName, email: account.email }
    switch (profile.kind) {
      case 'Student': await this.db.student.create({ data: { ...person, ...profile.data } }); break
      case 'Lecturer': await this.db.lecturer.create({ data: { ...person, ...profile.data } }); break
      case 'Industry': await this.db.industryPartner.create({ data: { ...person, ...profile.data } }); break
      case 'Admin': await this.db.administrator.create({ data: { ...person, ...profile.data } }); break
      case 'Registrar': await this.db.registrar.create({ data: { ...person, ...profile.data } }); break
    }
    return id
  }

  async getAccountStatuses(): Promise<Map<string, AccountStatus>> {
    const users = await this.db.user.findMany({ select: { id: true, email: true, role: true, isActive: true } })
    return new Map(users.map((u) => [u.id, { userId: u.id, email: u.email, role: u.role, isActive: u.isActive }]))
  }

  async rename(userId: string, firstName: string, lastName: string): Promise<void> {
    await this.require(userId)
    await this.db.user.update({ where: { id: userId }, data: { firstName, lastName } })
  }

  async setActive(userId: string, isActive: boolean): Promise<void> {
    await this.require(userId)
    await this.db.user.update({ where: { id: userId }, data: { isActive } })
  }

  async resetPassword(userId: string, newPassword: string): Promise<void> {
    await this.require(userId)
    await this.setPassword(userId, newPassword, 'NewPassword')
  }

  async createPasswordReset(email: string): Promise<PasswordResetTicket | null> {
    const user = await this.findByEmail(email)
    if (!user || !user.isActive) return null
    const expires = Math.floor(Date.now() / 1000) + this.settings.resetLinkValidMinutes * 60
    const signature = this.sign(user.id, expires, user.securityStamp)
    const token = b64url(`${user.id}|${expires}|${signature}`)
    return { userId: user.id, email: user.email, fullName: `${user.firstName} ${user.lastName}`.trim(), token }
  }

  async resetPasswordWithToken(email: string, token: string, newPassword: string): Promise<string> {
    // Unknown address, inactive account and bad token all get the same answer, so the form reveals nothing.
    const user = await this.findByEmail(email)
    if (!user || !user.isActive || !this.tokenIsValid(token, user.id, user.securityStamp)) throw ValidationError.of('Token', InvalidLink)
    await this.setPassword(user.id, newPassword, 'NewPassword')
    return user.id
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.require(userId)
    if (!(await verifyPassword(currentPassword ?? '', user.passwordHash)))
      throw ValidationError.of('CurrentPassword', 'Your current password is not right.')
    await this.setPassword(userId, newPassword, 'NewPassword')
  }

  /** Sets a password and rotates the security stamp, which retires every outstanding reset link. */
  async setPassword(userId: string, password: string, field: string): Promise<void> {
    const failures = passwordFailures(password ?? '', field)
    if (failures.length > 0) throw new ValidationError(failures)
    // A new password also lifts any sign-in lock.
    await this.db.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(password), securityStamp: newSecurityStamp(), failedSignInCount: 0, lockedUntil: null },
    })
  }

  private async require(userId: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } })
    if (!user) throw NotFoundError.for('User', userId)
    return user
  }

  private sign(userId: string, expires: number, stamp: string): string {
    return createHmac('sha256', this.settings.tokenSecret).update(`password-reset|${userId}|${expires}|${stamp}`).digest('base64url')
  }

  private tokenIsValid(token: string, userId: string, stamp: string): boolean {
    let decoded: string
    try {
      decoded = Buffer.from(token ?? '', 'base64url').toString('utf8')
    } catch {
      return false
    }
    const [id, expiresText, signature] = decoded.split('|')
    const expires = Number(expiresText)
    if (id !== userId || !Number.isFinite(expires) || expires < Date.now() / 1000 || !signature) return false
    const expected = Buffer.from(this.sign(userId, expires, stamp))
    const actual = Buffer.from(signature)
    return expected.length === actual.length && timingSafeEqual(expected, actual)
  }
}
