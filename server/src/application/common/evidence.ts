import type { SkillEvidence } from '../../domain/enums.js'
import { SkillMatchRules } from '../../domain/rules/skillMatchRules.js'
import type { Db } from './interfaces.js'

/** One required or preferred skill compared with a student's profile. */
export interface SkillEvidenceDto {
  skillId: number
  skillName: string
  evidence: SkillEvidence
  practiceSources: string[]
}

const BaselineSource = 'Correct baseline answer'

/**
 * What the platform knows about one student's skills: the skills they list, and practice signals (with their
 * sources) from baseline answers and industry tasks. Signals are indications, not proof.
 */
export class StudentEvidence {
  constructor(private readonly listedSkillIds: ReadonlySet<number>, private readonly practiceSources: ReadonlyMap<number, string[]>) {}

  for(skillId: number): SkillEvidence {
    return SkillMatchRules.classify(this.listedSkillIds.has(skillId), this.practiceSources.has(skillId))
  }

  sourcesFor(skillId: number): string[] {
    return this.practiceSources.get(skillId) ?? []
  }

  /** Describes each skill (in the given order) with its evidence and practice sources. */
  describe(skills: readonly { id: number; name: string }[]): SkillEvidenceDto[] {
    return skills.map((s) => ({ skillId: s.id, skillName: s.name, evidence: this.for(s.id), practiceSources: this.sourcesFor(s.id) }))
  }

  static matchPercent(required: readonly SkillEvidenceDto[]): number {
    return SkillMatchRules.matchPercent(required.map((r) => r.evidence))
  }
}

/**
 * Builds a student's evidence. A practice signal comes from a correct baseline answer, an industry task attempt
 * that passed every check, or a submitted knowledge check on a task that uses the skill.
 */
export async function loadStudentEvidence(db: Db, studentId: number): Promise<StudentEvidence> {
  const listed = await db.studentSkill.findMany({ where: { studentId }, select: { skillId: true } })
  const baselineAnswers = await db.baselineAnswer.findMany({
    where: { isCorrect: true, attempt: { studentId } },
    select: { question: { select: { skillId: true } } },
  })
  const attempts = await db.taskAttempt.findMany({
    where: { studentId, totalChecks: { gt: 0 } },
    select: { taskId: true, passedChecks: true, totalChecks: true },
  })
  const passedTaskIds = attempts.filter((a) => a.passedChecks === a.totalChecks).map((a) => a.taskId)
  const explainedTaskIds = (await db.knowledgeCheckSubmission.findMany({ where: { studentId }, select: { taskId: true } })).map((k) => k.taskId)
  const taskIds = [...new Set([...passedTaskIds, ...explainedTaskIds])]
  const taskSkills = taskIds.length === 0 ? [] : await db.taskSkill.findMany({
    where: { taskId: { in: taskIds } },
    select: { skillId: true, task: { select: { title: true } } },
    orderBy: [{ taskId: 'asc' }, { id: 'asc' }],
  })

  const sources = new Map<number, string[]>()
  const add = (skillId: number, source: string) => {
    const list = sources.get(skillId) ?? []
    if (!sources.has(skillId)) sources.set(skillId, list)
    if (!list.includes(source)) list.push(source)
  }
  for (const skillId of new Set(baselineAnswers.map((a) => a.question.skillId))) add(skillId, BaselineSource)
  for (const item of taskSkills) add(item.skillId, `Industry task: ${item.task.title}`)
  return new StudentEvidence(new Set(listed.map((s) => s.skillId)), sources)
}
