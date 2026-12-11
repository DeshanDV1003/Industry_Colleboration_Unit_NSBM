import { AuditActions } from '../../common/auditActions.js'
import type { AppContext } from '../../common/interfaces.js'
import { notifySecurity } from '../../common/notifications.js'
import { PasswordRules } from '../../common/passwordRules.js'
import { validator } from '../../common/validation.js'

/** Sets a new password from an e-mailed link. The link then stops working, as does every older one. */
export interface ResetForgottenPasswordCommand {
  email: string | null
  token: string | null
  newPassword: string | null
}

const validate = validator<ResetForgottenPasswordCommand>((r) => {
  r.rule('Email', (x) => x.email).notEmpty().emailAddress()
  r.rule('Token', (x) => x.token).notEmpty().withMessage('This link is incomplete. Open the link from the e-mail again.').maximumLength(2000)
  PasswordRules.apply(r.rule('NewPassword', (x) => x.newPassword))
})

export async function resetForgottenPassword(ctx: AppContext, command: ResetForgottenPasswordCommand): Promise<void> {
  await validate(command)
  const email = command.email!.trim().toLowerCase()
  const userId = await ctx.identity.resetPasswordWithToken(email, command.token!, command.newPassword!)
  await ctx.sessions.revokeAll(userId, 'password-reset')
  await notifySecurity(ctx.db, userId, 'Your password was reset',
    'Your password was changed using a reset link sent to your e-mail. If this was not you, contact the Industry Collaboration Unit straight away.')
  await ctx.audit.recordFor(userId, 'Accounts', AuditActions.PasswordResetByLink, 'Reset their own password with an e-mailed link', 'User', email)
}
