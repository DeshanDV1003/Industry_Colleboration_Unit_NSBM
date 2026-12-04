import type { DemoDataService } from '../../application/common/interfaces.js'
import { normalizeEmail } from '../identity/identityService.js'
import type { AppPrismaClient } from '../persistence/prisma.js'
import { seedDemoActivity } from '../seed/databaseSeeder.js'
import { restoreDemoPasswords, SeededEmails } from '../seed/peopleSeeder.js'

/** Demo-only maintenance of the fictional sample data. */
export class PrismaDemoDataService implements DemoDataService {
  constructor(private readonly prisma: AppPrismaClient, readonly isEnabled: boolean) {}

  /** Removes all activity and partner content, then reloads the original demo data. Seeded accounts are kept. */
  async reset(): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const db = tx as unknown as Parameters<typeof seedDemoActivity>[0]
      await db.notification.deleteMany()
      await db.announcement.deleteMany()
      await db.emailPreference.deleteMany()
      await db.venueBooking.deleteMany()
      await db.venue.deleteMany()
      await db.partnerEnquiry.deleteMany()
      await db.calendarEvent.deleteMany()
      await db.taskAssignment.deleteMany()
      await db.supportNote.deleteMany()
      await db.taskAttemptReview.deleteMany()
      await db.taskAttempt.deleteMany()
      await db.knowledgeCheckSubmission.deleteMany()
      await db.interviewAnswer.deleteMany()
      await db.aiInterviewSession.deleteMany()
      await db.baselineAttempt.deleteMany()
      await db.roadmapStepCompletion.deleteMany()
      await db.plannerItem.deleteMany()
      await db.cvProfile.deleteMany()
      await db.studentSkill.deleteMany()
      await db.skillBadge.deleteMany()
      await db.mentorQuestion.deleteMany()
      await db.sprintItemProgress.deleteMany()
      await db.sprintWorkItem.deleteMany()
      await db.eventRegistration.deleteMany()
      await db.eventTeam.deleteMany()
      await db.industryEvent.deleteMany()
      await db.internshipApplication.deleteMany()
      await db.vacancy.deleteMany()
      await db.industryTask.deleteMany()
      // Accounts the admin or the tests created go too (their activity was cleared above); seeded people are reactivated.
      await db.user.deleteMany({ where: { normalizedEmail: { notIn: SeededEmails.map(normalizeEmail) } } })
      await db.user.updateMany({ data: { isActive: true } })
      await db.student.updateMany({
        data: { careerPathId: null, careerPathSelectedAt: null, shareProfileWithPartners: false, shareProfileCard: false, profileCardSlug: null },
      })
      await seedDemoActivity(db)
    }, { timeout: 120_000, maxWait: 10_000 })
    await restoreDemoPasswords(this.prisma as unknown as Parameters<typeof restoreDemoPasswords>[0])
  }
}
