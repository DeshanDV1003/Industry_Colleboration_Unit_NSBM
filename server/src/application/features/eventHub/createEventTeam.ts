import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { loadApprovedEvent } from './eventHubMapping.js'

export interface CreateEventTeamCommand { eventId: number; name: string | null }

const validate = validator<CreateEventTeamCommand>((r) => r.rule('Name', (x) => x.name).notEmpty().minimumLength(2).maximumLength(60))

/** Starts a team for a team event. The creator becomes captain and gets a join code to share. */
export async function createEventTeam(ctx: AppContext, command: CreateEventTeamCommand): Promise<{ joinCode: string }> {
  await validate(command)
  const student = await currentStudent(ctx.db, ctx.user)
  const event = await loadApprovedEvent(ctx.db, command.eventId)
  const now = ctx.clock.utcNow()
  const name = command.name!.trim()
  const { registration, joinCode } = IndustryEventRules.planNewTeam(event, event.registrations, event.teams, student.id, name, now)
  const team = await ctx.db.eventTeam.create({ data: { eventId: event.id, name, joinCode, captainStudentId: student.id, createdAt: now } })
  await ctx.db.eventRegistration.update({ where: { id: registration.id }, data: { teamId: team.id } })
  return { joinCode }
}
