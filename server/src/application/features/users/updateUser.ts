import { AllRoles } from '../../../domain/roles.js'
import { AuditActions } from '../../common/auditActions.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { ensureValidProfile, profileRules, requireProfile, saveProfile, toProfileData, type UserProfileInput } from './userProfiles.js'

/**
 * Edits an account's name and role details. The role is sent so the right fields are validated; it must match
 * the account's role, which never changes. E-mail is the sign-in name and is not edited here.
 */
export interface UpdateUserCommand {
  userId: string
  role: string | null
  profile: UserProfileInput | null
}

const isRole = (r: string | null) => r !== null && (AllRoles as readonly string[]).includes(r)

const validate = validator<UpdateUserCommand>((r) => {
  r.rule('Role', (x) => x.role).must(isRole).withMessage('Choose a role.')
  r.when((x) => isRole(x.role), (w) => {
    w.rule('Profile', (x) => x.profile).notNull()
    w.childBy('Profile', (x) => x.profile, (x) => profileRules(x.role!))
  })
})

export async function updateUser(ctx: AppContext, command: UpdateUserCommand): Promise<void> {
  await validate(command)
  const account = (await ctx.identity.getAccountStatuses()).get(command.userId)
  if (!account) throw NotFoundError.for('User', command.userId)
  if (account.role !== command.role) throw new BusinessRuleError("An account's role cannot be changed.")
  const existing = await requireProfile(ctx.db, command.userId)
  const data = toProfileData(command.role, command.profile!)
  await ensureValidProfile(ctx.db, data, existing.row.id)
  await ctx.audit.record('Accounts', AuditActions.UserUpdated, `Updated the account of ${`${data.firstName} ${data.lastName}`.trim()} (${account.role})`, 'User', account.email)
  await saveProfile(ctx.db, existing, data)
  await ctx.identity.rename(command.userId, data.firstName, data.lastName)
}
