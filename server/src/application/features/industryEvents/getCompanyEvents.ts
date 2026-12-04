import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { IndustryEventListItemDto } from './industryEventDtos.js'
import { eventListItems } from './industryEventQueries.js'

/** The signed-in partner's company events, soonest first. */
export async function getCompanyEvents(ctx: AppContext): Promise<IndustryEventListItemDto[]> {
  const partner = await currentPartner(ctx.db, ctx.user)
  return eventListItems(ctx.db, { companyId: partner.companyId }, [{ startDate: 'desc' }, { id: 'asc' }])
}
