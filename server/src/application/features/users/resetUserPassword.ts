import { AuditActions } from '../../common/auditActions.js'
import type { AppContext } from '../../common/interfaces.js'
import { notifySecurity } from '../../common/notifications.js'
import { PasswordRules } from '../../common/passwordRules.js'
import { validator } from '../../common/validation.js'
import { profileFullName, requireProfile } from './userProfiles.js'

/** The Unit admin sets a temporary password for someone who forgot theirs. */
export interface ResetUserPasswordCommand {
  userId: string
  newPassword: string | null
}

const validate = validator<ResetUserPasswordCommand>((r) => {
  PasswordRules.apply(r.rule('NewPassword', (x) => x.newPassword))
})

export async function resetUserPassword(ctx: AppContext, command: ResetUserPasswordCommand): Promise<void> {
  await validate(command)
  const profile = await requireProfile(ctx.db, command.userId)
  await ctx.audit.record('Accounts', AuditActions.PasswordReset, `Reset the password of ${profileFullName(profile)}`, 'User', profile.row.email)
  await notifySecurity(ctx.db, command.userId, 'Your password was reset',
    'The Unit admin set a temporary password for your account. If you did not ask for this, contact the Industry Collaboration Unit.')
  await ctx.identity.resetPassword(command.userId, command.newPassword!)
  await ctx.sessions.revokeAll(command.userId, 'password-reset-by-admin')
}
