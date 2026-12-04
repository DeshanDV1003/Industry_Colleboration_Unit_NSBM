import type { Db } from '../../application/common/interfaces.js'
import { SkillBadgeRules } from '../../domain/entities/skillBadge.js'
import { ShareCodeRules } from '../../domain/rules/shareCodeRules.js'
import { addDays } from '../../shared/dates.js'

const BaselineEvidence = 'Correct baseline answer'

/** A sample approved badge with a shared profile card, and a badge waiting for a lecturer. */
export async function seedAchievements(db: Db): Promise<void> {
  if (await db.skillBadge.count() > 0) return
  const now = new Date()
  const students = new Map((await db.student.findMany()).map((s) => [s.studentNo, s]))
  const lecturer = await db.lecturer.findFirst({ orderBy: { id: 'asc' }, select: { firstName: true, lastName: true } })
  const reviewer = lecturer ? `${lecturer.firstName} ${lecturer.lastName}` : 'Faculty of Computing'

  const kavindi = students.get('DEMO-002')
  const sql = kavindi ? await addBaselineEvidence(db, kavindi, 'SQL', addDays(now, -8)) : null
  if (kavindi && sql !== null) {
    const requested = SkillBadgeRules.request(BaselineEvidence, 'I also used joins and GROUP BY in my second-year database project.', addDays(now, -6))
    await db.skillBadge.create({
      data: {
        studentId: kavindi.id, skillId: sql, ...requested,
        ...SkillBadgeRules.approve(requested.status, reviewer, ShareCodeRules.newBadgeCode(), 'The baseline answer and your project note support it.', addDays(now, -5)),
      },
    })
    await db.student.update({ where: { id: kavindi.id }, data: { shareProfileCard: true, profileCardSlug: kavindi.profileCardSlug ?? ShareCodeRules.newProfileSlug() } })
  }
  const amaya = students.get('DEMO-004')
  const networking = amaya ? await addBaselineEvidence(db, amaya, 'Networking basics', addDays(now, -2)) : null
  if (amaya && networking !== null) {
    await db.skillBadge.create({
      data: { studentId: amaya.id, skillId: networking, ...SkillBadgeRules.request(BaselineEvidence, 'I configured VLANs and subnets in the networking lab.', addDays(now, -1)) },
    })
  }
}

/**
 * Records a baseline attempt on the student's path: the given skill's questions answered correctly, the rest
 * alternating. Returns the skill id, or null when the path has no question for that skill.
 */
async function addBaselineEvidence(db: Db, student: { id: number; careerPathId: number | null }, skillName: string, at: Date): Promise<number | null> {
  if (student.careerPathId === null) return null
  const questions = await db.baselineQuestion.findMany({
    where: { careerPathId: student.careerPathId }, orderBy: { sortOrder: 'asc' },
    include: { skill: { select: { name: true } }, options: { orderBy: { sortOrder: 'asc' } } },
  })
  const skillId = questions.find((q) => q.skill.name === skillName)?.skillId
  if (skillId === undefined) return null
  const answers = questions.map((q, i) => {
    const answerCorrectly = q.skillId === skillId || i % 2 === 0
    const option = q.options.find((o) => o.isCorrect === answerCorrectly)!
    return { questionId: q.id, selectedOptionId: option.id, isCorrect: option.isCorrect }
  })
  await db.baselineAttempt.create({
    data: {
      studentId: student.id, careerPathId: student.careerPathId, completedAt: at, questionCount: questions.length,
      correctCount: answers.filter((a) => a.isCorrect).length, answers: { create: answers },
    },
  })
  return skillId
}
