import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

/**
 * Someone signed out asks for a reset link. The answer never says whether the address has an account; when it
 * belongs to an active account, a single-use link is e-mailed to that address only.
 */
export interface ForgotPasswordCommand {
  email: string | null
}

const validate = validator<ForgotPasswordCommand>((r) => {
  r.rule('Email', (x) => x.email).notEmpty().emailAddress().maximumLength(256)
})

export async function forgotPassword(ctx: AppContext, command: ForgotPasswordCommand): Promise<void> {
  await validate(command)
  if (!ctx.passwordResetMailer.isAvailable)
    throw new BusinessRuleError('Password reset by e-mail is not available on this server. Ask the Industry Collaboration Unit to reset your password.')
  const ticket = await ctx.identity.createPasswordReset(command.email!.trim())
  if (ticket) ctx.passwordResetMailer.enqueue(ticket)
}
