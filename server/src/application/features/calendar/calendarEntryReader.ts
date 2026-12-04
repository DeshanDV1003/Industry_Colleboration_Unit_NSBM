import type { Prisma } from '@prisma/client'
import { isCalendarEventVisibleTo } from '../../../domain/entities/calendarEvent.js'
import { venueDisplayName } from '../../../domain/rules/venueBookingRules.js'
import { Roles } from '../../../domain/roles.js'
import { addDays, clock, dateOnlyOf, formatDateOnly } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import { currentPartner, currentStudent } from '../../common/currentProfile.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { calendarEntry, CalendarEntrySource, type CalendarEntryDto } from './calendarDtos.js'

/**
 * Builds a viewer's calendar for any date range: the Unit events meant for them plus their own dates.
 * Shared by the year calendar and the weekly digest.
 */
export async function readCalendarEntries(ctx: AppContext, from: Date, to: Date): Promise<CalendarEntryDto[]> {
  const db = ctx.db
  const role = ctx.user.role ?? ''
  const entries: CalendarEntryDto[] = []
  let studentPathId: number | null = null
  if (role === Roles.Student) {
    const student = await currentStudent(db, ctx.user)
    studentPathId = student.careerPathId
    entries.push(...await studentDates(db, student.id, studentPathId, from, to))
    entries.push(...await studentHalls(db, student, from, to))
  } else if (role === Roles.Industry) {
    const partner = await currentPartner(db, ctx.user)
    entries.push(...await vacancyClosings(db, { companyId: partner.companyId }, from, to))
  } else if (role === Roles.Admin) {
    entries.push(...await vacancyClosings(db, { status: 'Approved' }, from, to))
  }
  // Visibility is a domain rule, so the range's events are loaded and filtered in memory.
  const events = await db.calendarEvent.findMany({ where: { startDate: { lte: to }, endDate: { gte: from } }, include: { careerPath: { select: { name: true } } } })
  entries.push(...events.filter((e) => isCalendarEventVisibleTo(e, role, studentPathId)).map((e) => calendarEntry(
    `event-${e.id}`, 'UnitEvent', e.title, e.description, formatDateOnly(e.startDate), formatDateOnly(e.endDate), {
      eventId: e.id, eventType: e.type, audience: e.audience, location: e.location, careerPathId: e.careerPathId,
      careerPathName: e.careerPath?.name ?? null, industryTaskId: e.industryTaskId, vacancyId: e.vacancyId,
    })))
  entries.push(...await partnerEvents(db, from, to))
  return entries.sort((a, b) => a.startDate.localeCompare(b.startDate)
    || CalendarEntrySource.numberOf(a.source) - CalendarEntrySource.numberOf(b.source) || compareText(a.title, b.title))
}

/** Approved partner events are public within the platform, so every role sees them. */
async function partnerEvents(db: Db, from: Date, to: Date): Promise<CalendarEntryDto[]> {
  const hosted = await db.industryEvent.findMany({
    where: { status: 'Approved', startDate: { lte: to }, endDate: { gte: from } }, include: { company: { select: { name: true } } },
  })
  return hosted.map((e) => calendarEntry(`industry-event-${e.id}`, 'IndustryEvent', e.title, `${e.format} hosted by ${e.company.name}.`,
    formatDateOnly(e.startDate), formatDateOnly(e.endDate), { location: e.location, industryEventId: e.id }))
}

async function studentDates(db: Db, studentId: number, pathId: number | null, from: Date, to: Date): Promise<CalendarEntryDto[]> {
  const end = addDays(to, 1)
  const planner = await db.plannerItem.findMany({ where: { studentId, isDone: false, dueDate: { gte: from, lte: to } } })
  const assigned = await db.taskAssignment.findMany({ where: { studentId, assignedAt: { gte: from, lt: end } }, include: { task: { select: { title: true } } } })
  const invites = await db.internshipApplication.findMany({
    where: { studentId, status: 'InterviewInvited', statusChangedAt: { gte: from, lt: end } },
    include: { vacancy: { select: { title: true, company: { select: { name: true } } } } },
  })
  const closings = pathId === null ? [] : await vacancyClosings(db, { status: 'Approved', careerPathId: pathId }, from, to)
  return [
    ...planner.map((p) => calendarEntry(`planner-${p.id}`, 'PlannerDeadline', p.title, p.notes, formatDateOnly(p.dueDate!), formatDateOnly(p.dueDate!))),
    ...assigned.map((a) => {
      const day = formatDateOnly(dateOnlyOf(a.assignedAt))
      const note = a.note === null ? `Suggested by ${a.lecturerName}.` : `${a.lecturerName}: ${a.note}`
      return calendarEntry(`assigned-${a.id}`, 'AssignedTask', `Task assigned: ${a.task.title}`, note, day, day, { industryTaskId: a.taskId })
    }),
    ...invites.map((i) => {
      const day = formatDateOnly(dateOnlyOf(i.statusChangedAt))
      return calendarEntry(`invite-${i.id}`, 'InterviewInvite', `Interview invitation: ${i.vacancy.title}`, `${i.vacancy.company.name} invited you to interview.`,
        day, day, { vacancyId: i.vacancyId })
    }),
    ...closings,
  ]
}

/** Halls allocated to the student's cohort for lectures, and to partner events they registered for. */
async function studentHalls(db: Db, student: { id: number; programme: string; academicYear: number }, from: Date, to: Date): Promise<CalendarEntryDto[]> {
  const registered = (await db.eventRegistration.findMany({ where: { studentId: student.id }, select: { eventId: true } })).map((r) => r.eventId)
  const halls = await db.venueBooking.findMany({
    where: {
      date: { gte: from, lte: to },
      OR: [{ purpose: 'Lecture', programme: student.programme, academicYear: student.academicYear }, { industryEventId: { in: registered } }],
    },
    include: { venue: true },
  })
  return halls.map((b) => {
    const venue = venueDisplayName(b.venue)
    const day = formatDateOnly(b.date)
    return calendarEntry(`hall-${b.id}`, 'HallBooking', b.title, `${clock(b.startTime)}–${clock(b.endTime)} in ${venue}, ${b.venue.building}.`, day, day,
      { location: venue, industryEventId: b.industryEventId })
  })
}

async function vacancyClosings(db: Db, scope: Prisma.VacancyWhereInput, from: Date, to: Date): Promise<CalendarEntryDto[]> {
  const vacancies = await db.vacancy.findMany({ where: { ...scope, closingDate: { gte: from, lte: to } }, include: { company: { select: { name: true } } } })
  return vacancies.map((v) => calendarEntry(`vacancy-${v.id}`, 'VacancyClosing', `Applications close: ${v.title}`, `${v.company.name} internship vacancy.`,
    formatDateOnly(v.closingDate), formatDateOnly(v.closingDate), { vacancyId: v.id }))
}
