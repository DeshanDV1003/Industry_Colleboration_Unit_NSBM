import { CalendarAudience, CalendarEventType } from '../../../domain/enums.js'
import { daysBetween } from '../../../shared/dates.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import type { Db } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { CalendarEventInput } from './calendarDtos.js'

export const MaxSpanDays = 92

const isNull = (v: unknown) => v === null || v === undefined

/** Validates the event sent as "Event". */
export const validateCalendarEvent = validator<{ id?: number; event: CalendarEventInput | null }>((r) => {
  r.rule('Id', (x) => x.id).greaterThan(0).when((x) => x.id !== undefined)
  r.rule('Event', (x) => x.event).notNull()
  r.child('Event', (x) => x.event, (c) => {
    c.rule('Title', (x) => x.title).notEmpty().maximumLength(150)
    c.rule('Description', (x) => x.description).maximumLength(2000)
    c.rule('Location', (x) => x.location).maximumLength(150)
    c.rule('Type', (x) => x.type).isInEnum(CalendarEventType)
    c.rule('Audience', (x) => x.audience).isInEnum(CalendarAudience)
    c.rule('EndDate', (x) => x.endDate)
      .greaterThanOrEqualTo((x) => x.startDate).withMessage('The end date cannot be before the start date.')
      .must((end, x) => end == null || x.startDate == null || daysBetween(x.startDate, end) <= MaxSpanDays).withMessage(`An event can last at most ${MaxSpanDays} days.`)
    c.rule('CareerPathId', (x) => x.careerPathId).must(isNull).when((x) => x.audience !== 'Students').withMessage('Only student events can target a career path.')
    c.rule('IndustryTaskId', (x) => x.industryTaskId).notNull().when((x) => x.type === 'TaskRelease').withMessage('Choose the industry task being released.')
    c.rule('IndustryTaskId', (x) => x.industryTaskId).must(isNull).when((x) => x.type !== 'TaskRelease').withMessage('Only task releases link to an industry task.')
    c.rule('VacancyId', (x) => x.vacancyId).must(isNull).when((x) => x.type !== 'InterviewDrive' && x.type !== 'ApplicationWindow')
      .withMessage('Only interview drives and application windows link to a vacancy.')
  })
})

/** Checks linked records exist. */
export async function ensureCalendarLinks(db: Db, input: CalendarEventInput): Promise<void> {
  if (input.careerPathId !== null && !await db.careerPath.findUnique({ where: { id: input.careerPathId } }))
    throw NotFoundError.for('Career path', input.careerPathId)
  if (input.industryTaskId !== null && !await db.industryTask.findFirst({ where: { id: input.industryTaskId, status: 'Approved' } }))
    throw new BusinessRuleError('Only approved industry tasks can be released on the calendar.')
  if (input.vacancyId !== null && !await db.vacancy.findFirst({ where: { id: input.vacancyId, status: 'Approved' } }))
    throw new BusinessRuleError('Only approved vacancies can be linked to the calendar.')
}

/** The event columns an input sets. */
export const calendarEventData = (input: CalendarEventInput) => ({
  title: input.title!.trim(), description: input.description?.trim() ? input.description.trim() : null, type: input.type!, audience: input.audience!,
  startDate: input.startDate!, endDate: input.endDate!, location: input.location?.trim() ? input.location.trim() : null,
  careerPathId: input.careerPathId, industryTaskId: input.industryTaskId, vacancyId: input.vacancyId,
})
