import type { ApplicationStatus } from '../../../domain/enums.js'
import { PrivacyRules } from '../../../domain/rules/privacyRules.js'
import { roundHalfEven } from '../../../domain/rules/skillSignalRules.js'
import { venueDisplayName } from '../../../domain/rules/venueBookingRules.js'
import { addDays, dateOnlyOf, formatDateOnly, minutesOf, weekStart } from '../../../shared/dates.js'
import { compareText } from '../../../shared/text.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

/** One Monday-to-Sunday week of activity, counted across all students. */
export interface WeekActivityDto { weekStart: string; activeStudents: number; taskAttempts: number; interviewAnswers: number; applications: number }
/** Applications to one company's vacancies, by where they stand. */
export interface CompanyPipelineDto {
  company: string; submitted: number; underReview: number; shortlisted: number; interviewInvited: number; notSelected: number; total: number
}
/** attended is null when too few registered to show it without describing individuals. */
export interface EventAttendanceDto { event: string; date: string; registered: number; attended: number | null }
/** Booked hours against teaching hours (07:00–21:00, Monday to Friday) in the coming weeks. */
export interface VenueUsageDto { venue: string; bookedHours: number; availableHours: number }
/** How far students on one career path have got; rates are withheld for groups smaller than the privacy minimum. */
export interface PathReadinessDto { careerPath: string; students: number; baselineTaken: number | null; averageRoadmapPercent: number | null }
/** Aggregate figures for the Unit head and lecturers. Nothing identifies, scores or ranks an individual student. */
export interface AnalyticsDto {
  weeks: number; students: number; activeStudentsInPeriod: number; applicationsInPeriod: number; upcomingHallWeeks: number; minGroupSize: number
  activity: WeekActivityDto[]; pipeline: CompanyPipelineDto[]; events: EventAttendanceDto[]; halls: VenueUsageDto[]; readiness: PathReadinessDto[]
}

export const HallWeeks = 4
const TeachingHoursPerDay = 14 // VenueBookingRules: 07:00–21:00

interface Practice { studentId: number; at: Date; kind: string }

const validate = validator<{ weeks: number }>((r) => r.rule('Weeks', (x) => x.weeks).inclusiveBetween(4, 52))

/** The analytics dashboard for the last N weeks (activity, applications, events) and the next four weeks (halls). */
export async function getAnalytics(ctx: AppContext, weeks: number): Promise<AnalyticsDto> {
  await validate({ weeks })
  const db = ctx.db
  const today = dateOnlyOf(ctx.clock.utcNow())
  const firstWeek = addDays(weekStart(today), -7 * (weeks - 1))
  const practice = await loadPractice(db, firstWeek)
  const activity = await loadActivity(db, practice, firstWeek, weeks)
  return {
    weeks, students: await db.student.count(), activeStudentsInPeriod: new Set(practice.map((p) => p.studentId)).size,
    applicationsInPeriod: activity.reduce((sum, w) => sum + w.applications, 0), upcomingHallWeeks: HallWeeks, minGroupSize: PrivacyRules.MinGroupSize,
    activity,
    pipeline: await loadPipeline(db, firstWeek),
    events: await loadEvents(db, firstWeek, today),
    halls: await loadHalls(db, today),
    readiness: await loadReadiness(db),
  }
}

/** Everything that counts as practice, as (student, time) pairs since from. */
async function loadPractice(db: Db, from: Date): Promise<Practice[]> {
  const sel = { studentId: true } as const
  const tasks = (await db.taskAttempt.findMany({ where: { submittedAt: { gte: from } }, select: { ...sel, submittedAt: true } })).map((a) => ({ studentId: a.studentId, at: a.submittedAt, kind: 'task' }))
  const interviews = (await db.interviewAnswer.findMany({ where: { answeredAt: { gte: from } }, select: { ...sel, answeredAt: true } })).map((a) => ({ studentId: a.studentId, at: a.answeredAt, kind: 'interview' }))
  const baselines = (await db.baselineAttempt.findMany({ where: { completedAt: { gte: from } }, select: { ...sel, completedAt: true } })).map((a) => ({ studentId: a.studentId, at: a.completedAt, kind: 'baseline' }))
  const checks = (await db.knowledgeCheckSubmission.findMany({ where: { submittedAt: { gte: from } }, select: { ...sel, submittedAt: true } })).map((a) => ({ studentId: a.studentId, at: a.submittedAt, kind: 'check' }))
  const roadmap = (await db.roadmapStepCompletion.findMany({ where: { completedAt: { gte: from } }, select: { ...sel, completedAt: true } })).map((a) => ({ studentId: a.studentId, at: a.completedAt, kind: 'roadmap' }))
  return [...tasks, ...interviews, ...baselines, ...checks, ...roadmap]
}

