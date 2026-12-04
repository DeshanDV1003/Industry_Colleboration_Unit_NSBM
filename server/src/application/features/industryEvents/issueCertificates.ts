import { EventRegistrationRules } from '../../../domain/entities/eventRegistration.js'
import { IndustryEventRules } from '../../../domain/entities/industryEvent.js'
import { ShareCodeRules } from '../../../domain/rules/shareCodeRules.js'
import { dateOnlyOf } from '../../../shared/dates.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentPartner } from '../../common/currentProfile.js'
import { BusinessRuleError, ForbiddenError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify } from '../../common/notifications.js'
import { loadEventAggregate } from './industryEventQueries.js'

/**
 * After the event ends, gives every attendee who has no certificate yet a verifiable participation
 * certificate. Returns how many were issued; running it again only covers newly marked attendees.
 */
export async function issueCertificates(ctx: AppContext, eventId: number): Promise<{ issued: number }> {
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const event = await loadEventAggregate(db, eventId)
  if (event.companyId !== partner.companyId) throw new ForbiddenError('This event belongs to another company.')
  const now = ctx.clock.utcNow()
  if (!IndustryEventRules.hasEnded(event, dateOnlyOf(now))) throw new BusinessRuleError('Certificates can be issued after the event has ended.')
  const issuedTo: number[] = []
  for (const registration of event.registrations) {
    if (!EventRegistrationRules.canIssueCertificate(registration)) continue
    await db.eventRegistration.update({ where: { id: registration.id }, data: { certificateCode: ShareCodeRules.newCertificateCode(), certificateIssuedAt: now } })
    issuedTo.push(registration.studentId)
  }
  if (issuedTo.length === 0) throw new BusinessRuleError('No attendees are waiting for a certificate. Mark attendance first.')
  const userIds = (await db.student.findMany({ where: { id: { in: issuedTo } }, select: { userId: true } })).map((s) => s.userId)
  await notify(db, userIds, 'CertificateIssued', `Certificate issued: ${event.title}`,
    'Your participation certificate is ready to view and share.', NotificationLinks.Certificates, now)
  await ctx.audit.record('Applications', AuditActions.CertificatesIssued,
    `Issued ${issuedTo.length} certificate${issuedTo.length === 1 ? '' : 's'} for "${event.title}"`, 'IndustryEvent', String(event.id))
  return { issued: issuedTo.length }
}
