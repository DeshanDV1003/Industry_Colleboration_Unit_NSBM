import { Roles } from '../../../domain/roles.js'
import { addDays, dateOnlyOf, formatDateOnly } from '../../../shared/dates.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { readCalendarEntries } from '../calendar/calendarEntryReader.js'
import { nextStep, notificationOrder, toNotificationDto, type NextStepDto, type WeeklyDigestDto } from './notificationDtos.js'

const DaysAhead = 7
const RecentUnreadShown = 5

/** The "your week" digest, computed on request: the next seven days of the user's calendar, unread notifications, and next steps. */
export async function getWeeklyDigest(ctx: AppContext): Promise<WeeklyDigestDto> {
  const from = dateOnlyOf(ctx.clock.utcNow())
  const to = addDays(from, DaysAhead - 1)
  const upcoming = await readCalendarEntries(ctx, from, to)
  const where = { recipientUserId: ctx.user.userId ?? '', readAt: null }
  const unreadCount = await ctx.db.notification.count({ where })
  const recentUnread = (await ctx.db.notification.findMany({ where, orderBy: notificationOrder, take: RecentUnreadShown })).map(toNotificationDto)
  const steps = ctx.user.role === Roles.Student ? await studentSteps(ctx, from)
    : ctx.user.role === Roles.Admin ? await adminSteps(ctx.db)
      : ctx.user.role === Roles.Registrar ? await registrarSteps(ctx.db, from) : []
  return { from: formatDateOnly(from), to: formatDateOnly(to), upcoming, unreadCount, recentUnread, nextSteps: steps }
}

async function studentSteps(ctx: AppContext, today: Date): Promise<NextStepDto[]> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = student.careerPathId
  if (pathId === null) return [nextStep('ChooseCareerPath')]
  const steps: NextStepDto[] = []
  if (!await db.baselineAttempt.findFirst({ where: { studentId: student.id, careerPathId: pathId } })) steps.push(nextStep('TakeBaseline'))
  const next = await db.roadmapStep.findFirst({
    where: { careerPathId: pathId, completions: { none: { studentId: student.id } } }, orderBy: { sortOrder: 'asc' }, select: { title: true },
  })
  if (next) steps.push(nextStep('ContinueRoadmap', { subject: next.title }))
  const overdue = await db.plannerItem.count({ where: { studentId: student.id, isDone: false, dueDate: { lt: today } } })
  if (overdue > 0) steps.push(nextStep('OverduePlannerItems', { count: overdue }))
  const tried = new Set((await db.taskAttempt.findMany({ where: { studentId: student.id }, select: { taskId: true } })).map((t) => t.taskId))
  const untried = (await db.taskAssignment.findMany({ where: { studentId: student.id }, orderBy: { assignedAt: 'desc' }, include: { task: { select: { title: true } } } }))
    .find((a) => !tried.has(a.taskId))
  if (untried) steps.push(nextStep('TryAssignedTask', { subject: untried.task.title, targetId: untried.taskId }))
  return steps
}

async function adminSteps(db: Db): Promise<NextStepDto[]> {
  const pending = await db.industryTask.count({ where: { status: 'Pending' } }) + await db.vacancy.count({ where: { status: 'Pending' } })
  return pending > 0 ? [nextStep('ReviewPendingContent', { count: pending })] : []
}

/** Upcoming approved partner events that have no hall yet. */
async function registrarSteps(db: Db, today: Date): Promise<NextStepDto[]> {
  const withoutHall = await db.industryEvent.count({ where: { status: 'Approved', endDate: { gte: today }, venueBookings: { none: {} } } })
  return withoutHall > 0 ? [nextStep('AllocateEventHalls', { count: withoutHall })] : []
}
