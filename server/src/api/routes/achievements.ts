import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { readReview } from '../http/reviewBody.js'
import { getMyAchievements } from '../../application/features/achievements/getMyAchievements.js'
import { requestSkillBadge } from '../../application/features/achievements/requestSkillBadge.js'
import { setProfileCardSharing } from '../../application/features/achievements/setProfileCardSharing.js'
import { getBadgeReviewQueue } from '../../application/features/achievements/getBadgeReviewQueue.js'
import { reviewSkillBadge } from '../../application/features/achievements/reviewSkillBadge.js'
import { getPublicProfileCard } from '../../application/features/achievements/getPublicProfileCard.js'
import { verifyCertificate } from '../../application/features/eventHub/verifyCertificate.js'

const segment = (params: unknown, name: string) => (params as Record<string, string>)[name] ?? null

/** Streaks, skill badges and their review, profile cards, and public certificate verification. */
export function achievementRoutes(app: FastifyInstance, s: AppServices): void {
  const student = [Roles.Student]
  endpoint(app, s, { method: 'GET', url: '/me/achievements', access: student, handler: (ctx) => getMyAchievements(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/me/achievements/badges', access: student,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return requestSkillBadge(ctx, b.done({ skillId: b.int('skillId'), note: b.str('note') })) },
  })
  endpoint(app, s, {
    method: 'PUT', url: '/me/achievements/profile-card', access: student,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return setProfileCardSharing(ctx, b.done(b.bool('share'))) },
  })
  endpoint(app, s, { method: 'GET', url: '/badge-reviews', access: [Roles.Lecturer], handler: (ctx) => getBadgeReviewQueue(ctx) })
  endpoint(app, s, {
    method: 'POST', url: `/badge-reviews/${int()}`, access: [Roles.Lecturer], status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return reviewSkillBadge(ctx, b.done(readReview(idOf(req.params), b))) },
  })
  endpoint(app, s, { method: 'GET', url: '/certificates/:code', access: 'anonymous', handler: (ctx, req) => verifyCertificate(ctx, segment(req.params, 'code')) })
  endpoint(app, s, { method: 'GET', url: '/profile-cards/:slug', access: 'anonymous', handler: (ctx, req) => getPublicProfileCard(ctx, segment(req.params, 'slug')) })
}
