import { ModerationStatus } from '../../../domain/enums.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { sortByText } from '../../../shared/text.js'
import { currentStudent } from '../../common/currentProfile.js'
import { loadStudentEvidence } from '../../common/evidence.js'
import type { AppContext } from '../../common/interfaces.js'
import { profileCardSettings, type AchievementsDto, type BadgeDto } from './achievementDtos.js'
import { loadProgress } from './progress.js'

/** Streak, level, badges, the skills the student can ask a badge for, and profile-card settings. */
export async function getMyAchievements(ctx: AppContext): Promise<AchievementsDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const progress = await loadProgress(db, student, dateOnlyOf(ctx.clock.utcNow()))
  const badges: BadgeDto[] = (await db.skillBadge.findMany({ where: { studentId: student.id }, include: { skill: { select: { name: true } } }, orderBy: { id: 'asc' } }))
    .sort((a, b) => ModerationStatus.numberOf(a.status as ModerationStatus) - ModerationStatus.numberOf(b.status as ModerationStatus)
      || (b.reviewedAt ?? b.requestedAt).getTime() - (a.reviewedAt ?? a.requestedAt).getTime())
    .map((b) => ({
      id: b.id, skillId: b.skillId, skillName: b.skill.name, status: b.status as ModerationStatus, requestedAt: b.requestedAt, reviewedAt: b.reviewedAt,
      reviewerName: b.reviewerName, reviewNote: b.reviewNote, verificationCode: b.verificationCode,
    }))
  const statusBySkill = new Map(badges.map((b) => [b.skillId, b.status]))
  const evidence = await loadStudentEvidence(db, student.id)
  const skills = sortByText(await db.skill.findMany({ select: { id: true, name: true } }), (s) => s.name)
  const eligibleSkills = skills.filter((s) => evidence.for(s.id) === 'PracticeSignal')
    .map((s) => ({ skillId: s.id, skillName: s.name, sources: evidence.sourcesFor(s.id), badgeStatus: statusBySkill.get(s.id) ?? null }))
  const certificateCount = await db.eventRegistration.count({ where: { studentId: student.id, certificateCode: { not: null } } })
  return { progress, badges, eligibleSkills, certificateCount, profileCard: profileCardSettings(student) }
}
