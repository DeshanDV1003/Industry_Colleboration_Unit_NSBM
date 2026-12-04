import type { AppContext } from '../../common/interfaces.js'
import type { IndustryTaskListItemDto } from './industryTaskDtos.js'
import { taskListItems } from './industryTaskQueries.js'

/** Tasks from every company for the Unit's review board. */
export const getTaskReviewQueue = (ctx: AppContext): Promise<IndustryTaskListItemDto[]> => taskListItems(ctx.db, {}, { createdAt: 'asc' })
