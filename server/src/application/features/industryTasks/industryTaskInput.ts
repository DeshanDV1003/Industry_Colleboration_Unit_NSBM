import { LearningStage, WorkSituation } from '../../../domain/enums.js'
import { PatternCheckRules } from '../../../domain/rules/patternCheckRules.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { Db } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { IndustryTaskInput } from './industryTaskDtos.js'

export const validateIndustryTask = validator<{ id?: number; task: IndustryTaskInput | null }>((r) => {
  r.rule('Id', (x) => x.id).greaterThan(0).when((x) => x.id !== undefined)
  r.rule('Task', (x) => x.task).notNull()
  r.child('Task', (x) => x.task, (c) => {
    c.rule('Title', (x) => x.title).notEmpty().maximumLength(150)
    c.rule('Summary', (x) => x.summary).notEmpty().maximumLength(500)
    c.rule('Instructions', (x) => x.instructions).notEmpty().maximumLength(8000)
    c.rule('CareerPathId', (x) => x.careerPathId).greaterThan(0).withMessage('Choose the job role this task belongs to.')
    c.rule('Level', (x) => x.level).isInEnum(LearningStage)
    c.rule('Situation', (x) => x.situation).isInEnum(WorkSituation)
    c.rule('EstimatedMinutes', (x) => x.estimatedMinutes).inclusiveBetween(5, 480)
    c.rule('StarterLanguage', (x) => x.starterLanguage).maximumLength(30)
    c.rule('StarterCode', (x) => x.starterCode).maximumLength(20000)
    c.rule('SkillIds', (x) => x.skillIds).notEmpty().withMessage('List at least one skill or tool the task needs.')
    c.rule('SkillIds', (x) => x.skillIds).must((ids) => new Set(ids).size === ids.length).withMessage('Each skill can be listed once.')
    c.rule('Checks', (x) => x.checks).notEmpty().withMessage('Add at least one pattern check so students get feedback.')
    c.forEach('Checks', (x) => x.checks, (k) => {
      k.rule('Description', (x) => x.description).notEmpty().maximumLength(300)
      k.rule('Pattern', (x) => x.pattern).notEmpty().maximumLength(500)
        .must((p) => PatternCheckRules.isValidPattern(p)).withMessage((p) => `'${p ?? ''}' is not a valid regular expression.`)
      k.rule('Hint', (x) => x.hint).maximumLength(500)
    })
    c.rule('KnowledgeQuestions', (x) => x.knowledgeQuestions).notEmpty().withMessage('Add at least one follow-up question.')
    c.ruleForEach('KnowledgeQuestions', (x) => x.knowledgeQuestions, (q) => q.notEmpty().maximumLength(500))
  })
})

export async function ensureTaskReferences(db: Db, input: IndustryTaskInput): Promise<void> {
  if (!await db.careerPath.findUnique({ where: { id: input.careerPathId } })) throw new BusinessRuleError('The selected job role does not exist.')
  if (await db.skill.count({ where: { id: { in: input.skillIds } } }) !== input.skillIds.length) throw new BusinessRuleError('One or more selected skills do not exist.')
}

/** The task columns and child rows an input sets. */
export const industryTaskData = (input: IndustryTaskInput) => ({
  title: input.title!.trim(), summary: input.summary!.trim(), instructions: input.instructions!.trim(), careerPathId: input.careerPathId,
  level: input.level!, situation: input.situation!, estimatedMinutes: input.estimatedMinutes,
  starterLanguage: input.starterLanguage?.trim() ? input.starterLanguage.trim() : null,
  starterCode: input.starterCode?.trim() ? input.starterCode : null,
  skills: { create: input.skillIds.map((skillId) => ({ skillId })) },
  checks: {
    create: input.checks.map((c, i) => ({
      sortOrder: i + 1, description: c.description!.trim(), pattern: c.pattern!, shouldMatch: c.shouldMatch, hint: c.hint?.trim() ? c.hint.trim() : null,
    })),
  },
  knowledgeQuestions: { create: input.knowledgeQuestions.map((prompt, i) => ({ sortOrder: i + 1, prompt: prompt.trim() })) },
})
