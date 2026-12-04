import { ShareCodeRules } from '../../../domain/rules/shareCodeRules.js'
import { NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import type { CertificateDto } from './eventHubDtos.js'
import { certificates } from './eventHubMapping.js'

const validate = validator<{ code: string | null }>((r) => r.rule('Code', (x) => x.code).notEmpty().maximumLength(20))

/**
 * Public check that a certificate is genuine, for employers a student shares it with. It returns only
 * what is printed on the certificate itself.
 */
export async function verifyCertificate(ctx: AppContext, code: string | null): Promise<CertificateDto> {
  await validate({ code })
  const [certificate] = await certificates(ctx.db, { certificateCode: ShareCodeRules.normalise(code!) })
  if (!certificate) throw new NotFoundError('No certificate with this code exists.')
  return certificate
}
