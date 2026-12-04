import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'

/** The Unit marks an enquiry as followed up. Marking it again changes nothing. */
export async function markPartnerEnquiryHandled(ctx: AppContext, id: number): Promise<void> {
  const admin = await currentAdministrator(ctx.db, ctx.user)
  const enquiry = await ctx.db.partnerEnquiry.findUnique({ where: { id } })
  if (!enquiry) throw NotFoundError.for('Partner enquiry', id)
  if (!enquiry.isHandled)
    await ctx.db.partnerEnquiry.update({ where: { id }, data: { isHandled: true, handledBy: fullName(admin), handledAt: ctx.clock.utcNow() } })
  await ctx.audit.record('Platform', AuditActions.EnquiryHandled, `Marked the partner enquiry from ${enquiry.organisationName} as handled`, 'PartnerEnquiry', String(id))
}
