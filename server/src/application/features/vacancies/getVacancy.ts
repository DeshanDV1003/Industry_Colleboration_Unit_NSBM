import { ensureCompanyAccess } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { VacancyDto } from './vacancyDtos.js'
import { vacancyDetail } from './vacancyQueries.js'

/** The complete vacancy. Visible to the posting company and to Unit admins. */
export async function getVacancy(ctx: AppContext, id: number): Promise<VacancyDto> {
  const v = await ctx.db.vacancy.findUnique({ where: { id }, select: { companyId: true } })
  if (!v) throw NotFoundError.for('Vacancy', id)
  await ensureCompanyAccess(ctx.db, ctx.user, v.companyId)
  return (await vacancyDetail(ctx.db, id))!
}
