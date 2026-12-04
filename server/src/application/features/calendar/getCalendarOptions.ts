import { sortByText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CalendarOptionsDto } from './calendarDtos.js'

/** Career paths, approved tasks and approved vacancies the admin can attach to an event. */
export async function getCalendarOptions(ctx: AppContext): Promise<CalendarOptionsDto> {
  const db = ctx.db
  const paths = sortByText(await db.careerPath.findMany(), (p) => p.name)
  const tasks = sortByText(await db.industryTask.findMany({ where: { status: 'Approved' }, include: { company: { select: { name: true } } } }), (t) => t.title)
  const vacancies = sortByText(await db.vacancy.findMany({ where: { status: 'Approved' }, include: { company: { select: { name: true } } } }), (v) => v.title)
  return {
    careerPaths: paths.map((p) => ({ id: p.id, name: p.name })),
    tasks: tasks.map((t) => ({ id: t.id, name: `${t.title} (${t.company.name})` })),
    vacancies: vacancies.map((v) => ({ id: v.id, name: `${v.title} (${v.company.name})` })),
  }
}
