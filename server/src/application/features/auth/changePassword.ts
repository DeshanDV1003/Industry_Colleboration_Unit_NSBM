import { AuditActions } from '../../common/auditActions.js'
import { AuthenticationFailedError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { notifySecurity } from '../../common/notifications.js'
import { PasswordRules } from '../../common/passwordRules.js'
import { validator } from '../../common/validation.js'

/** Anyone signed in changes their own password, e.g. replacing the temporary one the admin gave them. */
export interface ChangePasswordCommand {
  currentPassword: string | null
  newPassword: string | null
}

const validate = validator<ChangePasswordCommand>((r) => {
  r.rule('CurrentPassword', (x) => x.currentPassword).notEmpty().withMessage('Enter your current password.')
  PasswordRules.apply(r.rule('NewPassword', (x) => x.newPassword))
    .must((v, x) => v !== x.currentPassword).withMessage('Choose a password different from the current one.')
})

export async function changePassword(ctx: AppContext, command: ChangePasswordCommand): Promise<void> {
  await validate(command)
  const userId = ctx.user.userId
  if (!userId) throw new AuthenticationFailedError('You are not signed in.')
  const user = await ctx.db.user.findUnique({ where: { id: userId }, select: { email: true } })
  if (!user) throw NotFoundError.for('User', userId)
  await ctx.audit.record('Accounts', AuditActions.PasswordChanged, 'Changed their own password', 'User', user.email)
  await notifySecurity(ctx.db, userId, 'Your password was changed',
    'The password for your account was just changed. If this was not you, contact the Industry Collaboration Unit straight away.')
  await ctx.identity.changePassword(userId, command.currentPassword!, command.newPassword!)
  // Anyone else signed in to this account is signed out; this session stays.
  await ctx.sessions.revokeAll(userId, 'password-changed', ctx.user.sessionId)
}
