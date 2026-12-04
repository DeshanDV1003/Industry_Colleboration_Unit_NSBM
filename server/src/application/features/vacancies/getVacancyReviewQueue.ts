import type { AppContext } from '../../common/interfaces.js'
import type { VacancyListItemDto } from './vacancyDtos.js'
import { vacancyListItems } from './vacancyQueries.js'

/** Vacancies from every company for the Unit's review board. */
export const getVacancyReviewQueue = (ctx: AppContext): Promise<VacancyListItemDto[]> => vacancyListItems(ctx.db, {}, { createdAt: 'asc' })
