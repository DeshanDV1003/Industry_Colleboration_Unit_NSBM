import { resubmission } from '../../../domain/entities/partnerContent.js'
import { currentPartner } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { ensureEditableBy } from '../../common/moderation.js'
import type { VacancyInput } from './vacancyDtos.js'
import { ensureVacancyReferences, vacancyData, vacancySkills, vacancyValidator } from './vacancyInput.js'

/** Edits a pending or rejected vacancy and sends it back to the review queue. */
export async function updateVacancy(ctx: AppContext, id: number, input: VacancyInput | null): Promise<void> {
  await vacancyValidator(ctx.clock)({ id, vacancy: input })
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const vacancy = await db.vacancy.findUnique({ where: { id } })
  if (!vacancy) throw NotFoundError.for('Vacancy', id)
  ensureEditableBy(vacancy, partner.companyId)
  await ensureVacancyReferences(db, input!)
  await db.vacancySkill.deleteMany({ where: { vacancyId: id } })
  await db.vacancy.update({ where: { id }, data: { ...vacancyData(input!), ...resubmission(), skills: { create: vacancySkills(input!) } } })
}
