import { SkillBadgeRules } from '../../../domain/entities/skillBadge.js'
import { currentStudent, fullName } from '../../common/currentProfile.js'
import { BusinessRuleError, NotFoundError } from '../../common/errors.js'
import { loadStudentEvidence } from '../../common/evidence.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface RequestSkillBadgeCommand { skillId: number; note: string | null }

const validate = validator<RequestSkillBadgeCommand>((r) => {
  r.rule('SkillId', (x) => x.skillId).greaterThan(0)
  r.rule('Note', (x) => x.note).maximumLength(500)
})

/**
 * Asks a lecturer to review a skill badge. Allowed only when the platform has a practice signal for the skill;
 * the evidence is captured at request time so the reviewer sees exactly what supported it.
 */
export async function requestSkillBadge(ctx: AppContext, command: RequestSkillBadgeCommand): Promise<{ id: number }> {
  await validate(command)
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const skill = await db.skill.findUnique({ where: { id: command.skillId }, select: { name: true } })
  if (!skill) throw NotFoundError.for('Skill', command.skillId)
  const evidence = await loadStudentEvidence(db, student.id)
  if (evidence.for(command.skillId) !== 'PracticeSignal')
    throw new BusinessRuleError('Practise this skill first: a correct baseline answer, a fully passed industry task or a knowledge check that uses it.')
  const summary = evidence.sourcesFor(command.skillId).join('\n')
  const now = ctx.clock.utcNow()
  const existing = await db.skillBadge.findFirst({ where: { studentId: student.id, skillId: command.skillId } })
  const badge = existing
    ? await db.skillBadge.update({ where: { id: existing.id }, data: SkillBadgeRules.requestAgain(existing.status, summary, command.note, now) })
    : await db.skillBadge.create({ data: { studentId: student.id, skillId: command.skillId, ...SkillBadgeRules.request(summary, command.note, now) } })
  const lecturers = (await db.lecturer.findMany({ select: { userId: true } })).map((l) => l.userId)
  await notify(db, lecturers, 'BadgeRequested', `Badge request: ${skill.name}`,
    `${fullName(student)} (${student.studentNo}) asked for a badge.`, NotificationLinks.BadgeReviews, now)
  return { id: badge.id }
}
