import { AllRoles } from '../../../domain/roles.js'
import { AuditActions } from '../../common/auditActions.js'
import { ForbiddenError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { signInResult, type SignInResult } from './authDtos.js'

/** Signs in as the demo account of a role. Powers the demo role switcher; disabled outside demo mode. */
export interface DemoLoginCommand {
  role: string | null
}

const validate = validator<DemoLoginCommand>((r) => {
  r.rule('Role', (x) => x.role).must((role) => role !== null && (AllRoles as readonly string[]).includes(role))
    .withMessage(`Role must be one of: ${AllRoles.join(', ')}.`)
})

export async function demoLogin(ctx: AppContext, command: DemoLoginCommand): Promise<SignInResult> {
  await validate(command)
  const user = await ctx.identity.findDemoAccount(command.role!)
  if (!user) throw new ForbiddenError('Demo sign-in is not available.')
  const session = await ctx.sessions.create(user, ctx.request)
  await ctx.audit.recordFor(user.userId, 'Security', AuditActions.SignedIn, 'Signed in to the demo portal', 'User', user.email)
  return signInResult(user, session)
}
