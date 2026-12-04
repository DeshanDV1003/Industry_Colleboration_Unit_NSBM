import type { Db } from '../../application/common/interfaces.js'
import { approval } from '../../domain/entities/partnerContent.js'
import data from './data/industryTaskData.json' with { type: 'json' }
import { lookups, must, SeedReviewer } from './seedContext.js'

/** Loads the demo industry tasks with their checks and knowledge questions. */
export async function seedTasks(db: Db): Promise<void> {
  if (await db.industryTask.count() > 0) return
  const { companies, partners, paths, skills } = await lookups(db)
  const reviewedAt = new Date()
  for (const seed of data.tasks) {
    await db.industryTask.create({
      data: {
        companyId: must(companies, seed.company), authorPartnerId: must(partners, seed.authorEmail), careerPathId: must(paths, seed.careerPathSlug),
        title: seed.title, summary: seed.summary, instructions: seed.instructions, level: seed.level, situation: seed.situation,
        estimatedMinutes: seed.estimatedMinutes, starterLanguage: seed.starterLanguage, starterCode: seed.starterCode,
        ...(seed.approved ? approval(SeedReviewer, reviewedAt, null) : { status: 'Pending' }),
        skills: { create: seed.skills.map((name) => ({ skillId: must(skills, name) })) },
        checks: { create: seed.checks.map((c, i) => ({ sortOrder: i + 1, description: c.description, pattern: c.pattern, shouldMatch: c.shouldMatch, hint: c.hint })) },
        knowledgeQuestions: { create: seed.knowledgeQuestions.map((prompt, i) => ({ sortOrder: i + 1, prompt })) },
      },
    })
  }
}
