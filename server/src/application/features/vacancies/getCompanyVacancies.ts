import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { VacancyListItemDto } from './vacancyDtos.js'
import { vacancyListItems } from './vacancyQueries.js'

/** All vacancies posted by the signed-in partner's company, newest first. */
export async function getCompanyVacancies(ctx: AppContext): Promise<VacancyListItemDto[]> {
  const partner = await currentPartner(ctx.db, ctx.user)
  return vacancyListItems(ctx.db, { companyId: partner.companyId }, { createdAt: 'desc' })
}
