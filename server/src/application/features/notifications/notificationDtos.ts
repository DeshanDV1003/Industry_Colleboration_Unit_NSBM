import { defineEnum } from '../../../domain/enums.js'
import type { CalendarEntryDto } from '../calendar/calendarDtos.js'

export interface NotificationDto { id: number; kind: string; title: string; body: string; link: string | null; createdAt: Date; isRead: boolean }
export interface NotificationListDto { unreadCount: number; items: NotificationDto[] }

/** A suggested next action. The web app turns the kind into wording and a link. */
export const NextStepKind = defineEnum('NextStepKind', [
  'ChooseCareerPath', 'TakeBaseline', 'ContinueRoadmap', 'OverduePlannerItems', 'TryAssignedTask', 'ReviewPendingContent', 'AllocateEventHalls',
])
export type NextStepKind = (typeof NextStepKind.values)[number]

export interface NextStepDto { kind: NextStepKind; subject: string | null; count: number | null; targetId: number | null }
export const nextStep = (kind: NextStepKind, extra: Partial<Omit<NextStepDto, 'kind'>> = {}): NextStepDto =>
  ({ kind, subject: null, count: null, targetId: null, ...extra })

/** "Your week": what is coming up in the next seven days, unread messages and suggested next steps. */
export interface WeeklyDigestDto {
  from: string; to: string; upcoming: CalendarEntryDto[]; unreadCount: number; recentUnread: NotificationDto[]; nextSteps: NextStepDto[]
}

export const notificationOrder = [{ createdAt: 'desc' as const }, { id: 'desc' as const }]

export const toNotificationDto = (n: { id: number; kind: string; title: string; body: string; link: string | null; createdAt: Date; readAt: Date | null }): NotificationDto =>
  ({ id: n.id, kind: n.kind, title: n.title, body: n.body, link: n.link, createdAt: n.createdAt, isRead: n.readAt !== null })
