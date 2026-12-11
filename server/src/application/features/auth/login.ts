import { AuditActions } from '../../common/auditActions.js'
import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { signInResult, type SignInResult } from './authDtos.js'

export interface LoginCommand {
  email: string | null
  password: string | null
}

const validate = validator<LoginCommand>((r) => {
  r.rule('Email', (x) => x.email).notEmpty().emailAddress()
  r.rule('Password', (x) => x.password).notEmpty()
})

const minutesUntil = (from: Date, until: Date) => Math.max(1, Math.ceil((until.getTime() - from.getTime()) / 60_000))
const lockedMessage = (minutes: number) =>
  `This account is locked after too many failed sign-ins. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or reset your password.`

/**
 * Signs in with e-mail and password and starts a new session. Every attempt is audited. Repeated failures lock the
 * account for a while; a wrong address, a wrong password and an inactive account all get the same answer.
 * Runs outside a transaction, so failed attempts and their audit entries are kept even though the request fails.
 */
export async function login(ctx: AppContext, command: LoginCommand): Promise<SignInResult> {
  await validate(command)
  const email = command.email!.trim()
  const outcome = await ctx.identity.signIn(email, command.password!)
  const now = ctx.clock.utcNow()

  switch (outcome.kind) {
    case 'success': {
      const session = await ctx.sessions.create(outcome.user, ctx.request)
      await ctx.audit.recordFor(outcome.user.userId, 'Security', AuditActions.SignedIn, 'Signed in', 'User', outcome.user.email)
      return signInResult(outcome.user, session)
    }
    case 'locked':
      await ctx.audit.record('Security', AuditActions.SignInBlocked, `Sign-in refused for ${email}: the account is locked`, 'User', email)
      throw new AuthenticationFailedError(lockedMessage(minutesUntil(now, outcome.lockedUntil)))
    case 'invalid':
      await ctx.audit.record('Security', AuditActions.SignInFailed,
        `Failed sign-in for ${email}${outcome.userId ? '' : ' (no such account)'}`, 'User', email)
      if (outcome.lockedNow && outcome.lockedUntil) {
        await ctx.audit.record('Security', AuditActions.AccountLocked, `Locked ${email} after repeated failed sign-ins`, 'User', email)
        throw new AuthenticationFailedError(lockedMessage(minutesUntil(now, outcome.lockedUntil)))
      }
      throw new AuthenticationFailedError()
    case 'inactive':
      await ctx.audit.record('Security', AuditActions.SignInFailed, `Failed sign-in for ${email} (account deactivated)`, 'User', email)
      throw new AuthenticationFailedError()
  }
}
