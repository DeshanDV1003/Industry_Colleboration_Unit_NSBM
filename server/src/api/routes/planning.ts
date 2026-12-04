import type { FastifyInstance } from 'fastify'
import { PlannerItemKind } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import type { PlannerItemInput } from '../../application/features/planner/plannerItems.js'
import { getMyPlanner } from '../../application/features/planner/getMyPlanner.js'
import { addPlannerItem } from '../../application/features/planner/addPlannerItem.js'
import { updatePlannerItem } from '../../application/features/planner/updatePlannerItem.js'
import { setPlannerItemDone } from '../../application/features/planner/setPlannerItemDone.js'
import { deletePlannerItem } from '../../application/features/planner/deletePlannerItem.js'
import { getMyMentorQuestions } from '../../application/features/mentoring/getMyMentorQuestions.js'
import { askMentor } from '../../application/features/mentoring/askMentor.js'
import { getMentorQueue } from '../../application/features/mentoring/getMentorQueue.js'
import { replyToMentorQuestion } from '../../application/features/mentoring/replyToMentorQuestion.js'

const readItem = (b: JsonReader): PlannerItemInput => ({ kind: b.enum('kind', PlannerItemKind), title: b.str('title'), notes: b.str('notes'), dueDate: b.date('dueDate') })

/** The student planner and the mentor questions. */
export function planningRoutes(app: FastifyInstance, s: AppServices): void {
  const student = [Roles.Student]
  const partner = [Roles.Industry]
  endpoint(app, s, { method: 'GET', url: '/me/planner', access: student, handler: (ctx) => getMyPlanner(ctx) })
  endpoint(app, s, { method: 'POST', url: '/me/planner', access: student, handler: (ctx, req) => { const b = JsonReader.body(req.body); return addPlannerItem(ctx, b.done(readItem(b))) } })
  endpoint(app, s, {
    method: 'PUT', url: `/me/planner/${int()}`, access: student, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return updatePlannerItem(ctx, idOf(req.params), b.done(readItem(b))) },
  })
  endpoint(app, s, {
    method: 'PUT', url: `/me/planner/${int()}/done`, access: student, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return setPlannerItemDone(ctx, idOf(req.params), b.done(b.bool('done'))) },
  })
  endpoint(app, s, { method: 'DELETE', url: `/me/planner/${int()}`, access: student, status: 204, handler: (ctx, req) => deletePlannerItem(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'GET', url: '/mentoring/mine', access: student, handler: (ctx) => getMyMentorQuestions(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/mentoring/questions', access: student,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return askMentor(ctx, b.done({ title: b.str('title'), body: b.str('body') })) },
  })
  endpoint(app, s, { method: 'GET', url: '/mentoring/queue', access: partner, handler: (ctx) => getMentorQueue(ctx) })
  endpoint(app, s, {
    method: 'POST', url: `/mentoring/questions/${int()}/reply`, access: partner, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return replyToMentorQuestion(ctx, b.done({ questionId: idOf(req.params), reply: b.str('reply') })) },
  })
}
