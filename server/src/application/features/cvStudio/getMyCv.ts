import { compareText } from '../../../shared/text.js'
import { currentStudent, fullName } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CvDto } from './cvDtos.js'

export async function getMyCv(ctx: AppContext): Promise<CvDto> {
  const db = ctx.db
  const student = await currentStudent(db, ctx.user)
  const cv = await db.cvProfile.findFirst({ where: { studentId: student.id } })
  const pathName = student.careerPathId === null ? null : (await db.careerPath.findUnique({ where: { id: student.careerPathId }, select: { name: true } }))?.name ?? null
  const skills = (await db.studentSkill.findMany({ where: { studentId: student.id }, select: { skill: { select: { name: true } } } }))
    .map((s) => s.skill.name).sort(compareText)
  return {
    fullName: fullName(student), email: student.email, studentNo: student.studentNo, programme: student.programme, careerPathName: pathName,
    headline: cv?.headline ?? '', summary: cv?.summary ?? '', education: cv?.education ?? '', projects: cv?.projects ?? '',
    gitHubUrl: cv?.gitHubUrl ?? null, linkedInUrl: cv?.linkedInUrl ?? null, skills,
  }
}
