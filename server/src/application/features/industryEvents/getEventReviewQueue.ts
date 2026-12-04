import type { AppContext } from '../../common/interfaces.js'
import type { IndustryEventListItemDto } from './industryEventDtos.js'
import { eventListItems } from './industryEventQueries.js'

/** Events from every company for the Unit's review board; the board filters by status. */
export const getEventReviewQueue = (ctx: AppContext): Promise<IndustryEventListItemDto[]> =>
  eventListItems(ctx.db, {}, [{ createdAt: 'asc' }, { id: 'asc' }])
