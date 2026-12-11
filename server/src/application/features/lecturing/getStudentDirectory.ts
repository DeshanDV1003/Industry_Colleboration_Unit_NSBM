import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import type { AppContext } from '../../common/interfaces.js'
import { compareText } from '../../../shared/text.js'
import type { StudentDirectoryItemDto } from './lecturingDtos.js'
import { loadProgressSummaries } from './studentProgress.js'

export interface StudentDirectoryQuery { search: string | null; needsFollowUpOnly: boolean }

/** Students with role, task and progress facts. Sorted by name — the directory never ranks students. */
export async function getStudentDirectory(ctx: AppContext, query: StudentDirectoryQuery): Promise<StudentDirectoryItemDto[]> {
  let rows = (await ctx.db.student.findMany({
    select: { id: true, firstName: true, lastName: true, studentNo: true, programme: true, careerPath: { select: { name: true } } },
  })).map((s) => ({ id: s.id, firstName: s.firstName, lastName: s.lastName, name: `${s.firstName} ${s.lastName}`, studentNo: s.studentNo, programme: s.programme, path: s.careerPath?.name ?? null }))
  const term = query.search?.trim().toLowerCase()
  if (term) rows = rows.filter((r) => r.name.toLowerCase().includes(term) || r.studentNo.toLowerCase().includes(term) || (r.path?.toLowerCase().includes(term) ?? false))
  rows.sort((a, b) => compareText(a.firstName, b.firstName) || compareText(a.lastName, b.lastName))
  const progress = await loadProgressSummaries(ctx.db, rows.map((r) => r.id), ctx.clock.utcNow())
  return rows
    .map((r) => {
      const p = progress.get(r.id)!
      return {
        id: r.id, name: r.name, studentNo: r.studentNo, programme: r.programme, careerPathName: r.path, tasksAttempted: p.tasksAttempted,
        roadmapPercent: SkillSignalRules.percent(p.roadmapCompleted, p.roadmapTotal), lastActivityAt: p.lastActivityAt, signals: p.signals,
      }
    })
    .filter((r) => !query.needsFollowUpOnly || r.signals.length > 0)
}
