import { compareText } from '../../../shared/text.js'
import type { AppContext } from '../../common/interfaces.js'
import { PublicCacheKeys } from '../../common/cacheKeys.js'
import { splitEntryRoles, type CareerPathSummaryDto } from './careerDtos.js'

export async function getCareerPaths(ctx: AppContext): Promise<CareerPathSummaryDto[]> {
  const selectedId = ctx.user.userId ? (await ctx.db.student.findUnique({ where: { userId: ctx.user.userId }, select: { careerPathId: true } }))?.careerPathId ?? null : null
  // The catalogue is reference data that is not edited through the app, so it is read once every ten minutes.
  const paths = await ctx.cache.getOrSet(PublicCacheKeys.careerPaths, 600, () => ctx.db.careerPath.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { skills: { select: { importance: true, skill: { select: { name: true } } } }, _count: { select: { roadmapSteps: true } } },
  }))
  return paths.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, entryRoles: splitEntryRoles(p.entryRoles),
    coreSkills: p.skills.filter((s) => s.importance === 'Core').map((s) => s.skill.name).sort(compareText),
    skillCount: p.skills.length, roadmapStepCount: p._count.roadmapSteps, isSelected: p.id === selectedId,
  }))
}
