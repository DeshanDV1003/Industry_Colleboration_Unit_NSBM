import type { EventFormat } from '../../../domain/enums.js'
import { IndustryEventRules, type EventFacts, type RegistrationFacts } from '../../../domain/entities/industryEvent.js'
import { EventRegistrationRules } from '../../../domain/entities/eventRegistration.js'
import { formatDateOnly } from '../../../shared/dates.js'
import { NotFoundError } from '../../common/errors.js'
import type { Db } from '../../common/interfaces.js'
import type { CertificateDto, EventCardDto } from './eventHubDtos.js'

type CardSource = EventFacts & {
  id: number; title: string; format: string; location: string; company: { name: string }
  registrations: (RegistrationFacts & { attended: boolean; certificateCode: string | null })[]
}

export function toCard(e: CardSource, studentId: number, today: Date): EventCardDto {
  const mine = e.registrations.find((r) => r.studentId === studentId)
  const open = IndustryEventRules.acceptsRegistrations(e, today)
  return {
    id: e.id, title: e.title, companyName: e.company.name, format: e.format as EventFormat, startDate: formatDateOnly(e.startDate),
    endDate: formatDateOnly(e.endDate), location: e.location, capacity: e.capacity, registeredCount: e.registrations.length,
    registrationClosesOn: formatDateOnly(e.registrationClosesOn), minTeamSize: e.minTeamSize, maxTeamSize: e.maxTeamSize,
    isRegistered: mine !== undefined, registrationOpen: open, isOpen: open && !IndustryEventRules.isFull(e, e.registrations),
    hasEnded: IndustryEventRules.hasEnded(e, today), hasCertificate: mine ? EventRegistrationRules.hasCertificate(mine) : false,
  }
}

/** An approved event with registrations and teams loaded, for student commands. Students only ever see approved events. */
export async function loadApprovedEvent(db: Db, id: number) {
  const event = await db.industryEvent.findFirst({ where: { id, status: 'Approved' }, include: { registrations: true, teams: true } })
  if (!event) throw NotFoundError.for('Event', id)
  return event
}

/** Certificates among the matching registrations, newest first. */
export async function certificates(db: Db, where: { studentId?: number; certificateCode?: string }): Promise<CertificateDto[]> {
  const rows = await db.eventRegistration.findMany({
    where: { ...where, certificateCode: where.certificateCode ?? { not: null } },
    orderBy: { certificateIssuedAt: 'desc' },
    select: {
      certificateCode: true, certificateIssuedAt: true, team: { select: { name: true } },
      student: { select: { firstName: true, lastName: true } },
      event: { select: { title: true, format: true, startDate: true, endDate: true, company: { select: { name: true } } } },
    },
  })
  return rows.map((r) => ({
    code: r.certificateCode!, studentName: `${r.student.firstName} ${r.student.lastName}`, eventTitle: r.event.title, companyName: r.event.company.name,
    format: r.event.format as EventFormat, startDate: formatDateOnly(r.event.startDate), endDate: formatDateOnly(r.event.endDate),
    teamName: r.team?.name ?? null, issuedAt: r.certificateIssuedAt!,
  }))
}

/** Applies a team exit: deletes an emptied team or hands the captaincy on. */
export async function applyTeamExit(db: Db, exit: { teamId: number | null; deleteTeam: boolean; newCaptainStudentId: number | null }): Promise<void> {
  if (exit.teamId === null) return
  if (exit.deleteTeam) await db.eventTeam.delete({ where: { id: exit.teamId } })
  else if (exit.newCaptainStudentId !== null) await db.eventTeam.update({ where: { id: exit.teamId }, data: { captainStudentId: exit.newCaptainStudentId } })
}
