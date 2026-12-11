import type { SupportSignal } from '../../../domain/enums.js'
import { SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { SupportSignalRules } from '../../../domain/rules/supportSignalRules.js'
import type { Db } from '../../common/interfaces.js'

/** Headline progress facts for one student, used by the directory and the insights page. */
export interface StudentProgressSummary {
  lastActivityAt: Date | null
  tasksAttempted: number
  roadmapCompleted: number
  roadmapTotal: number
  baselinePercent: number | null
  tasksStruggling: number
  signals: SupportSignal[]
}

const latest = (dates: readonly Date[]): Date | null =>
  dates.length === 0 ? null : dates.reduce((a, b) => (b.getTime() > a.getTime() ? b : a))

export async function loadProgressSummaries(db: Db, studentIds: readonly number[], now: Date): Promise<Map<number, StudentProgressSummary>> {
  const ids = [...studentIds]
  const students = await db.student.findMany({ where: { id: { in: ids } }, select: { id: true, careerPathId: true } })
  const attemptRows = await db.taskAttempt.groupBy({
    by: ['studentId', 'taskId'], where: { studentId: { in: ids } },
    _count: { _all: true }, _max: { passedChecks: true, totalChecks: true, submittedAt: true },
  })
  const baselines = await db.baselineAttempt.findMany({
    where: { studentId: { in: ids } }, select: { studentId: true, careerPathId: true, completedAt: true, correctCount: true, questionCount: true },
  })
  const roadmapTotals = new Map((await db.roadmapStep.groupBy({ by: ['careerPathId'], _count: { _all: true } }))
    .map((g) => [g.careerPathId, g._count._all]))
  const roadmapDone = await db.roadmapStepCompletion.findMany({
    where: { studentId: { in: ids } }, select: { studentId: true, completedAt: true, roadmapStep: { select: { careerPathId: true } } },
  })
  const interview = await db.interviewAnswer.groupBy({ by: ['studentId'], where: { studentId: { in: ids } }, _max: { answeredAt: true } })
  const knowledge = await db.knowledgeCheckSubmission.groupBy({ by: ['studentId'], where: { studentId: { in: ids } }, _max: { submittedAt: true } })
  const applications = await db.internshipApplication.groupBy({ by: ['studentId'], where: { studentId: { in: ids } }, _max: { submittedAt: true } })

  // Latest interview answer, knowledge check or application per student.
  const other = new Map<number, Date[]>()
  const addOther = (id: number, at: Date | null) => { if (at) other.set(id, [...(other.get(id) ?? []), at]) }
  interview.forEach((g) => addOther(g.studentId, g._max.answeredAt))
  knowledge.forEach((g) => addOther(g.studentId, g._max.submittedAt))
  applications.forEach((g) => addOther(g.studentId, g._max.submittedAt))
  // Students with a baseline, knowledge check or interview answer (task attempts are counted separately).
  const practisedOutsideTasks = new Set([...baselines.map((b) => b.studentId), ...knowledge.map((k) => k.studentId), ...interview.map((i) => i.studentId)])

  const result = new Map<number, StudentProgressSummary>()
  for (const s of students) {
    const mine = attemptRows.filter((a) => a.studentId === s.id)
    const studentBaselines = baselines.filter((b) => b.studentId === s.id)
    const latestBaseline = studentBaselines.filter((b) => b.careerPathId === s.careerPathId)
      .reduce<(typeof studentBaselines)[number] | null>((a, b) => (a === null || b.completedAt.getTime() > a.completedAt.getTime() ? b : a), null)
    const done = roadmapDone.filter((r) => r.studentId === s.id)
    const last = latest([
      ...mine.map((a) => a._max.submittedAt!).filter(Boolean),
      ...studentBaselines.map((b) => b.completedAt),
      ...done.map((r) => r.completedAt),
      ...(other.get(s.id) ?? []),
    ])
    const baselinePercent = latestBaseline ? SkillSignalRules.percent(latestBaseline.correctCount, latestBaseline.questionCount) : null
    const struggling = mine.filter((a) => SupportSignalRules.isStruggling(a._count._all, a._max.passedChecks ?? 0, a._max.totalChecks ?? 0)).length
    result.set(s.id, {
      lastActivityAt: last,
      tasksAttempted: mine.length,
      roadmapCompleted: s.careerPathId === null ? 0 : done.filter((r) => r.roadmapStep.careerPathId === s.careerPathId).length,
      roadmapTotal: s.careerPathId === null ? 0 : roadmapTotals.get(s.careerPathId) ?? 0,
      baselinePercent,
      tasksStruggling: struggling,
      signals: SupportSignalRules.evaluate(s.careerPathId !== null, mine.length > 0 || practisedOutsideTasks.has(s.id), last, now, baselinePercent, struggling),
    })
  }
  return result
}
