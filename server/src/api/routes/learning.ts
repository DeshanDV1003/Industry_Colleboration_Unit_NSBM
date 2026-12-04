import type { FastifyInstance } from 'fastify'
import { AnnouncementAudience, SprintItemStatus } from '../../domain/enums.js'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { idOf, int, JsonReader } from '../http/binding.js'
import { getAnnouncements } from '../../application/features/announcements/getAnnouncements.js'
import { sendAnnouncement } from '../../application/features/announcements/sendAnnouncement.js'
import { getSprintBoard } from '../../application/features/teamSimulation/getSprintBoard.js'
import { moveSprintItem } from '../../application/features/teamSimulation/moveSprintItem.js'
import { getAttemptsForReview } from '../../application/features/taskReviews/getAttemptsForReview.js'
import { reviewTaskAttempt } from '../../application/features/taskReviews/reviewTaskAttempt.js'
import { getMyRoadmap } from '../../application/features/roadmap/getMyRoadmap.js'
import { setRoadmapStepCompletion } from '../../application/features/roadmap/setRoadmapStepCompletion.js'

/** Announcements, the sprint simulation, partner reviews of task attempts and the student roadmap. */
export function learningRoutes(app: FastifyInstance, s: AppServices): void {
  const admin = [Roles.Admin]
  const student = [Roles.Student]
  endpoint(app, s, { method: 'GET', url: '/announcements', access: admin, handler: (ctx) => getAnnouncements(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/announcements', access: admin,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return sendAnnouncement(ctx, b.done({ audience: b.enum('audience', AnnouncementAudience), title: b.str('title'), message: b.str('message') }))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/me/sprint', access: student, handler: (ctx) => getSprintBoard(ctx) })
  endpoint(app, s, {
    method: 'PUT', url: `/me/sprint/items/${int()}`, access: student, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return moveSprintItem(ctx, b.done({ workItemId: idOf(req.params), status: b.enum('status', SprintItemStatus) })) },
  })
  endpoint(app, s, { method: 'GET', url: '/task-reviews/attempts', access: [Roles.Industry], handler: (ctx) => getAttemptsForReview(ctx) })
  endpoint(app, s, {
    method: 'POST', url: `/task-reviews/attempts/${int('attemptId')}`, access: [Roles.Industry], status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return reviewTaskAttempt(ctx, b.done({ attemptId: idOf(req.params, 'attemptId'), comment: b.str('comment'), improvements: b.str('improvements') }))
    },
  })
  endpoint(app, s, { method: 'GET', url: '/me/roadmap', access: student, handler: (ctx) => getMyRoadmap(ctx) })
  endpoint(app, s, {
    method: 'PUT', url: `/me/roadmap/steps/${int('stepId')}/completion`, access: student, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return setRoadmapStepCompletion(ctx, b.done({ stepId: idOf(req.params, 'stepId'), completed: b.bool('completed') })) },
  })
}
