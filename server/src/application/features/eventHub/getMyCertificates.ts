import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import type { CertificateDto } from './eventHubDtos.js'
import { certificates } from './eventHubMapping.js'

/** The signed-in student's participation certificates, newest first. */
export async function getMyCertificates(ctx: AppContext): Promise<CertificateDto[]> {
  const student = await currentStudent(ctx.db, ctx.user)
  return certificates(ctx.db, { studentId: student.id })
}
