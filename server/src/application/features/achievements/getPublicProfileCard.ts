import type { ProgressLevel } from '../../../domain/enums.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { fullName } from '../../common/currentProfile.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { ProfileCardDto } from './achievementDtos.js'
import { loadProgress } from './progress.js'

const validate = validator<{ slug: string | null }>((r) => r.rule('Slug', (x) => x.slug).notEmpty().maximumLength(32))

/**
 * The public profile card behind a shared link. Not found unless the student has sharing turned on, so a
 * turned-off card looks the same as one that never existed.
 */
export async function getPublicProfileCard(ctx: AppContext, slugInput: string | null): Promise<ProfileCardDto> {
  await validate({ slug: slugInput })
  const db = ctx.db
  const slug = slugInput!.trim().toLowerCase()
  const student = await db.student.findFirst({ where: { shareProfileCard: true, profileCardSlug: slug }, include: { careerPath: { select: { name: true } } } })
  if (!student) throw new NotFoundError('This profile card is not available.')
  const progress = await loadProgress(db, student, dateOnlyOf(ctx.clock.utcNow()))
  const badges = (await db.skillBadge.findMany({
    where: { studentId: student.id, status: 'Approved' }, orderBy: { reviewedAt: 'desc' }, include: { skill: { select: { name: true } } },
  })).map((b) => ({ skillName: b.skill.name, verificationCode: b.verificationCode!, approvedAt: b.reviewedAt! }))
  const certificates = (await db.eventRegistration.findMany({
    where: { studentId: student.id, certificateCode: { not: null } }, orderBy: { certificateIssuedAt: 'desc' },
    select: { certificateCode: true, certificateIssuedAt: true, event: { select: { title: true, company: { select: { name: true } } } } },
  })).map((r) => ({ eventTitle: r.event.title, companyName: r.event.company.name, code: r.certificateCode!, issuedAt: r.certificateIssuedAt! }))
  return {
    fullName: fullName(student), programme: student.programme, careerPathName: student.careerPath?.name ?? null, level: progress.level as ProgressLevel,
    currentStreak: progress.currentStreak, bestStreak: progress.bestStreak, badges, certificates,
  }
}
