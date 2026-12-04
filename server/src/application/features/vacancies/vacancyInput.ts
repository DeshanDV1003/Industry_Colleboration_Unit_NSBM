import { WorkMode } from '../../../domain/enums.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { BusinessRuleError } from '../../common/errors.js'
import type { Clock, Db } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { VacancyInput } from './vacancyDtos.js'

const distinct = (ids: number[]) => new Set(ids).size === ids.length

export const vacancyValidator = (clock: Clock) => validator<{ id?: number; vacancy: VacancyInput | null }>((r) => {
  r.rule('Id', (x) => x.id).greaterThan(0).when((x) => x.id !== undefined)
  r.rule('Vacancy', (x) => x.vacancy).notNull()
  r.child('Vacancy', (x) => x.vacancy, (c) => {
    c.rule('Title', (x) => x.title).notEmpty().maximumLength(150)
    c.rule('Description', (x) => x.description).notEmpty().maximumLength(4000)
    c.rule('CareerPathId', (x) => x.careerPathId).greaterThan(0).withMessage('Choose the job role this vacancy belongs to.')
    c.rule('WorkMode', (x) => x.workMode).isInEnum(WorkMode)
    c.rule('Location', (x) => x.location).notEmpty().maximumLength(150)
    c.rule('DurationMonths', (x) => x.durationMonths).inclusiveBetween(1, 12)
    c.rule('ClosingDate', (x) => x.closingDate).greaterThan(() => dateOnlyOf(clock.utcNow())).withMessage('The closing date must be in the future.')
    c.rule('RequiredSkillIds', (x) => x.requiredSkillIds).notEmpty().withMessage('List at least one required skill.')
    c.rule('RequiredSkillIds', (x) => x.requiredSkillIds).must(distinct).withMessage('Each skill can be listed once.')
    c.rule('PreferredSkillIds', (x) => x.preferredSkillIds).must(distinct).withMessage('Each skill can be listed once.')
    c.rule('PreferredSkillIds', (x) => x).must((x) => !x.requiredSkillIds.some((id) => x.preferredSkillIds.includes(id)))
      .withMessage('A skill cannot be both required and preferred.')
  })
})

export async function ensureVacancyReferences(db: Db, input: VacancyInput): Promise<void> {
  if (!await db.careerPath.findUnique({ where: { id: input.careerPathId } })) throw new BusinessRuleError('The selected job role does not exist.')
  const ids = [...input.requiredSkillIds, ...input.preferredSkillIds]
  if (await db.skill.count({ where: { id: { in: ids } } }) !== ids.length) throw new BusinessRuleError('One or more selected skills do not exist.')
}

export const vacancyData = (input: VacancyInput) => ({
  title: input.title!.trim(), description: input.description!.trim(), careerPathId: input.careerPathId, workMode: input.workMode!,
  location: input.location!.trim(), durationMonths: input.durationMonths, closingDate: input.closingDate!,
})

export const vacancySkills = (input: VacancyInput) => [
  ...input.requiredSkillIds.map((skillId) => ({ skillId, isRequired: true })),
  ...input.preferredSkillIds.map((skillId) => ({ skillId, isRequired: false })),
]
