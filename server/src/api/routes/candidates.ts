import type { FastifyInstance } from 'fastify'
import { ApplicationStatus } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { getCompanyApplications } from '../../application/features/candidates/getCompanyApplications.js'
import { updateApplicationStatus } from '../../application/features/candidates/updateApplicationStatus.js'
import { getSharedProfiles } from '../../application/features/candidates/getSharedProfiles.js'
import { getCandidateEvidence } from '../../application/features/candidates/getCandidateEvidence.js'

/** Industry partners reviewing applicants and opted-in student profiles. */
export function candidateRoutes(app: FastifyInstance, s: AppServices): void {
  const partner = [Roles.Industry]
  endpoint(app, s, {
    method: 'GET', url: '/candidates/applications', access: partner,
    handler: (ctx, req) => { const q = new QueryReader(req.query as Record<string, unknown>); return getCompanyApplications(ctx, q.done(q.int('vacancyId'))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/candidates/applications/${int()}/status`, access: partner, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateApplicationStatus(ctx, b.done({ applicationId: idOf(req.params), status: b.enum('status', ApplicationStatus) })) },
  })
  endpoint(app, s, { method: 'GET', url: '/candidates/shared-profiles', access: partner, handler: (ctx) => getSharedProfiles(ctx) })
  endpoint(app, s, {
    method: 'GET', url: '/candidates/evidence', access: partner,
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      const studentId = q.int('studentId') ?? 0, vacancyId = q.int('vacancyId') ?? 0
      return getCandidateEvidence(ctx, ...q.done([studentId, vacancyId] as const))
    },
  })
}
