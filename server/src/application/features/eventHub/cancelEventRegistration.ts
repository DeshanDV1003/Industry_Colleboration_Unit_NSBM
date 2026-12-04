import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { applyTeamExit, loadApprovedEvent } from './eventHubMapping.js'

/** Gives up a place before registration closes. The student also leaves their team. */
export async function cancelEventRegistration(ctx: AppContext, eventId: number): Promise<void> {
  const student = await currentStudent(ctx.db, ctx.user)
  const event = await loadApprovedEvent(ctx.db, eventId)
  const { registration, exit } = IndustryEventRules.planCancellation(event, event.registrations, event.teams, student.id, dateOnlyOf(ctx.clock.utcNow()))
  await ctx.db.eventRegistration.delete({ where: { id: registration.id } })
  await applyTeamExit(ctx.db, exit)
}
