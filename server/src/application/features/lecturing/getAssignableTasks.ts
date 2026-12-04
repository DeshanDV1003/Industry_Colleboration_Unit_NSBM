import { LearningStage } from '../../../domain/enums.js'
import type { AppContext } from '../../common/interfaces.js'
import { compareText } from '../../../shared/text.js'
import type { AssignableTaskDto } from './lecturingDtos.js'

/** Approved industry tasks a lecturer can assign, grouped by role. */
export async function getAssignableTasks(ctx: AppContext): Promise<AssignableTaskDto[]> {
  const tasks = await ctx.db.industryTask.findMany({
    where: { status: 'Approved' },
    select: { id: true, title: true, level: true, careerPath: { select: { name: true, sortOrder: true } }, company: { select: { name: true } } },
  })
  return tasks
    .sort((a, b) => a.careerPath.sortOrder - b.careerPath.sortOrder
      || LearningStage.numberOf(a.level as LearningStage) - LearningStage.numberOf(b.level as LearningStage) || compareText(a.title, b.title))
    .map((t) => ({ id: t.id, title: t.title, careerPathName: t.careerPath.name, level: t.level as LearningStage, companyName: t.company.name }))
}
