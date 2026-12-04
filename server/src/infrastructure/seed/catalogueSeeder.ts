import type { Db } from '../../application/common/interfaces.js'
import data from './data/careerCatalogueData.json' with { type: 'json' }
import { must } from './seedContext.js'

/** Loads skills and the four career paths with their roadmaps and baseline questions. */
export async function seedCatalogue(db: Db): Promise<void> {
  if (await db.careerPath.count() > 0) return
  const skills = new Map<string, number>()
  for (const s of data.skills) skills.set(s.name, (await db.skill.create({ data: { name: s.name, category: s.category, description: s.description } })).id)

  let order = 0
  for (const seed of data.paths) {
    const path = await db.careerPath.create({
      data: { slug: seed.slug, name: seed.name, tagline: seed.tagline, description: seed.description, entryRoles: seed.entryRoles, sortOrder: ++order },
    })
    await db.careerPathSkill.createMany({
      data: [
        ...seed.coreSkills.map((name) => ({ careerPathId: path.id, skillId: must(skills, name), importance: 'Core' })),
        ...seed.supportingSkills.map((name) => ({ careerPathId: path.id, skillId: must(skills, name), importance: 'Supporting' })),
      ],
    })
    await db.roadmapStep.createMany({
      data: seed.roadmap.map((s, i) => ({
        careerPathId: path.id, sortOrder: i + 1, stage: s.stage, title: s.title, description: s.description, outcome: s.outcome,
        skillId: s.skill === null ? null : must(skills, s.skill),
      })),
    })
    for (const [i, q] of seed.baseline.entries()) {
      await db.baselineQuestion.create({
        data: {
          careerPathId: path.id, sortOrder: i + 1, skillId: must(skills, q.skill), prompt: q.prompt, explanation: q.explanation,
          options: { create: q.options.map((text, j) => ({ sortOrder: j + 1, text, isCorrect: j === q.correctIndex })) },
        },
      })
    }
  }
}
