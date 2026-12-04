import type { Db } from '../../application/common/interfaces.js'

/** Fictional reviewer named on seeded, already-approved partner content. */
export const SeedReviewer = 'Pavithra Subhashini'

export const LankaCloudWorks = 'Lanka CloudWorks (Pvt) Ltd'
export const SerendibSoftwareLabs = 'Serendib Software Labs'
export const CeylonQualityFirst = 'Ceylon QualityFirst'

/** Name → id lookups the seeders share. */
export async function lookups(db: Db) {
  const map = <T>(rows: T[], key: (r: T) => string, value: (r: T) => number) => new Map(rows.map((r) => [key(r), value(r)]))
  return {
    companies: map(await db.company.findMany({ select: { id: true, name: true } }), (c) => c.name, (c) => c.id),
    partners: map(await db.industryPartner.findMany({ select: { id: true, email: true } }), (p) => p.email, (p) => p.id),
    paths: map(await db.careerPath.findMany({ select: { id: true, slug: true } }), (p) => p.slug, (p) => p.id),
    skills: map(await db.skill.findMany({ select: { id: true, name: true } }), (s) => s.name, (s) => s.id),
  }
}

/** Map.get that fails loudly on a typo in the seed data. */
export function must<K, V>(map: Map<K, V>, key: K): V {
  const value = map.get(key)
  if (value === undefined) throw new Error(`Seed data refers to unknown "${String(key)}".`)
  return value
}
