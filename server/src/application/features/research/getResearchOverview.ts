import { ApplicationStatus } from '../../../domain/enums.js'
import { roundHalfEven, SkillSignalRules } from '../../../domain/rules/skillSignalRules.js'
import { loadStudentEvidence, type StudentEvidence } from '../../common/evidence.js'
import type { AppContext, Db } from '../../common/interfaces.js'

export interface CountByLabelDto { label: string; count: number }
/** A core skill and how many students preparing for that path have neither listed nor practised it (RQ1). */
export interface SkillGapDto { skillName: string; careerPathName: string; studentsMissing: number; studentsOnPath: number }
export interface ApplicationStatusCountDto { status: string; count: number }
/** Sample counters for research planning. Demo data — these are not research findings. */
export interface ResearchOverviewDto {
  students: number; studentsWithCareerPath: number; studentsByCareerPath: CountByLabelDto[]; baselineAttempts: number
  averageBaselinePercent: number; approvedTasks: number; taskAttempts: number; taskAttemptsAllChecksPassed: number
  knowledgeChecks: number; interviewAnswers: number; approvedVacancies: number; applicationsByStatus: ApplicationStatusCountDto[]
  mentorQuestions: number; mentorQuestionsAnswered: number; sprintItemsDone: number; topSkillGaps: SkillGapDto[]
}

const TopGapCount = 6

export async function getResearchOverview(ctx: AppContext): Promise<ResearchOverviewDto> {
  const db = ctx.db
  const students = await db.student.findMany({ orderBy: { id: 'asc' }, select: { id: true, careerPathId: true, careerPath: { select: { name: true } } } })
  const baselines = await db.baselineAttempt.findMany({ select: { correctCount: true, questionCount: true } })
  const attempts = await db.taskAttempt.findMany({ select: { passedChecks: true, totalChecks: true } })
  const applications = await db.internshipApplication.groupBy({ by: ['status'], _count: { _all: true } })
  const byPath = new Map<string, number>()
  for (const s of students) if (s.careerPath) byPath.set(s.careerPath.name, (byPath.get(s.careerPath.name) ?? 0) + 1)
  const withPath = students.filter((s) => s.careerPathId !== null).map((s) => ({ studentId: s.id, pathId: s.careerPathId! }))
  return {
    students: students.length,
    studentsWithCareerPath: withPath.length,
    studentsByCareerPath: [...byPath].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    baselineAttempts: baselines.length,
    averageBaselinePercent: baselines.length === 0 ? 0
      : roundHalfEven(baselines.reduce((sum, b) => sum + SkillSignalRules.percent(b.correctCount, b.questionCount), 0) / baselines.length),
    approvedTasks: await db.industryTask.count({ where: { status: 'Approved' } }),
    taskAttempts: attempts.length,
    taskAttemptsAllChecksPassed: attempts.filter((a) => a.totalChecks > 0 && a.passedChecks === a.totalChecks).length,
    knowledgeChecks: await db.knowledgeCheckSubmission.count(),
    interviewAnswers: await db.interviewAnswer.count(),
    approvedVacancies: await db.vacancy.count({ where: { status: 'Approved' } }),
    applicationsByStatus: applications
      .map((a) => ({ status: a.status, count: a._count._all }))
      .sort((a, b) => ApplicationStatus.numberOf(a.status as ApplicationStatus) - ApplicationStatus.numberOf(b.status as ApplicationStatus)),
    mentorQuestions: await db.mentorQuestion.count(),
    mentorQuestionsAnswered: await db.mentorQuestion.count({ where: { reply: { not: null } } }),
    sprintItemsDone: await db.sprintItemProgress.count({ where: { status: 'Done' } }),
    topSkillGaps: await loadSkillGaps(db, withPath),
  }
}

/** Core skills most often missing (not listed and no practice signal) among students on that path. */
async function loadSkillGaps(db: Db, students: { studentId: number; pathId: number }[]): Promise<SkillGapDto[]> {
  const coreSkills = await db.careerPathSkill.findMany({
    where: { importance: 'Core' }, orderBy: [{ careerPathId: 'asc' }],
    select: { careerPathId: true, skillId: true, skill: { select: { name: true } }, careerPath: { select: { name: true } } },
  })
  const evidence = new Map<number, StudentEvidence>()
  for (const s of students) evidence.set(s.studentId, await loadStudentEvidence(db, s.studentId))
  return coreSkills
    .map((cs) => {
      const onPath = students.filter((s) => s.pathId === cs.careerPathId)
      const missing = onPath.filter((s) => evidence.get(s.studentId)!.for(cs.skillId) === 'Missing').length
      return { skillName: cs.skill.name, careerPathName: cs.careerPath.name, studentsMissing: missing, studentsOnPath: onPath.length }
    })
    .filter((g) => g.studentsMissing > 0)
    .sort((a, b) => b.studentsMissing / b.studentsOnPath - a.studentsMissing / a.studentsOnPath || b.studentsMissing - a.studentsMissing)
    .slice(0, TopGapCount)
}
