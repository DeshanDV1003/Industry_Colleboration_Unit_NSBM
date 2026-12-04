import type { FastifyInstance } from 'fastify'
import { LearningStage, WorkSituation } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { readReview } from '../http/reviewBody.js'
import type { IndustryTaskInput } from '../../application/features/industryTasks/industryTaskDtos.js'
import { getCompanyTasks } from '../../application/features/industryTasks/getCompanyTasks.js'
import { getTaskReviewQueue } from '../../application/features/industryTasks/getTaskReviewQueue.js'
import { getIndustryTask } from '../../application/features/industryTasks/getIndustryTask.js'
import { createIndustryTask } from '../../application/features/industryTasks/createIndustryTask.js'
import { updateIndustryTask } from '../../application/features/industryTasks/updateIndustryTask.js'
import { reviewIndustryTask } from '../../application/features/industryTasks/reviewIndustryTask.js'

const readTask = (b: JsonReader): IndustryTaskInput => ({
  title: b.str('title'), summary: b.str('summary'), instructions: b.str('instructions'), careerPathId: b.int('careerPathId'),
  level: b.enum('level', LearningStage), situation: b.enum('situation', WorkSituation), estimatedMinutes: b.int('estimatedMinutes'),
  starterLanguage: b.str('starterLanguage'), starterCode: b.str('starterCode'), skillIds: b.ints('skillIds'),
  checks: b.objects('checks', (c) => ({ description: c.str('description'), pattern: c.str('pattern'), shouldMatch: c.bool('shouldMatch'), hint: c.str('hint') })),
  knowledgeQuestions: b.strings('knowledgeQuestions'),
})

/** Authoring (industry partners) and moderation (Unit admins) of industry tasks. */
export function industryTaskRoutes(app: FastifyInstance, s: AppServices): void {
  const partner = [Roles.Industry]
  const admin = [Roles.Admin]
  endpoint(app, s, { method: 'GET', url: '/industry-tasks/mine', access: partner, handler: (ctx) => getCompanyTasks(ctx) })
  endpoint(app, s, { method: 'GET', url: '/industry-tasks/review-queue', access: admin, handler: (ctx) => getTaskReviewQueue(ctx) })
  endpoint(app, s, { method: 'GET', url: `/industry-tasks/${int()}`, access: [Roles.Industry, Roles.Admin], handler: (ctx, req) => getIndustryTask(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: '/industry-tasks', access: partner, status: 201,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return createIndustryTask(ctx, b.done(readTask(b))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/industry-tasks/${int()}`, access: partner, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updateIndustryTask(ctx, idOf(req.params), b.done(readTask(b))) },
  })
  endpoint(app, s, {
    method: 'POST', url: `/industry-tasks/${int()}/review`, access: admin, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return reviewIndustryTask(ctx, b.done(readReview(idOf(req.params), b))) },
  })
}
