import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { dateOnlyOf, formatDateOnly } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import { currentPartner, fullName } from '../../common/currentProfile.js'
import { ForbiddenError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { EventAttendanceDto } from './industryEventDtos.js'

/** The host company's attendance sheet for one of its events. */
export async function getEventAttendance(ctx: AppContext, eventId: number): Promise<EventAttendanceDto> {
  const partner = await currentPartner(ctx.db, ctx.user)
  const e = await ctx.db.industryEvent.findUnique({
    where: { id: eventId }, include: { registrations: { include: { student: true, team: { select: { name: true } } } } },
  })
  if (!e) throw NotFoundError.for('Event', eventId)
  if (e.companyId !== partner.companyId) throw new ForbiddenError('This event belongs to another company.')
  const today = dateOnlyOf(ctx.clock.utcNow())
  const attendees = [...e.registrations]
    .sort((a, b) => compareText(a.team?.name ?? '~', b.team?.name ?? '~') || compareText(a.student.lastName, b.student.lastName)
      || compareText(a.student.firstName, b.student.firstName))
    .map((r) => ({
      registrationId: r.id, studentName: fullName(r.student), studentNo: r.student.studentNo, programme: r.student.programme,
      teamName: r.team?.name ?? null, registeredAt: r.registeredAt, attended: r.attended, certificateCode: r.certificateCode,
    }))
  return {
    eventId: e.id, title: e.title, startDate: formatDateOnly(e.startDate), endDate: formatDateOnly(e.endDate),
    hasStarted: IndustryEventRules.hasStarted(e, today), hasEnded: IndustryEventRules.hasEnded(e, today), attendees,
  }
}
