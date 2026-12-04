import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { BaselineDto } from './baselineDtos.js'
import { buildBaselineResult, loadLatestAttempt, loadQuestions } from './baselineResults.js'

/** Returns the baseline questions for the student's chosen path and their latest result, if any. */
export async function getBaseline(ctx: AppContext): Promise<BaselineDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = student.careerPathId
  if (pathId === null) return { careerPathId: null, careerPathName: null, questions: [], latestResult: null }
  const path = await db.careerPath.findUniqueOrThrow({ where: { id: pathId }, select: { name: true } })
  const questions = await loadQuestions(db, pathId)
  const latest = await loadLatestAttempt(db, student.id, pathId)
  return {
    careerPathId: pathId, careerPathName: path.name,
    questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, skillName: q.skill.name, options: q.options.map((o) => ({ id: o.id, text: o.text })) })),
    latestResult: latest ? buildBaselineResult(latest, questions) : null,
  }
}