async function loadActivity(db: Db, practice: Practice[], firstWeek: Date, weeks: number): Promise<WeekActivityDto[]> {
  const applications = (await db.internshipApplication.findMany({ where: { submittedAt: { gte: firstWeek } }, select: { submittedAt: true } })).map((a) => a.submittedAt)
  const weekOf = (at: Date) => weekStart(at).getTime()
  return Array.from({ length: weeks }, (_, i) => {
    const week = addDays(firstWeek, 7 * i)
    const inWeek = practice.filter((p) => weekOf(p.at) === week.getTime())
    return {
      weekStart: formatDateOnly(week),
      activeStudents: new Set(inWeek.map((p) => p.studentId)).size,
      taskAttempts: inWeek.filter((p) => p.kind === 'task').length,
      interviewAnswers: inWeek.filter((p) => p.kind === 'interview').length,
      applications: applications.filter((a) => weekOf(a) === week.getTime()).length,
    }
  })
}

async function loadPipeline(db: Db, from: Date): Promise<CompanyPipelineDto[]> {
  const rows = await db.internshipApplication.findMany({ where: { submittedAt: { gte: from } }, select: { status: true, vacancy: { select: { company: { select: { name: true } } } } } })
  const companies = new Map<string, Record<ApplicationStatus, number>>()
  for (const r of rows) {
    const name = r.vacancy.company.name
    const counts = companies.get(name) ?? { Submitted: 0, UnderReview: 0, Shortlisted: 0, InterviewInvited: 0, NotSelected: 0 }
    counts[r.status as ApplicationStatus]++
    companies.set(name, counts)
  }
  return [...companies].map(([company, c]) => ({
    company, submitted: c.Submitted, underReview: c.UnderReview, shortlisted: c.Shortlisted, interviewInvited: c.InterviewInvited, notSelected: c.NotSelected,
    total: c.Submitted + c.UnderReview + c.Shortlisted + c.InterviewInvited + c.NotSelected,
  })).sort((a, b) => b.total - a.total || compareText(a.company, b.company))
}

/** Approved events that have finished in the period, so attendance is final. */
async function loadEvents(db: Db, from: Date, today: Date): Promise<EventAttendanceDto[]> {
  const events = await db.industryEvent.findMany({
    where: { status: 'Approved', endDate: { gte: from, lt: today } }, orderBy: { startDate: 'asc' },
    select: { title: true, startDate: true, registrations: { select: { attended: true } } },
  })
  return events.map((e) => ({
    event: e.title, date: formatDateOnly(e.startDate), registered: e.registrations.length,
    attended: PrivacyRules.canShowRate(e.registrations.length) ? e.registrations.filter((r) => r.attended).length : null,
  }))
}

async function loadHalls(db: Db, today: Date): Promise<VenueUsageDto[]> {
  const end = addDays(today, 7 * HallWeeks)
  const weekdays = Array.from({ length: 7 * HallWeeks }, (_, i) => addDays(today, i)).filter((d) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6).length
  const bookings = await db.venueBooking.findMany({ where: { date: { gte: today, lt: end } }, select: { venueId: true, startTime: true, endTime: true } })
  const venues = await db.venue.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } })
  return venues.map((v) => ({
    venue: venueDisplayName(v),
    bookedHours: roundHalfEven(bookings.filter((b) => b.venueId === v.id).reduce((sum, b) => sum + (minutesOf(b.endTime) - minutesOf(b.startTime)) / 60, 0)),
    availableHours: weekdays * TeachingHoursPerDay,
  }))
}

async function loadReadiness(db: Db): Promise<PathReadinessDto[]> {
  const students = await db.student.findMany({ where: { careerPathId: { not: null } }, orderBy: { id: 'asc' }, select: { id: true, careerPathId: true, careerPath: { select: { name: true } } } })
  const baselines = new Set((await db.baselineAttempt.findMany({ select: { studentId: true, careerPathId: true } })).map((b) => `${b.studentId}:${b.careerPathId}`))
  const completions = await db.roadmapStepCompletion.findMany({ select: { studentId: true, roadmapStep: { select: { careerPathId: true } } } })
  const steps = await db.roadmapStep.groupBy({ by: ['careerPathId'], _count: { _all: true } })
  const stepCount = new Map(steps.map((s) => [s.careerPathId, s._count._all]))
  const groups = new Map<string, { baseline: boolean; percent: number }[]>()
  for (const s of students) {
    const done = completions.filter((c) => c.studentId === s.id && c.roadmapStep.careerPathId === s.careerPathId).length
    const total = stepCount.get(s.careerPathId!) ?? 0
    const list = groups.get(s.careerPath!.name) ?? []
    list.push({ baseline: baselines.has(`${s.id}:${s.careerPathId}`), percent: total === 0 ? 0 : (100 * done) / total })
    groups.set(s.careerPath!.name, list)
  }
  return [...groups].map(([careerPath, g]) => PrivacyRules.canShowRate(g.length)
    ? { careerPath, students: g.length, baselineTaken: g.filter((s) => s.baseline).length, averageRoadmapPercent: roundHalfEven(g.reduce((sum, s) => sum + s.percent, 0) / g.length) }
    : { careerPath, students: g.length, baselineTaken: null, averageRoadmapPercent: null })
    .sort((a, b) => compareText(a.careerPath, b.careerPath))
}
