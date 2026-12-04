import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'

export interface UpdateAdminProfileCommand { designation: string | null }

const validate = validator<UpdateAdminProfileCommand>((r) => r.rule('Designation', (x) => x.designation).notEmpty().maximumLength(150))

/** Updates the signed-in administrator's displayed designation. */
export async function updateAdminProfile(ctx: AppContext, command: UpdateAdminProfileCommand): Promise<void> {
  await validate(command)
  const admin = await currentAdministrator(ctx.db, ctx.user)
  const designation = command.designation!.trim()
  await ctx.db.administrator.update({ where: { id: admin.id }, data: { designation } })
  await ctx.audit.record('Platform', AuditActions.AdminProfileUpdated, `Changed their designation to "${designation}"`)
}
