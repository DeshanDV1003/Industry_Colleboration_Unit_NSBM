import { ApplicationStatus } from '../../../domain/enums.js'
import { AuditActions } from '../../common/auditActions.js'
import { currentPartner } from '../../common/currentProfile.js'
import { ForbiddenError, NotFoundError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { notify, studentUserId } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

export interface UpdateApplicationStatusCommand { applicationId: number; status: ApplicationStatus | null }

const validate = validator<UpdateApplicationStatusCommand>((r) => {
  r.rule('ApplicationId', (x) => x.applicationId).greaterThan(0)
  r.rule('Status', (x) => x.status).isInEnum(ApplicationStatus)
    .must((s) => s !== 'Submitted').withMessage('An application cannot be moved back to Submitted.')
})

const statusText = (status: ApplicationStatus) =>
  status === 'UnderReview' ? 'Under review' : status === 'InterviewInvited' ? 'Invited to interview' : status === 'NotSelected' ? 'Not selected' : status

/** A person at the company moves an application (e.g. shortlist, invite to interview). The student sees it immediately. */
export async function updateApplicationStatus(ctx: AppContext, command: UpdateApplicationStatusCommand): Promise<void> {
  await validate(command)
  const db = ctx.db
  const partner = await currentPartner(db, ctx.user)
  const application = await db.internshipApplication.findUnique({ where: { id: command.applicationId }, include: { vacancy: true } })
  if (!application) throw NotFoundError.for('Application', command.applicationId)
  if (application.vacancy.companyId !== partner.companyId) throw new ForbiddenError("This application is for another company's vacancy.")
  const status = command.status!
  if (application.status === status) return
  const now = ctx.clock.utcNow()
  await db.internshipApplication.update({ where: { id: application.id }, data: { status, statusChangedAt: now } })
  const company = await db.company.findUniqueOrThrow({ where: { id: partner.companyId }, select: { name: true } })
  await notify(db, await studentUserId(db, application.studentId), 'ApplicationUpdate', `Application update: ${application.vacancy.title}`,
    `${company.name} moved your application to "${statusText(status)}".`, NotificationLinks.Applications, now)
  const student = await db.student.findUniqueOrThrow({ where: { id: application.studentId }, select: { firstName: true, lastName: true } })
  await ctx.audit.record('Applications', AuditActions.ApplicationStatusChanged,
    `Moved ${student.firstName} ${student.lastName}'s application for "${application.vacancy.title}" to "${statusText(status)}"`,
    'InternshipApplication', String(application.id))
}
