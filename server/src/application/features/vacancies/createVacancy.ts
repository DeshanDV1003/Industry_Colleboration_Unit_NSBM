import { currentPartner, fullName } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, notify } from '../../common/notifications.js'
import type { VacancyInput } from './vacancyDtos.js'
import { ensureVacancyReferences, vacancyData, vacancySkills, vacancyValidator } from './vacancyInput.js'

/** Posts a vacancy for the partner's company. It stays Pending until a Unit admin reviews it. */
export async function createVacancy(ctx: AppContext, input: VacancyInput | null): Promise<{ id: number }> {
  await vacancyValidator(ctx.clock)({ vacancy: input })
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  await ensureVacancyReferences(db, input!)
  const vacancy = await db.vacancy.create({
    data: { ...vacancyData(input!), companyId: partner.companyId, authorPartnerId: partner.id, status: 'Pending', skills: { create: vacancySkills(input!) } },
  })
  await notify(db, await adminUserIds(db), 'ContentSubmitted', `New vacancy to review: ${vacancy.title}`,
    `${fullName(partner)} submitted it for approval.`, NotificationLinks.VacancyApprovals, ctx.clock.utcNow())
  return { id: vacancy.id }
}
