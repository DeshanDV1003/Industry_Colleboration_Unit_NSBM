import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import { currentStudent, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import type { EventDetailDto } from './eventHubDtos.js'
import { toCard } from './eventHubMapping.js'

/** An approved event with the student's registration, team and certificate. */
export async function getEventForStudent(ctx: AppContext, id: number): Promise<EventDetailDto> {
  const student = await currentStudent(ctx.db, ctx.user)
  const e = await ctx.db.industryEvent.findFirst({
    where: { id, status: 'Approved' },
    include: { company: { select: { name: true } }, teams: true, registrations: { include: { student: true } } },
  })
  if (!e) throw NotFoundError.for('Event', id)
  const mine = e.registrations.find((r) => r.studentId === student.id)
  const myTeam = mine?.teamId != null ? e.teams.find((t) => t.id === mine.teamId)! : null
  const myTeamDto = myTeam === null ? null : {
    id: myTeam.id, name: myTeam.name, joinCode: myTeam.joinCode, isCaptain: myTeam.captainStudentId === student.id,
    members: e.registrations.filter((r) => r.teamId === myTeam.id).sort((a, b) => a.registeredAt.getTime() - b.registeredAt.getTime())
      .map((r) => ({ name: fullName(r.student), isCaptain: r.studentId === myTeam.captainStudentId, isMe: r.studentId === student.id })),
  }
  const teams = [...e.teams].sort((a, b) => compareText(a.name, b.name)).map((t) => {
    const count = IndustryEventRules.memberCount(e.registrations, t.id)
    return { id: t.id, name: t.name, memberCount: count, isFull: e.maxTeamSize !== null && count >= e.maxTeamSize }
  })
  return { event: toCard(e, student.id, dateOnlyOf(ctx.clock.utcNow())), description: e.description, myTeam: myTeamDto, teams, myCertificateCode: mine?.certificateCode ?? null }
}
