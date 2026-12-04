import type { Db } from '../../application/common/interfaces.js'
import { approval } from '../../domain/entities/partnerContent.js'
import { ShareCodeRules } from '../../domain/rules/shareCodeRules.js'
import { addDays, dateOnlyOf } from '../../shared/dates.js'
import data from './data/eventData.json' with { type: 'json' }
import { lookups, must, SeedReviewer } from './seedContext.js'

/** Demo partner events, with registrations, teams, attendance and certificates where the event is past. */
export async function seedEvents(db: Db): Promise<void> {
  if (await db.industryEvent.count() > 0) return
  const now = new Date()
  const today = dateOnlyOf(now)
  const { companies, partners } = await lookups(db)
  const students = new Map((await db.student.findMany({ select: { id: true, studentNo: true } })).map((s) => [s.studentNo, s.id]))
  for (const seed of data.events) {
    const start = addDays(today, seed.startsInDays)
    const before = Math.min(seed.startsInDays, 0)
    const event = await db.industryEvent.create({
      data: {
        companyId: must(companies, seed.company), authorPartnerId: must(partners, seed.authorEmail), title: seed.title, description: seed.description,
        format: seed.format, location: seed.location, startDate: start, endDate: addDays(start, seed.days - 1),
        registrationClosesOn: addDays(today, seed.registrationClosesInDays), capacity: seed.capacity, minTeamSize: seed.minTeam, maxTeamSize: seed.maxTeam,
        ...(seed.approved ? approval(SeedReviewer, addDays(now, before - 10), null) : { status: 'Pending' }),
      },
    })
    const registrations = new Map<string, number>()
    for (const studentNo of seed.registeredStudentNos.filter((n) => students.has(n))) {
      const r = await db.eventRegistration.create({ data: { eventId: event.id, studentId: students.get(studentNo)!, registeredAt: addDays(now, before - 5) } })
      registrations.set(studentNo, r.id)
    }
    for (const teamSeed of seed.teams.filter((t) => registrations.has(t.captainStudentNo))) {
      const team = await db.eventTeam.create({
        data: { eventId: event.id, name: teamSeed.name, joinCode: ShareCodeRules.newTeamJoinCode(), captainStudentId: students.get(teamSeed.captainStudentNo)!, createdAt: addDays(now, before - 4) },
      })
      const members = [teamSeed.captainStudentNo, ...teamSeed.memberStudentNos].filter((n) => registrations.has(n)).map((n) => registrations.get(n)!)
      await db.eventRegistration.updateMany({ where: { id: { in: members } }, data: { teamId: team.id } })
    }
    for (const studentNo of seed.attendedStudentNos.filter((n) => registrations.has(n))) {
      await db.eventRegistration.update({
        where: { id: registrations.get(studentNo)! },
        data: { attended: true, ...(seed.certificatesIssued ? { certificateCode: ShareCodeRules.newCertificateCode(), certificateIssuedAt: addDays(now, seed.startsInDays + 2) } : {}) },
      })
    }
  }
}
