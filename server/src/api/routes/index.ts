import type { FastifyInstance } from 'fastify'
import type { AppServices } from '../composition.js'
import { accountRoutes } from './account.js'
import { achievementRoutes } from './achievements.js'
import { aiInterviewRoutes } from './aiInterviews.js'
import { analyticsRoutes } from './analytics.js'
import { authRoutes } from './auth.js'
import { calendarRoutes } from './calendar.js'
import { candidateRoutes } from './candidates.js'
import { careerCenterRoutes } from './careerCenter.js'
import { careerRoutes } from './careers.js'
import { eventHubRoutes } from './eventHub.js'
import { industryEventRoutes } from './industryEvents.js'
import { industryTaskRoutes } from './industryTasks.js'
import { learningRoutes } from './learning.js'
import { lecturingRoutes } from './lecturing.js'
import { notificationRoutes } from './notifications.js'
import { planningRoutes } from './planning.js'
import { practiceRoutes } from './practice.js'
import { recordRoutes } from './records.js'
import { reportRoutes } from './reports.js'
import { sessionRoutes } from './sessions.js'
import { showcaseRoutes } from './showcase.js'
import { studentRoutes } from './student.js'
import { systemRoutes } from './system.js'
import { userRoutes } from './users.js'
import { vacancyRoutes } from './vacancies.js'
import { venueRoutes } from './venues.js'

/** Every API route, grouped by area. */
export function registerRoutes(app: FastifyInstance, services: AppServices): void {
  for (const register of [
    accountRoutes,
    achievementRoutes,
    aiInterviewRoutes,
    analyticsRoutes,
    authRoutes,
    calendarRoutes,
    candidateRoutes,
    careerCenterRoutes,
    careerRoutes,
    eventHubRoutes,
    industryEventRoutes,
    industryTaskRoutes,
    learningRoutes,
    lecturingRoutes,
    notificationRoutes,
    planningRoutes,
    practiceRoutes,
    recordRoutes,
    reportRoutes,
    sessionRoutes,
    showcaseRoutes,
    studentRoutes,
    systemRoutes,
    userRoutes,
    vacancyRoutes,
    venueRoutes,
  ]) register(app, services)
}
