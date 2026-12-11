import { Roles } from '../../../domain/roles.js'
import { AuditActions } from '../../common/auditActions.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { profileFullName, requireProfile } from './userProfiles.js'

/**
 * Deactivates an account (it can no longer sign in and its open sessions stop working) or reactivates it.
 * History is kept. An admin cannot lock themself out, and the Unit always keeps one active admin.
 */
export async function setUserActive(ctx: AppContext, userId: string, isActive: boolean): Promise<void> {
  const statuses = await ctx.identity.getAccountStatuses()
  const account = statuses.get(userId)
  if (!account) throw NotFoundError.for('User', userId)
  if (!isActive) {
    if (userId === ctx.user.userId) throw new BusinessRuleError('You cannot deactivate your own account.')
    if (account.role === Roles.Admin && [...statuses.values()].filter((a) => a.role === Roles.Admin && a.isActive).length <= 1)
      throw new BusinessRuleError('The Unit must keep at least one active admin.')
  }
  const name = profileFullName(await requireProfile(ctx.db, userId))
  await ctx.audit.record('Accounts', isActive ? AuditActions.UserReactivated : AuditActions.UserDeactivated,
    `${isActive ? 'Reactivated' : 'Deactivated'} ${name} (${account.role})`, 'User', account.email)
  await ctx.identity.setActive(userId, isActive)
  if (!isActive) await ctx.sessions.revokeAll(userId, 'deactivated')
}
