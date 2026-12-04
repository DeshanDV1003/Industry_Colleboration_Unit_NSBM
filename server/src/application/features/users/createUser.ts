import { AllRoles } from '../../../domain/roles.js'
import { AuditActions } from '../../common/auditActions.js'
import type { AppContext } from '../../common/interfaces.js'
import { notifyWelcome } from '../../common/notifications.js'
import { PasswordRules } from '../../common/passwordRules.js'
import { validator } from '../../common/validation.js'
import { ensureValidProfile, profileRules, toProfileData, type UserProfileInput } from './userProfiles.js'

/** The Unit admin opens an account for any role with a temporary password to hand over. */
export interface CreateUserCommand {
  role: string | null
  email: string | null
  password: string | null
  profile: UserProfileInput | null
}

const isRole = (r: string | null) => r !== null && (AllRoles as readonly string[]).includes(r)

const validate = validator<CreateUserCommand>((r) => {
  r.rule('Role', (x) => x.role).must(isRole).withMessage('Choose a role.')
  r.rule('Email', (x) => x.email).notEmpty().emailAddress().maximumLength(256)
  PasswordRules.apply(r.rule('Password', (x) => x.password))
  r.when((x) => isRole(x.role), (w) => {
    w.rule('Profile', (x) => x.profile).notNull()
    w.childBy('Profile', (x) => x.profile, (x) => profileRules(x.role!))
  })
})

export async function createUser(ctx: AppContext, command: CreateUserCommand): Promise<{ userId: string }> {
  await validate(command)
  const role = command.role!
  const data = toProfileData(role, command.profile!)
  await ensureValidProfile(ctx.db, data)
  const email = command.email!.trim().toLowerCase()
  const fullName = `${data.firstName} ${data.lastName}`.trim()
  await ctx.audit.record('Accounts', AuditActions.UserCreated, `Created a ${role} account for ${fullName} (${email})`, 'User', email)
  const userId = await ctx.identity.createAccount({ role, email, firstName: data.firstName, lastName: data.lastName, password: command.password! }, data.profile)
  await notifyWelcome(ctx.db, userId, data.firstName, email)
  return { userId }
}
