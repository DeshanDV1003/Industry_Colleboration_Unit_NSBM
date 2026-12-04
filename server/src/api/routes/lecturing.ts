import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader, QueryReader } from '../http/binding.js'
import { getStudentDirectory } from '../../application/features/lecturing/getStudentDirectory.js'
import { getStudentInsights } from '../../application/features/lecturing/getStudentInsights.js'
import { getAssignableTasks } from '../../application/features/lecturing/getAssignableTasks.js'
import { addSupportNote } from '../../application/features/lecturing/addSupportNote.js'
import { assignTask } from '../../application/features/lecturing/assignTask.js'
import { getStudentInterviewReport } from '../../application/features/interviews/getStudentInterviewReport.js'

/** Lecturers monitoring and supporting students. */
export function lecturingRoutes(app: FastifyInstance, s: AppServices): void {
  const access = [Roles.Lecturer]
  endpoint(app, s, {
    method: 'GET', url: '/lecturer/students', access,
    handler: (ctx, req) => {
      const q = new QueryReader(req.query as Record<string, unknown>)
      return getStudentDirectory(ctx, q.done({ search: q.str('search'), needsFollowUpOnly: q.bool('needsFollowUp') ?? false }))
    },
  })
  endpoint(app, s, { method: 'GET', url: `/lecturer/students/${int()}`, access, handler: (ctx, req) => getStudentInsights(ctx, idOf(req.params)) })
  endpoint(app, s, { method: 'GET', url: `/lecturer/students/${int()}/interview-report`, access, handler: (ctx, req) => getStudentInterviewReport(ctx, idOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: `/lecturer/students/${int()}/notes`, access,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return addSupportNote(ctx, b.done({ studentId: idOf(req.params), text: b.str('text') }))
    },
  })
  endpoint(app, s, {
    method: 'POST', url: `/lecturer/students/${int()}/assignments`, access,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return assignTask(ctx, b.done({ studentId: idOf(req.params), taskId: b.int('taskId'), note: b.str('note') }))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/lecturer/assignable-tasks', access, handler: (ctx) => getAssignableTasks(ctx) })
}
