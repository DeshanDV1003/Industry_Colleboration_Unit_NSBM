import type { Db } from '../../application/common/interfaces.js'
import type { Settings } from '../../config/settings.js'
import { Roles } from '../../domain/roles.js'
import { PrismaIdentityService } from '../identity/identityService.js'
import type { Logger } from '../logger.js'

const fallback = (value: string, other: string) => (value.trim().length === 0 ? other : value.trim())

/**
 * Creates the first Unit admin from the Bootstrap settings when the database has none, so a fresh production
 * database can be signed into. That admin then creates every other account from the Users page.
 */
export async function seedBootstrapAdmin(db: Db, bootstrap: Settings['bootstrap'], logger: Logger): Promise<void> {
  if (await db.administrator.count() > 0) return
  if (!bootstrap.adminEmail.trim() || !bootstrap.adminPassword) {
    logger.warn('No Unit admin exists. Set Bootstrap__AdminEmail and Bootstrap__AdminPassword and restart to create the first one.')
    return
  }
  const email = bootstrap.adminEmail.trim().toLowerCase()
  const identity = new PrismaIdentityService(db, { demoEnabled: false, tokenSecret: 'bootstrap', resetLinkValidMinutes: 60 })
  await identity.createAccount(
    { role: Roles.Admin, email, firstName: fallback(bootstrap.adminFirstName, 'Unit'), lastName: fallback(bootstrap.adminLastName, 'Admin'), password: bootstrap.adminPassword },
    { kind: 'Admin', data: { designation: bootstrap.adminDesignation } },
  )
  logger.info(`Created the first Unit admin ${email}. Remove the Bootstrap settings now.`)
}
