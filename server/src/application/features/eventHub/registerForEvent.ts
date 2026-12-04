import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { currentStudent } from '../../common/currentProfile.js'
import type { AppContext } from '../../common/interfaces.js'
import { loadApprovedEvent } from './eventHubMapping.js'

/** Takes a place at an open event, while places remain. */
export async function registerForEvent(ctx: AppContext, eventId: number): Promise<void> {
  const student = await currentStudent(ctx.db, ctx.user)
  const event = await loadApprovedEvent(ctx.db, eventId)
  const now = ctx.clock.utcNow()
  IndustryEventRules.ensureCanRegister(event, event.registrations, student.id, now)
  await ctx.db.eventRegistration.create({ data: { eventId, studentId: student.id, registeredAt: now } })
}
