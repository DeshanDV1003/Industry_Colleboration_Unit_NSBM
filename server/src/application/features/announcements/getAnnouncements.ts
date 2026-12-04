import type { AppContext } from '../../common/interfaces.js'

export interface AnnouncementDto {
  id: number; audience: string; title: string; message: string; sentByName: string; sentAt: Date; recipientCount: number
}

/** Announcements already sent, newest first. */
export async function getAnnouncements(ctx: AppContext): Promise<AnnouncementDto[]> {
  const rows = await ctx.db.announcement.findMany({ orderBy: { sentAt: 'desc' } })
  return rows.map((a) => ({ id: a.id, audience: a.audience, title: a.title, message: a.message, sentByName: a.sentByName, sentAt: a.sentAt, recipientCount: a.recipientCount }))
}
