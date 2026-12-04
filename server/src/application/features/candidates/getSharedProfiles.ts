import { compareText } from '../../../shared/text.js'
import { currentPartner } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { SharedProfileDto } from './candidateDtos.js'

/** Students who opted in to sharing their profile with partner companies. */
export async function getSharedProfiles(ctx: AppContext): Promise<SharedProfileDto[]> {
  await currentPartner(ctx.db, ctx.user)
  const students = await ctx.db.student.findMany({ where: { shareProfileWithPartners: true }, include: { careerPath: { select: { name: true } } } })
  return students
    .sort((a, b) => compareText(a.firstName, b.firstName) || compareText(a.lastName, b.lastName))
    .map((s) => ({ studentId: s.id, studentName: `${s.firstName} ${s.lastName}`, studentNo: s.studentNo, programme: s.programme, careerPathName: s.careerPath?.name ?? null }))
}
