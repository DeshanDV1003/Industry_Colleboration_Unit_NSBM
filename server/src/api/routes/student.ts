import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { JsonReader } from '../http/binding.js'
import { getStudentOverview } from '../../application/features/dashboard/getStudentOverview.js'
import { getMySkillProfile } from '../../application/features/studentProfile/getMySkillProfile.js'
import { updateMySkills } from '../../application/features/studentProfile/updateMySkills.js'
import { setProfileSharing } from '../../application/features/studentProfile/setProfileSharing.js'
import { getResearchOverview } from '../../application/features/research/getResearchOverview.js'

/** The student dashboard and profile, and the research overview for lecturers and admins. */
export function studentRoutes(app: FastifyInstance, s: AppServices): void {
  const student = [Roles.Student]
  endpoint(app, s, { method: 'GET', url: '/dashboard/student', access: student, handler: (ctx) => getStudentOverview(ctx) })
  endpoint(app, s, { method: 'GET', url: '/me/profile/skills', access: student, handler: (ctx) => getMySkillProfile(ctx) })
  endpoint(app, s, {
    method: 'PUT', url: '/me/profile/skills', access: student, status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      const raw = (req.body as Record<string, unknown> | null)?.skillIds
      const ids = b.ints('skillIds')
      return updateMySkills(ctx, b.done({ skillIds: raw === undefined || raw === null ? null : ids }))
    },
  })
  endpoint(app, s, {
    method: 'PUT', url: '/me/profile/sharing', access: student, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return setProfileSharing(ctx, b.done(b.bool('share'))) },
  })
  endpoint(app, s, { method: 'GET', url: '/research/overview', access: [Roles.Lecturer, Roles.Admin], handler: (ctx) => getResearchOverview(ctx) })
}
