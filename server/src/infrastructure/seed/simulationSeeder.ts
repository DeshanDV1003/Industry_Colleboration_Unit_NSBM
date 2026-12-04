import type { Db } from '../../application/common/interfaces.js'
import { addDays } from '../../shared/dates.js'
import data from './data/simulationData.json' with { type: 'json' }
import { must, SerendibSoftwareLabs } from './seedContext.js'

/** The sprint board (practice content for every deployment) and, with the demo cohort, a sample mentor question. */
export async function seedSimulation(db: Db): Promise<void> {
  if (await db.sprintWorkItem.count() > 0) return
  const paths = new Map((await db.careerPath.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]))
  await db.sprintWorkItem.createMany({
    data: data.workItems.map((seed, i) => ({
      key: seed.key, careerPathId: must(paths, seed.careerPathSlug), title: seed.title, description: seed.description, storyPoints: seed.points,
      teammateName: seed.teammate, teammateStatus: seed.teammateStatus, sortOrder: i + 1,
    })),
  })
  const kavindi = await db.student.findFirst({ where: { studentNo: 'DEMO-002' } })
  if (kavindi) {
    const now = new Date()
    await db.mentorQuestion.create({
      data: {
        studentId: kavindi.id, careerPathId: kavindi.careerPathId, title: 'How much SQL should an intern know?',
        body: 'I can write joins and GROUP BY queries. Is that enough for a software engineering internship, or should I learn more?',
        askedAt: addDays(now, -2),
        reply: 'Joins, GROUP BY and filtering are a great base. Also practise indexes and reading a query plan at a basic level — and be ready to explain a query you wrote.',
        repliedBy: 'Dilan Rajapaksha', repliedByCompany: SerendibSoftwareLabs, repliedAt: addDays(now, -1),
      },
    })
  }
}
