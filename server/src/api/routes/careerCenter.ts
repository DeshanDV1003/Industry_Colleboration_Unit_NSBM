import type { FastifyInstance } from 'fastify'
import { WorkMode } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { searchVacancies } from '../../application/features/careerCenter/searchVacancies.js'
import { applyToVacancy } from '../../application/features/careerCenter/applyToVacancy.js'
import { getMyApplications } from '../../application/features/careerCenter/getMyApplications.js'
import { getBaseline } from '../../application/features/baseline/getBaseline.js'
import { submitBaseline } from '../../application/features/baseline/submitBaseline.js'

/** Vacancy search and applications for students, and the skills baseline. */
export function careerCenterRoutes(app: FastifyInstance, s: AppServices): void {
  const student = [Roles.Student]
  endpoint(app, s, {
    method: 'GET', url: '/career-center/vacancies', access: student,
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      return searchVacancies(ctx, q.done({ careerPathId: q.int('careerPathId'), workMode: q.enum('workMode', WorkMode), search: q.str('search') }))
    },
  })
  endpoint(app, s, {
    method: 'POST', url: `/career-center/vacancies/${int()}/applications`, access: student, status: 201,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return applyToVacancy(ctx, b.done({ vacancyId: idOf(req.params), coverNote: b.str('coverNote') })) },
  })
  endpoint(app, s, { method: 'GET', url: '/career-center/applications', access: student, handler: (ctx) => getMyApplications(ctx) })
  endpoint(app, s, { method: 'GET', url: '/me/baseline', access: student, handler: (ctx) => getBaseline(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/me/baseline/attempts', access: student,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return submitBaseline(ctx, b.done(b.objects('answers', (a) => ({ questionId: a.int('questionId'), optionId: a.int('optionId') }))))
    },
  })
}
