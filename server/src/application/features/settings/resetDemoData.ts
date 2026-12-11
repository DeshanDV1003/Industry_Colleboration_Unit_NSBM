import { AuditActions } from '../../common/auditActions.js'
import { currentAdministrator } from '../../common/currentProfile.js'
import { ForbiddenError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'

/** Restores the fictional demo data. This changes only demo records — it is not university-wide control. */
export async function resetDemoData(ctx: AppContext): Promise<void> {
  await currentAdministrator(ctx.db, ctx.user)
  if (!ctx.demo.isEnabled) throw new ForbiddenError('Demo reset is only available in demo mode.')
  await ctx.demo.reset()
  ctx.cache.invalidate('')
  // Recorded after the reset; the audit log itself is never reset.
  await ctx.audit.record('Platform', AuditActions.DemoReset, 'Reset the demo data')
}
