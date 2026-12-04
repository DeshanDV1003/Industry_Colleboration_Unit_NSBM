import type { Db } from '../../application/common/interfaces.js'
import { approval } from '../../domain/entities/partnerContent.js'
import { SkillMatchRules } from '../../domain/rules/skillMatchRules.js'
import { addDays, dateOnlyOf } from '../../shared/dates.js'
import data from './data/opportunityData.json' with { type: 'json' }
import { lookups, must, SeedReviewer } from './seedContext.js'

/** Loads demo vacancies, gives the cohort their career paths and skills, and adds sample applications. */
export async function seedOpportunities(db: Db): Promise<void> {
  if (await db.vacancy.count() > 0) return
  const now = new Date()
  const today = dateOnlyOf(now)
  const { companies, partners, paths, skills } = await lookups(db)
  const vacancies = new Map<string, { id: number; required: number[] }>()
  for (const seed of data.vacancies) {
    const required = seed.required.map((n) => must(skills, n))
    const vacancy = await db.vacancy.create({
      data: {
        companyId: must(companies, seed.company), authorPartnerId: must(partners, seed.authorEmail), careerPathId: must(paths, seed.careerPathSlug),
        title: seed.title, description: seed.description, workMode: seed.workMode, location: seed.location, durationMonths: seed.durationMonths,
        closingDate: addDays(today, seed.closesInDays),
        ...(seed.approved ? approval(SeedReviewer, now, null) : { status: 'Pending' }),
        skills: { create: [...required.map((skillId) => ({ skillId, isRequired: true })), ...seed.preferred.map((n) => ({ skillId: must(skills, n), isRequired: false }))] },
      },
    })
    vacancies.set(seed.key, { id: vacancy.id, required })
  }

  const students = new Map((await db.student.findMany()).map((s) => [s.studentNo, s]))
  for (const cohort of data.cohort) {
    const student = students.get(cohort.studentNo)
    if (!student) continue
    await db.student.update({
      where: { id: student.id },
      data: {
        shareProfileWithPartners: cohort.sharesProfile,
        ...(student.careerPathId === null ? { careerPathId: must(paths, cohort.careerPathSlug), careerPathSelectedAt: now } : {}),
      },
    })
    const listed = new Set(cohort.skills.map((n) => must(skills, n)))
    await db.studentSkill.createMany({ data: [...listed].map((skillId) => ({ studentId: student.id, skillId, addedAt: now })) })
    const seed = cohort.application
    if (seed) {
      const vacancy = must(vacancies, seed.vacancyKey)
      const submittedAt = addDays(now, -3)
      const changed = seed.status !== 'Submitted'
      await db.internshipApplication.create({
        data: {
          vacancyId: vacancy.id, studentId: student.id, coverNote: seed.coverNote,
          matchPercentAtSubmission: SkillMatchRules.matchPercent(vacancy.required.map((id) => SkillMatchRules.classify(listed.has(id), false))),
          submittedAt, status: seed.status, statusChangedAt: changed ? addDays(now, -1) : submittedAt,
        },
      })
    }
  }
}
