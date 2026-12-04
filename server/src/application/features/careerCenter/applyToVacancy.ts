import { currentStudent } from '../../common/currentProfile.js'
import { BusinessRuleError } from '../../common/errors.js'
import { loadStudentEvidence, StudentEvidence } from '../../common/evidence.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { openVacancies } from './openVacancies.js'

export interface ApplyToVacancyCommand { vacancyId: number; coverNote: string | null }

const validate = validator<ApplyToVacancyCommand>((r) => {
  r.rule('VacancyId', (x) => x.vacancyId).greaterThan(0)
  r.rule('CoverNote', (x) => x.coverNote)
    .must((note) => (note?.trim().length ?? 0) >= 30).withMessage('Write at least a couple of sentences (30 characters) about why you are applying.')
    .maximumLength(2000)
})

/** Sends a practice application to an open vacancy. The company sees it in its Industry portal. */
export async function applyToVacancy(ctx: AppContext, command: ApplyToVacancyCommand): Promise<{ id: number }> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const vacancy = await db.vacancy.findFirst({
    where: { id: command.vacancyId, ...openVacancies(ctx.clock) },
    include: { skills: { where: { isRequired: true }, select: { skillId: true, skill: { select: { name: true } } } } },
  })
  if (!vacancy) throw new BusinessRuleError('This vacancy is not open for applications.')
  if (await db.internshipApplication.findFirst({ where: { vacancyId: command.vacancyId, studentId: student.id } }))
    throw new BusinessRuleError('You have already applied to this vacancy.')
  const evidence = await loadStudentEvidence(db, student.id)
  const required = evidence.describe(vacancy.skills.map((s) => ({ id: s.skillId, name: s.skill.name })))
  const now = ctx.clock.utcNow()
  const application = await db.internshipApplication.create({
    data: {
      vacancyId: command.vacancyId, studentId: student.id, coverNote: command.coverNote!.trim(),
      matchPercentAtSubmission: StudentEvidence.matchPercent(required), status: 'Submitted', submittedAt: now, statusChangedAt: now,
    },
  })
  return { id: application.id }
}
