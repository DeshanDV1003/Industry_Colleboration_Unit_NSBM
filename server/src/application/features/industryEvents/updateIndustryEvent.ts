import { resubmission } from '../../../domain/entities/partnerContent.js'
import { currentPartner } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { ensureEditableBy } from '../../common/moderation.js'
import type { IndustryEventInput } from './industryEventDtos.js'
import { industryEventData, industryEventValidator } from './industryEventInput.js'

/** Edits a pending or rejected event and sends it back to the review queue. */
export async function updateIndustryEvent(ctx: AppContext, id: number, input: IndustryEventInput | null): Promise<void> {
  await industryEventValidator(ctx.clock)({ id, event: input })
  const partner = await currentPartner(ctx.db, ctx.user)
  const event = await ctx.db.industryEvent.findUnique({ where: { id } })
  if (!event) throw NotFoundError.for('Event', id)
  ensureEditableBy(event, partner.companyId)
  await ctx.db.industryEvent.update({ where: { id }, data: { ...industryEventData(input!), ...resubmission() } })
}
