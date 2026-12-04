import { currentPartner, fullName } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, notify } from '../../common/notifications.js'
import type { IndustryEventInput } from './industryEventDtos.js'
import { industryEventData, industryEventValidator } from './industryEventInput.js'

/** A partner proposes an event. It stays Pending until a Unit admin reviews it. */
export async function createIndustryEvent(ctx: AppContext, input: IndustryEventInput | null): Promise<{ id: number }> {
  await industryEventValidator(ctx.clock)({ event: input })
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const event = await db.industryEvent.create({
    data: { ...industryEventData(input!), companyId: partner.companyId, authorPartnerId: partner.id, status: 'Pending' },
  })
  await notify(db, await adminUserIds(db), 'ContentSubmitted', `New event to review: ${event.title}`,
    `${fullName(partner)} submitted it for approval.`, NotificationLinks.EventApprovals, ctx.clock.utcNow())
  return { id: event.id }
}
