import { roundHalfEven, SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { compareText, sortByText } from '../../../shared/text.js'
import { currentStudent, fullName } from '../../common/currentProfile.js'
import { loadStudentEvidence } from '../../common/evidence.js'
import type { AppContext, Db } from '../../common/interfaces.js'
import type { AttemptReviewDto } from '../taskReviews/getAttemptsForReview.js'

export interface PortfolioTaskDto {
  taskId: number; title: string; companyName: string; attempts: number; bestPassedChecks: number; totalChecks: number
  knowledgeCheckDone: boolean; reviews: AttemptReviewDto[]
}
export interface LecturerNoteDto { lecturerName: string; text: string; createdAt: Date }
export interface PortfolioInterviewDto { softSkillsAnswered: number; technicalAnswered: number; averageCoveragePercent: number }
/** Task activity, practice evidence and feedback gathered in one place. Practice evidence shows growth; it is not a certified measure of ability. */
export interface PortfolioDto {
  fullName: string; studentNo: string; programme: string; careerPathName: string | null; headline: string | null
  roadmapCompleted: number; roadmapTotal: number; baselineScorePercent: number | null; practisedSkills: string[]; listedSkills: string[]
  tasks: PortfolioTaskDto[]; interview: PortfolioInterviewDto; sprintItemsDone: number; applicationsSent: number; lecturerNotes: LecturerNoteDto[]
}

const countOf = (list: string) => list.split(';').filter((x) => x.length > 0).length

export async function getMyPortfolio(ctx: AppContext): Promise<PortfolioDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const pathId = student.careerPathId
  const pathName = pathId === null ? null : (await db.careerPath.findUnique({ where: { id: pathId }, select: { name: true } }))?.name ?? null
  const headline = (await db.cvProfile.findFirst({ where: { studentId: student.id }, select: { headline: true } }))?.headline
  const roadmapTotal = pathId === null ? 0 : await db.roadmapStep.count({ where: { careerPathId: pathId } })
  const roadmapDone = pathId === null ? 0 : await db.roadmapStepCompletion.count({ where: { studentId: student.id, roadmapStep: { careerPathId: pathId } } })
  const baseline = pathId === null ? null : await db.baselineAttempt.findFirst({
    where: { studentId: student.id, careerPathId: pathId }, orderBy: { completedAt: 'desc' }, select: { correctCount: true, questionCount: true },
  })
  const evidence = await loadStudentEvidence(db, student.id)
  const skills = sortByText(await db.skill.findMany({ select: { id: true, name: true } }), (s) => s.name)
  const allAnswers = await db.interviewAnswer.findMany({
    where: { studentId: student.id }, select: { questionId: true, answeredAt: true, matchedKeywords: true, question: { select: { stage: true, keywords: true } } },
  })
  const latest = new Map<number, (typeof allAnswers)[number]>()
  for (const a of allAnswers) {
    const seen = latest.get(a.questionId)
    if (!seen || a.answeredAt > seen.answeredAt) latest.set(a.questionId, a)
  }
  const answers = [...latest.values()]
  const coverage = answers.length === 0 ? 0
    : roundHalfEven(answers.reduce((sum, a) => sum + SkillSignalRules.percent(countOf(a.matchedKeywords), countOf(a.question.keywords)), 0) / answers.length)
  const notes = await db.supportNote.findMany({ where: { studentId: student.id }, orderBy: { createdAt: 'desc' } })
  return {
    fullName: fullName(student), studentNo: student.studentNo, programme: student.programme, careerPathName: pathName,
    headline: headline?.trim() ? headline : null, roadmapCompleted: roadmapDone, roadmapTotal,
    baselineScorePercent: baseline ? SkillSignalRules.percent(baseline.correctCount, baseline.questionCount) : null,
    practisedSkills: skills.filter((s) => evidence.for(s.id) === 'PracticeSignal').map((s) => s.name),
    listedSkills: skills.filter((s) => evidence.for(s.id) === 'ListedOnly').map((s) => s.name),
    tasks: await loadTasks(db, student.id),
    interview: {
      softSkillsAnswered: answers.filter((a) => a.question.stage === 'SoftSkills').length,
      technicalAnswered: answers.filter((a) => a.question.stage === 'Technical').length,
      averageCoveragePercent: coverage,
    },
    sprintItemsDone: await db.sprintItemProgress.count({ where: { studentId: student.id, status: 'Done' } }),
    applicationsSent: await db.internshipApplication.count({ where: { studentId: student.id } }),
    lecturerNotes: notes.map((n) => ({ lecturerName: n.lecturerName, text: n.text, createdAt: n.createdAt })),
  }
}

async function loadTasks(db: Db, studentId: number): Promise<PortfolioTaskDto[]> {
  const attempts = await db.taskAttempt.findMany({
    where: { studentId },
    include: { task: { select: { title: true, company: { select: { name: true } } } }, reviews: true },
  })
  const explained = new Set((await db.knowledgeCheckSubmission.findMany({ where: { studentId }, select: { taskId: true } })).map((k) => k.taskId))
  const groups = new Map<string, PortfolioTaskDto>()
  for (const a of attempts) {
    const key = `${a.taskId}:${a.totalChecks}`
    const g = groups.get(key) ?? {
      taskId: a.taskId, title: a.task.title, companyName: a.task.company.name, attempts: 0, bestPassedChecks: 0, totalChecks: a.totalChecks,
      knowledgeCheckDone: explained.has(a.taskId), reviews: [],
    }
    g.attempts++
    g.bestPassedChecks = Math.max(g.bestPassedChecks, a.passedChecks)
    groups.set(key, g)
  }
  const reviewsByTask = new Map<number, AttemptReviewDto[]>()
  for (const a of attempts)
    for (const r of a.reviews)
      reviewsByTask.set(a.taskId, [...(reviewsByTask.get(a.taskId) ?? []), { reviewerName: r.reviewerName, comment: r.comment, improvements: r.improvements, reviewedAt: r.reviewedAt }])
  return [...groups.values()]
    .sort((a, b) => compareText(a.title, b.title))
    .map((g) => ({ ...g, reviews: (reviewsByTask.get(g.taskId) ?? []).sort((x, y) => x.reviewedAt.getTime() - y.reviewedAt.getTime()) }))
}
