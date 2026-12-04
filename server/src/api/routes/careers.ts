import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int } from '../http/binding.js'
import { getCareerPaths } from '../../application/features/careers/getCareerPaths.js'
import { getCareerPath } from '../../application/features/careers/getCareerPath.js'
import { selectCareerPath } from '../../application/features/careers/selectCareerPath.js'
import { getSkills } from '../../application/features/careers/getSkills.js'

/** Career paths and the skills catalogue. */
export function careerRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, { method: 'GET', url: '/career-paths', access: 'authenticated', handler: (ctx) => getCareerPaths(ctx) })
  endpoint(app, s, { method: 'GET', url: '/career-paths/:slug', access: 'authenticated', handler: (ctx, req) => getCareerPath(ctx, (req.params as { slug: string }).slug) })
  endpoint(app, s, { method: 'POST', url: `/career-paths/${int()}/selection`, access: [Roles.Student], status: 204, handler: (ctx, req) => selectCareerPath(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'GET', url: '/skills', access: 'authenticated', handler: (ctx) => getSkills(ctx) })
}
