import type { Db } from '../../application/common/interfaces.js'
import { addDays, addMonths, dateOnly } from '../../shared/dates.js'
import data from './data/calendarData.json' with { type: 'json' }
import { must } from './seedContext.js'

/** The Unit's year calendar for the current year, with task releases linked to approved tasks. */
export async function seedCalendar(db: Db): Promise<void> {
  if (await db.calendarEvent.count() > 0) return
  const year = new Date().getUTCFullYear()
  const paths = new Map((await db.careerPath.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]))
  const approvedTasks = await db.industryTask.findMany({ where: { status: 'Approved' }, select: { id: true, careerPathId: true }, orderBy: { id: 'asc' } })
  for (const seed of data.events) {
    const start = addDays(addMonths(dateOnly(year, 1, 1), seed.month - 1), seed.day - 1)
    const pathId = seed.careerPathSlug === null ? null : must(paths, seed.careerPathSlug)
    const taskId = seed.releasesTask ? approvedTasks.find((t) => pathId === null || t.careerPathId === pathId)?.id ?? null : null
    // A task release without an approved task to point at is skipped rather than seeded half-linked.
    if (seed.type === 'TaskRelease' && taskId === null) continue
    await db.calendarEvent.create({
      data: {
        title: seed.title, description: seed.description, type: seed.type, audience: seed.audience, startDate: start,
        endDate: addDays(start, seed.days - 1), location: seed.location, careerPathId: pathId, industryTaskId: taskId,
      },
    })
  }
}
