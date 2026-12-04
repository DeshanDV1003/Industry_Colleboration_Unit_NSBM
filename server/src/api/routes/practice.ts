import type { FastifyInstance } from 'fastify'
import { LearningStage, WorkSituation } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { getTaskLibrary } from '../../application/features/practice/getTaskLibrary.js'
import { getTaskWorkbench } from '../../application/features/practice/getTaskWorkbench.js'
import { submitTaskAttempt } from '../../application/features/practice/submitTaskAttempt.js'
import { getKnowledgeCheck } from '../../application/features/practice/getKnowledgeCheck.js'
import { submitKnowledgeCheck } from '../../application/features/practice/submitKnowledgeCheck.js'

/** Students practising approved industry tasks. */
export function practiceRoutes(app: FastifyInstance, s: AppServices): void {
  const student = [Roles.Student]
  endpoint(app, s, {
    method: 'GET', url: '/practice/tasks', access: student,
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      return getTaskLibrary(ctx, q.done({ careerPathId: q.int('careerPathId'), level: q.enum('level', LearningStage), situation: q.enum('situation', WorkSituation), search: q.str('search') }))
    },
  })
  endpoint(app, s, { method: 'GET', url: `/practice/tasks/${int()}`, access: student, handler: (ctx, req) => getTaskWorkbench(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: `/practice/tasks/${int()}/attempts`, access: student,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return submitTaskAttempt(ctx, b.done({ taskId: idOf(req.params), code: b.str('code') })) },
  })
  endpoint(app, s, { method: 'GET', url: `/practice/tasks/${int()}/knowledge-check`, access: student, handler: (ctx, req) => getKnowledgeCheck(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'PUT', url: `/practice/tasks/${int()}/knowledge-check`, access: student, status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return submitKnowledgeCheck(ctx, b.done({ taskId: idOf(req.params), answers: b.objects('answers', (a) => ({ questionId: a.int('questionId'), text: a.str('text') })) }))
    },
  })
}
