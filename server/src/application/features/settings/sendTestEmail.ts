import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import { EmailTemplates } from '../../common/email/emailTemplates.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'

/** The Unit admin checks the e-mail settings by sending a message to their own address. Returns that address. */
export async function sendTestEmail(ctx: AppContext): Promise<{ sentTo: string }> {
  const admin = await currentAdministrator(ctx.db, ctx.user)
  if (!ctx.emailSender.isEnabled) throw new BusinessRuleError('E-mail is switched off on this server. Set Email__Mode to Smtp (or File for testing).')
  try {
    await ctx.emailSender.send(EmailTemplates.test(admin.email, fullName(admin), ctx.emailLinks.appBaseUrl))
  } catch (e) {
    throw new BusinessRuleError(`The e-mail could not be sent: ${e instanceof Error ? e.message : String(e)}`)
  }
  return { sentTo: admin.email }
}
