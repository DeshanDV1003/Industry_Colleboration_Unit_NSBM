import { NotFoundError } from '../../common/errors.js'
import { loadStudentEvidence } from '../../common/evidence.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import { sortByText } from '../../../shared/text.js'
import type { ActivityItemDto, InsightAttemptDto, StudentInsightsDto } from './lecturingDtos.js'
import { loadProgressSummaries } from './studentProgress.js'

const RecentActivityCount = 10

export async function getStudentInsights(ctx: AppContext, id: number): Promise<StudentInsightsDto> {
  const db = ctx.db
  const student = await db.student.findUnique({ where: { id }, include: { careerPath: { select: { name: true } } } })
  if (!student) throw NotFoundError.for('Student', id)
  const progress = (await loadProgressSummaries(db, [id], ctx.clock.utcNow())).get(id)!
  const evidence = await loadStudentEvidence(db, id)
  const skills = sortByText(await db.skill.findMany({ select: { id: true, name: true } }), (s) => s.name)

  const attemptRows = await db.taskAttempt.findMany({
    where: { studentId: id }, select: { taskId: true, passedChecks: true, totalChecks: true, submittedAt: true, task: { select: { title: true } } },
  })
  const knowledgeTaskIds = new Set((await db.knowledgeCheckSubmission.findMany({ where: { studentId: id }, select: { taskId: true } })).map((k) => k.taskId))
  const byTask = new Map<number, InsightAttemptDto>()
  for (const a of attemptRows) {
    const g = byTask.get(a.taskId)
    if (!g) {
      byTask.set(a.taskId, { taskId: a.taskId, taskTitle: a.task.title, attempts: 1, bestPassedChecks: a.passedChecks, totalChecks: a.totalChecks,
        lastSubmittedAt: a.submittedAt, knowledgeCheckDone: knowledgeTaskIds.has(a.taskId) })
      continue
    }
    g.attempts++
    g.bestPassedChecks = Math.max(g.bestPassedChecks, a.passedChecks)
    g.totalChecks = Math.max(g.totalChecks, a.totalChecks)
    if (a.submittedAt > g.lastSubmittedAt) g.lastSubmittedAt = a.submittedAt
  }

  const knowledgeChecks = (await db.knowledgeCheckSubmission.findMany({
    where: { studentId: id }, orderBy: { submittedAt: 'desc' },
    select: { submittedAt: true, task: { select: { title: true } }, answers: { select: { text: true, question: { select: { prompt: true, sortOrder: true } } } } },
  })).map((k) => ({
    taskTitle: k.task.title, submittedAt: k.submittedAt,
    answers: [...k.answers].sort((a, b) => a.question.sortOrder - b.question.sortOrder).map((a) => ({ prompt: a.question.prompt, answer: a.text })),
  }))
  const assignments = (await db.taskAssignment.findMany({
    where: { studentId: id }, orderBy: { assignedAt: 'desc' }, include: { task: { select: { title: true } } },
  })).map((a) => ({ id: a.id, taskId: a.taskId, taskTitle: a.task.title, lecturerName: a.lecturerName, note: a.note, assignedAt: a.assignedAt }))
  const notes = (await db.supportNote.findMany({ where: { studentId: id }, orderBy: { createdAt: 'desc' } }))
    .map((n) => ({ id: n.id, lecturerName: n.lecturerName, text: n.text, createdAt: n.createdAt }))

  return {
    id: student.id, name: `${student.firstName} ${student.lastName}`, studentNo: student.studentNo, programme: student.programme, batch: student.batch,
    careerPathName: student.careerPath?.name ?? null,
    baselinePercent: progress.baselinePercent, roadmapCompleted: progress.roadmapCompleted, roadmapTotal: progress.roadmapTotal, signals: progress.signals,
    practisedSkills: skills.filter((s) => evidence.for(s.id) === 'PracticeSignal').map((s) => s.name),
    listedOnlySkills: skills.filter((s) => evidence.for(s.id) === 'ListedOnly').map((s) => s.name),
    attempts: [...byTask.values()].sort((a, b) => b.lastSubmittedAt.getTime() - a.lastSubmittedAt.getTime()),
    knowledgeChecks, assignments, notes,
    recentActivity: await loadRecentActivity(db, id),
  }
}

async function loadRecentActivity(db: Db, id: number): Promise<ActivityItemDto[]> {
  const take = RecentActivityCount
  const items: ActivityItemDto[] = []
  items.push(...(await db.taskAttempt.findMany({ where: { studentId: id }, orderBy: { submittedAt: 'desc' }, take, include: { task: { select: { title: true } } } }))
    .map((a) => ({ at: a.submittedAt, description: `Submitted attempt ${a.attemptNumber} on ${a.task.title} (${a.passedChecks}/${a.totalChecks} checks)` })))
  items.push(...(await db.baselineAttempt.findMany({ where: { studentId: id }, orderBy: { completedAt: 'desc' }, take, include: { careerPath: { select: { name: true } } } }))
    .map((a) => ({ at: a.completedAt, description: `Completed the ${a.careerPath.name} skills baseline` })))
  items.push(...(await db.interviewAnswer.findMany({ where: { studentId: id }, orderBy: { answeredAt: 'desc' }, take, include: { question: { select: { topic: true } } } }))
    .map((a) => ({ at: a.answeredAt, description: `Practised an interview question: ${a.question.topic}` })))
  items.push(...(await db.internshipApplication.findMany({ where: { studentId: id }, orderBy: { submittedAt: 'desc' }, take, include: { vacancy: { select: { title: true } } } }))
    .map((a) => ({ at: a.submittedAt, description: `Applied to ${a.vacancy.title}` })))
  items.push(...(await db.roadmapStepCompletion.findMany({ where: { studentId: id }, orderBy: { completedAt: 'desc' }, take, include: { roadmapStep: { select: { title: true } } } }))
    .map((c) => ({ at: c.completedAt, description: `Completed roadmap step: ${c.roadmapStep.title}` })))
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, take)
}
