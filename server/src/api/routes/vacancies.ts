import type { FastifyInstance } from 'fastify'
import { WorkMode } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { readReview } from '../http/reviewBody.js'
import type { VacancyInput } from '../../application/features/vacancies/vacancyDtos.js'
import { getCompanyVacancies } from '../../application/features/vacancies/getCompanyVacancies.js'
import { getVacancyReviewQueue } from '../../application/features/vacancies/getVacancyReviewQueue.js'
import { getVacancy } from '../../application/features/vacancies/getVacancy.js'
import { createVacancy } from '../../application/features/vacancies/createVacancy.js'
import { updateVacancy } from '../../application/features/vacancies/updateVacancy.js'
import { reviewVacancy } from '../../application/features/vacancies/reviewVacancy.js'

const readVacancy = (b: JsonReader): VacancyInput => ({
  title: b.str('title'), description: b.str('description'), careerPathId: b.int('careerPathId'), workMode: b.enum('workMode', WorkMode),
  location: b.str('location'), durationMonths: b.int('durationMonths'), closingDate: b.date('closingDate'),
  requiredSkillIds: b.ints('requiredSkillIds'), preferredSkillIds: b.ints('preferredSkillIds'),
})

/** Posting (industry partners) and moderation (Unit admins) of internship vacancies. */
export function vacancyRoutes(app: FastifyInstance, s: AppServices): void {
  const partner = [Roles.Industry]
  const admin = [Roles.Admin]
  endpoint(app, s, { method: 'GET', url: '/vacancies/mine', access: partner, handler: (ctx) => getCompanyVacancies(ctx) })
  endpoint(app, s, { method: 'GET', url: '/vacancies/review-queue', access: admin, handler: (ctx) => getVacancyReviewQueue(ctx) })
  endpoint(app, s, { method: 'GET', url: `/vacancies/${int()}`, access: [Roles.Industry, Roles.Admin], handler: (ctx, req) => getVacancy(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: '/vacancies', access: partner, status: 201,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createVacancy(ctx, b.done(readVacancy(b))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/vacancies/${int()}`, access: partner, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateVacancy(ctx, idOf(req.params), b.done(readVacancy(b))) },
  })
  endpoint(app, s, {
    method: 'POST', url: `/vacancies/${int()}/review`, access: admin, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return reviewVacancy(ctx, b.done(readReview(idOf(req.params), b))) },
  })
}
