import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { ShareCodeRules } from '../../../domain/rules/shareCodeRules.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { loadApprovedEvent } from './eventHubMapping.js'

export interface JoinEventTeamCommand { eventId: number; joinCode: string | null }

const validate = validator<JoinEventTeamCommand>((r) => {
  r.rule('JoinCode', (x) => x.joinCode).notEmpty()
    .must((c) => c == null || c.trim().length === ShareCodeRules.TeamJoinCodeLength)
    .withMessage(`A join code has ${ShareCodeRules.TeamJoinCodeLength} characters.`)
})

/** Joins a teammate's team with the join code they shared. */
export async function joinEventTeam(ctx: AppContext, command: JoinEventTeamCommand): Promise<void> {
  await validate(command)
  const student = await currentStudent(ctx.db, ctx.user)
  const event = await loadApprovedEvent(ctx.db, command.eventId)
  const { registration, team } = IndustryEventRules.planJoin(event, event.registrations, event.teams, student.id, command.joinCode!, dateOnlyOf(ctx.clock.utcNow()))
  await ctx.db.eventRegistration.update({ where: { id: registration.id }, data: { teamId: team.id } })
}
