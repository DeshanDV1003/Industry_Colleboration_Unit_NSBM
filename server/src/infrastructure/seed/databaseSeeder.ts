import type { Db } from '../../application/common/interfaces.js'
import type { Settings } from '../../config/settings.js'
import type { Logger } from '../logger.js'
import { seedAchievements } from './achievementSeeder.js'
import { seedBootstrapAdmin } from './bootstrapAdminSeeder.js'
import { seedCalendar } from './calendarSeeder.js'
import { seedCatalogue } from './catalogueSeeder.js'
import { seedEvents } from './eventSeeder.js'
import { seedInterviewQuestions } from './interviewSeeder.js'
import { seedOpportunities } from './opportunitySeeder.js'
import { seedPeople } from './peopleSeeder.js'
import { seedSimulation } from './simulationSeeder.js'
import { seedTasks } from './taskSeeder.js'
import { seedVenues } from './venueSeeder.js'

/** The demo records that follow the people: also what the demo reset reloads. */
export async function seedDemoActivity(db: Db): Promise<void> {
  await seedTasks(db)
  await seedOpportunities(db)
  await seedSimulation(db)
  await seedEvents(db)
  await seedAchievements(db)
  await seedCalendar(db)
  await seedVenues(db)
  await markSeededNotificationsEmailed(db)
}

/**
 * Loads reference content (catalogue, interview questions, practice sprint) on every start-up. Fictional demo people
 * and records are loaded only when demo mode is on; a real deployment instead gets its first Unit admin from the
 * Bootstrap settings. Safe to run on every start-up: each step skips content that is already there.
 */
export async function initialiseDatabase(db: Db, settings: Settings, logger: Logger): Promise<void> {
  await seedCatalogue(db)
  await seedInterviewQuestions(db)
  if (settings.demoEnabled) {
    await seedPeople(db)
    await seedTasks(db)
    await seedOpportunities(db)
  }
  // The sprint board is practice content for every deployment; its sample mentor question needs the demo cohort.
  await seedSimulation(db)
  if (settings.demoEnabled) {
    await seedEvents(db)
    await seedAchievements(db)
    await seedCalendar(db)
    await seedVenues(db)
    await markSeededNotificationsEmailed(db)
  }
  await seedBootstrapAdmin(db, settings.bootstrap, logger)
  logger.info(`Database is up to date. Demo data ${settings.demoEnabled ? 'loaded' : 'not loaded (demo mode is off)'}.`)
}

/**
 * Sample notifications created by the seeders describe made-up history; they appear in the app but must never be
 * e-mailed. Called only in demo mode, after demo seeding and after every demo reset, so real pending e-mails are never skipped.
 */
export async function markSeededNotificationsEmailed(db: Db): Promise<void> {
  await db.notification.updateMany({ where: { emailHandledAt: null }, data: { emailHandledAt: new Date() } })
}
