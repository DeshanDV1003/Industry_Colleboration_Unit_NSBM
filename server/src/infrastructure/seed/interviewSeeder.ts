import type { Db } from '../../application/common/interfaces.js'
import data from './data/interviewData.json' with { type: 'json' }
import { must } from './seedContext.js'

interface QuestionSeed { topic: string; prompt: string; keywords: string[]; tip: string; followUps: QuestionSeed[] | null }

/** Loads the standard interview practice questions (soft skills, and technical per career path). */
export async function seedInterviewQuestions(db: Db): Promise<void> {
  if (await db.interviewQuestion.count() > 0) return
  const build = async (seed: QuestionSeed, stage: string, careerPathId: number | null, sortOrder: number, parentQuestionId: number | null) => {
    const q = await db.interviewQuestion.create({
      data: { stage, careerPathId, parentQuestionId, sortOrder, topic: seed.topic, prompt: seed.prompt, keywords: seed.keywords.join(';'), tip: seed.tip },
    })
    for (const [i, followUp] of (seed.followUps ?? []).entries()) await build(followUp, stage, careerPathId, i + 1, q.id)
  }
  for (const [i, seed] of (data.softSkills as QuestionSeed[]).entries()) await build(seed, 'SoftSkills', null, i + 1, null)
  const paths = new Map((await db.careerPath.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id]))
  for (const [slug, seeds] of Object.entries(data.technical as Record<string, QuestionSeed[]>))
    for (const [i, seed] of seeds.entries()) await build(seed, 'Technical', must(paths, slug), i + 1, null)
}
