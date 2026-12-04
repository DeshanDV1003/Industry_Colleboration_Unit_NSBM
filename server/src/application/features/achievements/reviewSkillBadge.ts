import { SkillBadgeRules } from '../../../domain/entities/skillBadge.js'
import { ShareCodeRules } from '../../../domain/rules/shareCodeRules.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentLecturer, fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { reviewRules, type ReviewCommand } from '../../common/moderation.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

const validate = validator<ReviewCommand>(reviewRules)

/** A lecturer approves a badge (giving it a verification code) or declines it with advice. */
export async function reviewSkillBadge(ctx: AppContext, command: ReviewCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const lecturer = await currentLecturer(db, ctx.user)
  const badge = await db.skillBadge.findUnique({ where: { id: command.id }, include: { skill: { select: { name: true } } } })
  if (!badge) throw NotFoundError.for('Badge request', command.id)
  const now = ctx.clock.utcNow()
  const reviewer = fullName(lecturer)
  const approved = command.decision === 'Approve'
  if (approved) {
    let code: string
    do code = ShareCodeRules.newBadgeCode()
    while (await db.skillBadge.findFirst({ where: { verificationCode: code }, select: { id: true } }))
    await db.skillBadge.update({ where: { id: badge.id }, data: SkillBadgeRules.approve(badge.status, reviewer, code, command.note, now) })
  } else {
    await db.skillBadge.update({ where: { id: badge.id }, data: SkillBadgeRules.decline(badge.status, reviewer, command.note, now) })
  }
  await notify(db, await studentUserId(db, badge.studentId), 'BadgeReviewed',
    approved ? `Badge earned: ${badge.skill.name}` : `Badge not yet: ${badge.skill.name}`,
    approved ? `${reviewer} approved your badge. It is now on your profile card.` : `${reviewer}: ${command.note}`, NotificationLinks.Achievements, now)
  const student = await db.student.findUniqueOrThrow({ where: { id: badge.studentId }, select: { firstName: true, lastName: true } })
  await ctx.audit.record('Moderation', AuditActions.BadgeReviewed,
    `${approved ? 'Approved' : 'Declined'} the ${badge.skill.name} badge for ${student.firstName} ${student.lastName}`, 'SkillBadge', String(badge.id))
}
