import type { AppContext } from '../../common/interfaces.js'
import type { PartnerEnquiryDto } from './showcaseDtos.js'

/** The Unit's inbox of partner enquiries: open ones first, newest first. */
export async function getPartnerEnquiries(ctx: AppContext): Promise<PartnerEnquiryDto[]> {
  const rows = await ctx.db.partnerEnquiry.findMany({ orderBy: [{ isHandled: 'asc' }, { submittedAt: 'desc' }] })
  return rows.map((e) => ({
    id: e.id, organisationName: e.organisationName, contactName: e.contactName, email: e.email, phone: e.phone, interest: e.interest,
    message: e.message, submittedAt: e.submittedAt, isHandled: e.isHandled, handledAt: e.handledAt, handledBy: e.handledBy,
  }))
}
