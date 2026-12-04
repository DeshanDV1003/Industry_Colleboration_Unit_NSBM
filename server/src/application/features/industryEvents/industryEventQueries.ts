import type { EventFormat, ModerationStatus } from '../../../domain/enums.js'
import { formatDateOnly } from '../../../shared/dates.js'
import type { Db } from '../../common/interfaces.js'
import { NotFoundError } from '../../common/errors.js'
import type { IndustryEventListItemDto } from './industryEventDtos.js'

type EventWhere = NonNullable<Parameters<Db['industryEvent']['findMany']>[0]>['where']
type EventOrder = NonNullable<Parameters<Db['industryEvent']['findMany']>[0]>['orderBy']

export async function eventListItems(db: Db, where: EventWhere, orderBy: EventOrder): Promise<IndustryEventListItemDto[]> {
  const events = await db.industryEvent.findMany({
    where, orderBy, include: { company: { select: { name: true } }, _count: { select: { registrations: true } } },
  })
  return events.map((e) => ({
    id: e.id, title: e.title, companyName: e.company.name, format: e.format as EventFormat, startDate: formatDateOnly(e.startDate),
    endDate: formatDateOnly(e.endDate), capacity: e.capacity, registeredCount: e._count.registrations, isTeamEvent: e.maxTeamSize !== null,
    status: e.status as ModerationStatus, createdAt: e.createdAt, reviewedAt: e.reviewedAt, reviewNote: e.reviewNote, canBeEdited: e.status !== 'Approved',
  }))
}

/** The event with its registrations and teams, ready for the aggregate rules. */
export async function loadEventAggregate(db: Db, id: number) {
  const event = await db.industryEvent.findUnique({ where: { id }, include: { registrations: true, teams: true } })
  if (!event) throw NotFoundError.for('Event', id)
  return event
}
