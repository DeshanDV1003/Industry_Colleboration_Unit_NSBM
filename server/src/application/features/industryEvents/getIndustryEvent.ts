import type { EventFormat, ModerationStatus } from '../../../domain/enums.js'
import { canBeEdited, canBeReviewed } from '../../../domain/entities/partnerContent.js'
import { formatDateOnly } from '../../../shared/dates.js'
import { ensureCompanyAccess } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { IndustryEventDto } from './industryEventDtos.js'

/** One event for its own company (to edit) or a Unit admin (to review). */
export async function getIndustryEvent(ctx: AppContext, id: number): Promise<IndustryEventDto> {
  const e = await ctx.db.industryEvent.findUnique({
    where: { id }, include: { company: { select: { name: true } }, _count: { select: { registrations: true } } },
  })
  if (!e) throw NotFoundError.for('Event', id)
  await ensureCompanyAccess(ctx.db, ctx.user, e.companyId)
  return {
    id: e.id, title: e.title, description: e.description, companyName: e.company.name, format: e.format as EventFormat,
    startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate), location: e.location, capacity: e.capacity,
    registrationClosesOn: formatDateOnly(e.registrationClosesOn), minTeamSize: e.minTeamSize, maxTeamSize: e.maxTeamSize,
    registeredCount: e._count.registrations, status: e.status as ModerationStatus, reviewedBy: e.reviewedBy, reviewNote: e.reviewNote,
    canBeEdited: canBeEdited(e), canBeReviewed: canBeReviewed(e),
  }
}
