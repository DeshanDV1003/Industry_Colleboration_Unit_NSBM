import { PrismaClient } from '@prisma/client'
import { currentActor } from '../requestScope.js'

/** Entities whose creation and modification are stamped automatically (CreatedAt/By, UpdatedAt/By). */
const AuditableModels = new Set([
  'Company', 'Administrator', 'Lecturer', 'IndustryPartner', 'Registrar', 'Student', 'CvProfile', 'SkillBadge', 'PlannerItem',
  'BaselineAttempt', 'MentorQuestion', 'AiInterviewSession', 'IndustryTask', 'Vacancy', 'InternshipApplication', 'CalendarEvent',
  'IndustryEvent', 'Venue', 'VenueBooking',
])

type Data = Record<string, unknown>

const stampCreate = (data: Data, now: Date, actor: string): Data => ({ ...data, createdAt: data.createdAt ?? now, createdBy: data.createdBy ?? actor })
const stampUpdate = (data: Data, now: Date, actor: string): Data => ({ ...data, updatedAt: now, updatedBy: actor })

/** onQuery receives every query's duration in milliseconds (for performance monitoring). */
export function createPrismaClient(databaseUrl: string, onQuery?: (ms: number) => void) {
  const base = new PrismaClient({ datasourceUrl: databaseUrl })
  const timed = base.$extends({
    name: 'query-timing',
    query: {
      async $allOperations({ args, query }) {
        if (!onQuery) return query(args)
        const started = performance.now()
        try {
          return await query(args)
        } finally {
          onQuery(performance.now() - started)
        }
      },
    },
  })
  return timed.$extends({
    name: 'auditable-stamps',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!AuditableModels.has(model)) return query(args)
          const now = new Date()
          const actor = currentActor()
          const a = args as { data?: Data | Data[]; create?: Data; update?: Data }
          switch (operation) {
            case 'create':
              if (a.data && !Array.isArray(a.data)) a.data = stampCreate(a.data, now, actor)
              break
            case 'createMany':
            case 'createManyAndReturn':
              if (Array.isArray(a.data)) a.data = a.data.map((d) => stampCreate(d, now, actor))
              else if (a.data) a.data = stampCreate(a.data, now, actor)
              break
            case 'update':
            case 'updateMany':
            case 'updateManyAndReturn':
              if (a.data && !Array.isArray(a.data)) a.data = stampUpdate(a.data, now, actor)
              break
            case 'upsert':
              if (a.create) a.create = stampCreate(a.create, now, actor)
              if (a.update) a.update = stampUpdate(a.update, now, actor)
              break
          }
          return query(args)
        },
      },
    },
  })
}

export type AppPrismaClient = ReturnType<typeof createPrismaClient>
