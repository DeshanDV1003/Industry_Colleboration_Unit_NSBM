import { EventRegistrationRules } from '../../../domain/entities/eventRegistration.js'
import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { currentPartner } from '../../common/currentProfile.js'
import { BusinessRuleError, ForbiddenError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { loadEventAggregate } from './industryEventQueries.js'

export interface SetAttendanceCommand { eventId: number; registrationId: number; attended: boolean }

const validate = validator<SetAttendanceCommand>((r) => {
  r.rule('EventId', (x) => x.eventId).greaterThan(0)
  r.rule('RegistrationId', (x) => x.registrationId).greaterThan(0)
})

/** The host records whether a registered student came. Allowed once the event has started. */
export async function setAttendance(ctx: AppContext, command: SetAttendanceCommand): Promise<void> {
  await validate(command)
  const partner = await currentPartner(ctx.db, ctx.user)
  const event = await loadEventAggregate(ctx.db, command.eventId)
  if (event.companyId !== partner.companyId) throw new ForbiddenError('This event belongs to another company.')
  if (!IndustryEventRules.hasStarted(event, dateOnlyOf(ctx.clock.utcNow())))
    throw new BusinessRuleError('Attendance can be recorded once the event has started.')
  const registration = event.registrations.find((r) => r.id === command.registrationId)
  if (!registration) throw NotFoundError.for('Registration', command.registrationId)
  EventRegistrationRules.ensureAttendanceChange(registration, command.attended)
  await ctx.db.eventRegistration.update({ where: { id: registration.id }, data: { attended: command.attended } })
}
