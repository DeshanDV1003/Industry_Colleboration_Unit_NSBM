import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { buildApp } from './api/app.js'
import type { AppServices } from './api/composition.js'
import { ensureSafeSettings, loadSettings, type Settings } from './config/settings.js'
import { ClaudeAiInterviewer } from './infrastructure/ai/claudeAiInterviewer.js'
import { EmailDispatcher } from './infrastructure/email/emailDispatcher.js'
import { createEmailSender } from './infrastructure/email/emailSenders.js'
import { BackgroundPasswordResetMailer } from './infrastructure/email/passwordResetMailer.js'
import { MemoryCache } from './infrastructure/cache/memoryCache.js'
import { Metrics } from './infrastructure/monitoring/metrics.js'
import { Housekeeping } from './infrastructure/services/housekeeping.js'
import { consoleLogger } from './infrastructure/logger.js'
import { createPrismaClient } from './infrastructure/persistence/prisma.js'
import { ExcelReportWriter } from './infrastructure/reports/excelReportWriter.js'
import { initialiseDatabase } from './infrastructure/seed/databaseSeeder.js'
import { PrismaDemoDataService } from './infrastructure/services/demoDataService.js'
import { systemClock } from './infrastructure/services/systemClock.js'

/** Applies pending database migrations with the Prisma CLI, as the former API did on start-up. */
function migrateDatabase(settings: Settings): void {
  const prismaCli = createRequire(import.meta.url).resolve('prisma/build/index.js')
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy', '--schema', path.join(settings.contentRoot, 'prisma', 'schema.prisma')], {
    env: { ...process.env, DATABASE_URL: settings.databaseUrl, PRISMA_HIDE_UPDATE_MESSAGE: '1' },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
}

async function main(): Promise<void> {
  const settings = loadSettings()
  ensureSafeSettings(settings)
  const logger = consoleLogger

  migrateDatabase(settings)
  const metrics = new Metrics(settings.monitoring.slowRequestMs)
  const prisma = createPrismaClient(settings.databaseUrl, (ms) => metrics.recordQuery(ms))
  await initialiseDatabase(prisma as unknown as Parameters<typeof initialiseDatabase>[0], settings, logger)

  const emailSender = createEmailSender(settings)
  const services: AppServices = {
    settings,
    prisma,
    clock: systemClock,
    cache: new MemoryCache(),
    metrics,
    ai: new ClaudeAiInterviewer(settings.anthropic, logger),
    emailSender,
    passwordResetMailer: new BackgroundPasswordResetMailer(emailSender, settings.email.appBaseUrl, settings.passwordReset.linkValidMinutes, logger),
    reports: new ExcelReportWriter(),
    demo: new PrismaDemoDataService(prisma, settings.demoEnabled),
  }

  const app = await buildApp(services)
  const dispatcher = new EmailDispatcher(prisma, emailSender, settings.email, logger)
  dispatcher.start()
  const housekeeping = new Housekeeping(prisma, systemClock, settings.auditActivityRetentionDays, logger)
  housekeeping.start()

  const shutdown = async () => {
    dispatcher.stop()
    housekeeping.stop()
    await app.close()
    await prisma.$disconnect()
    process.exit(0)
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)

  await app.listen({ host: settings.host, port: settings.port })
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
