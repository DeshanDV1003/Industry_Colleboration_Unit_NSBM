import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { notificationOrder, toNotificationDto, type NotificationListDto } from './notificationDtos.js'

export interface GetMyNotificationsQuery { take: number; unreadOnly: boolean }

const validate = validator<GetMyNotificationsQuery>((r) => r.rule('Take', (x) => x.take).inclusiveBetween(1, 200))

/** The newest notifications for the signed-in user, plus how many are unread. */
export async function getMyNotifications(ctx: AppContext, query: GetMyNotificationsQuery): Promise<NotificationListDto> {
  await validate(query)
  const recipientUserId = ctx.user.userId ?? ''
  const unreadCount = await ctx.db.notification.count({ where: { recipientUserId, readAt: null } })
  const items = await ctx.db.notification.findMany({
    where: { recipientUserId, ...(query.unreadOnly ? { readAt: null } : {}) }, orderBy: notificationOrder, take: query.take,
  })
  return { unreadCount, items: items.map(toNotificationDto) }
}
