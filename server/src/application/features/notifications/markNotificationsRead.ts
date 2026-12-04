import type { AppContext } from '../../common/interfaces.js'

/** Marks one notification (by id) or, when no id is given, all of the user's notifications as read. */
export async function markNotificationsRead(ctx: AppContext, id: number | null): Promise<void> {
  // Scoping to the recipient means another user's id simply matches nothing.
  await ctx.db.notification.updateMany({
    where: { recipientUserId: ctx.user.userId ?? '', readAt: null, ...(id !== null ? { id } : {}) },
    data: { readAt: ctx.clock.utcNow() },
  })
}
