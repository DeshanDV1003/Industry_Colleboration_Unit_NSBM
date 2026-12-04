import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { applyTeamExit, loadApprovedEvent } from './eventHubMapping.js'

/** Leaves the current team but keeps the event registration. An empty team is removed. */
export async function leaveEventTeam(ctx: AppContext, eventId: number): Promise<void> {
  const student = await currentStudent(ctx.db, ctx.user)
  const event = await loadApprovedEvent(ctx.db, eventId)
  const { registration, exit } = IndustryEventRules.planLeave(event, event.registrations, event.teams, student.id, dateOnlyOf(ctx.clock.utcNow()))
  await ctx.db.eventRegistration.update({ where: { id: registration.id }, data: { teamId: null } })
  await applyTeamExit(ctx.db, exit)
}
