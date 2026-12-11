import type { AiInterviewer, AppContext, Clock, CurrentUser, Db, DemoDataService, EmailLinks, EmailSender, PasswordResetMailer, ReportFileWriter, RequestInfo } from '../application/common/interfaces.js'
import type { Settings } from '../config/settings.js'
import type { AppPrismaClient } from '../infrastructure/persistence/prisma.js'
import type { MemoryCache } from '../infrastructure/cache/memoryCache.js'
import type { Metrics } from '../infrastructure/monitoring/metrics.js'
import { createAuditTrail } from '../infrastructure/services/auditTrail.js'
import { PrismaIdentityService } from '../infrastructure/identity/identityService.js'
import { PrismaSessionStore } from '../infrastructure/identity/sessionStore.js'
import { createHmac } from 'node:crypto'

/** The long-lived services, built once at start-up. */
export interface AppServices {
  settings: Settings
  prisma: AppPrismaClient
  clock: Clock
  cache: MemoryCache
  metrics: Metrics
  ai: AiInterviewer
  emailSender: EmailSender
  passwordResetMailer: PasswordResetMailer
  reports: ReportFileWriter
  demo: DemoDataService
}

/** Signs password-reset tokens with a key derived from (never equal to) the server secret. */
export const resetTokenSecret = (settings: Settings) =>
  createHmac('sha256', settings.jwt.secret).update('NSBM.ICU password reset tokens').digest('hex')

/** Signs CSRF tokens with its own key derived from the server secret. */
export const csrfSecret = (settings: Settings) =>
  createHmac('sha256', settings.jwt.secret).update('NSBM.ICU csrf tokens').digest('hex')

export const NoRequest: RequestInfo = { ipAddress: null, userAgent: null, requestId: null }

/** Everything one request may use: the request's database or transaction, its signed-in account and where it came from. */
export function createContext(services: AppServices, db: Db, user: CurrentUser, request: RequestInfo = NoRequest): AppContext {
  const { settings, clock } = services
  const emailLinks: EmailLinks = { appBaseUrl: settings.email.appBaseUrl }
  return {
    db,
    user,
    clock,
    request,
    audit: createAuditTrail(db, user, clock, request.ipAddress),
    identity: new PrismaIdentityService(db, {
      demoEnabled: settings.demoEnabled,
      tokenSecret: resetTokenSecret(settings),
      resetLinkValidMinutes: settings.passwordReset.linkValidMinutes,
      maxFailedSignIns: settings.security.maxFailedSignIns,
      lockoutMinutes: settings.security.lockoutMinutes,
      clock,
    }),
    sessions: new PrismaSessionStore(db, settings.session, clock),
    cache: services.cache,
    monitor: { metrics: () => services.metrics.snapshot(), cache: () => services.cache.stats() },
    ai: services.ai,
    emailSender: services.emailSender,
    emailLinks,
    passwordResetMailer: services.passwordResetMailer,
    reports: services.reports,
    demo: services.demo,
  }
}
