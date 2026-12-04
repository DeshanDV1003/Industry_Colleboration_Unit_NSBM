import type { AiInterviewer, AppContext, Clock, CurrentUser, Db, DemoDataService, EmailLinks, EmailSender, PasswordResetMailer, ReportFileWriter } from '../application/common/interfaces.js'
import type { Settings } from '../config/settings.js'
import type { AppPrismaClient } from '../infrastructure/persistence/prisma.js'
import { createAuditTrail } from '../infrastructure/services/auditTrail.js'
import { PrismaIdentityService } from '../infrastructure/identity/identityService.js'
import type { JwtTokenService } from '../infrastructure/identity/tokenService.js'
import { createHmac } from 'node:crypto'

/** The long-lived services, built once at start-up. */
export interface AppServices {
  settings: Settings
  prisma: AppPrismaClient
  clock: Clock
  tokens: JwtTokenService
  ai: AiInterviewer
  emailSender: EmailSender
  passwordResetMailer: PasswordResetMailer
  reports: ReportFileWriter
  demo: DemoDataService
}

/** Signs password-reset tokens with a key derived from (never equal to) the JWT secret. */
export const resetTokenSecret = (settings: Settings) =>
  createHmac('sha256', settings.jwt.secret).update('NSBM.ICU password reset tokens').digest('hex')

/** Everything one request may use: the request's database or transaction and its signed-in account. */
export function createContext(services: AppServices, db: Db, user: CurrentUser): AppContext {
  const emailLinks: EmailLinks = { appBaseUrl: services.settings.email.appBaseUrl }
  return {
    db,
    user,
    clock: services.clock,
    audit: createAuditTrail(db, user, services.clock),
    identity: new PrismaIdentityService(db, {
      demoEnabled: services.settings.demoEnabled,
      tokenSecret: resetTokenSecret(services.settings),
      resetLinkValidMinutes: services.settings.passwordReset.linkValidMinutes,
    }),
    tokens: services.tokens,
    ai: services.ai,
    emailSender: services.emailSender,
    emailLinks,
    passwordResetMailer: services.passwordResetMailer,
    reports: services.reports,
    demo: services.demo,
  }
}
