import type { ReviewDecision } from '../../domain/enums.js'

/** Every audited action code, in one place so filters and exports stay consistent. */
export const AuditActions = {
  UserCreated: 'user.created',
  UserUpdated: 'user.updated',
  UserDeactivated: 'user.deactivated',
  UserReactivated: 'user.reactivated',
  PasswordReset: 'user.password-reset',
  PasswordChanged: 'user.password-changed',
  PasswordResetByLink: 'user.password-reset-by-link',
  StudentsImported: 'user.students-imported',
  TaskReviewed: 'task.reviewed',
  VacancyReviewed: 'vacancy.reviewed',
  EventReviewed: 'event.reviewed',
  BadgeReviewed: 'badge.reviewed',
  VenueCreated: 'venue.created',
  VenueUpdated: 'venue.updated',
  HallAllocated: 'hall.allocated',
  HallCancelled: 'hall.cancelled',
  AnnouncementSent: 'announcement.sent',
  CalendarEventCreated: 'calendar.created',
  CalendarEventUpdated: 'calendar.updated',
  CalendarEventDeleted: 'calendar.deleted',
  ApplicationStatusChanged: 'application.status-changed',
  CertificatesIssued: 'event.certificates-issued',
  DemoReset: 'platform.demo-reset',
  EnquiryHandled: 'platform.enquiry-handled',
  AdminProfileUpdated: 'platform.admin-profile-updated',
  /** "Approved" or "Returned for changes", for review summaries. */
  verdict: (decision: ReviewDecision) => (decision === 'Approve' ? 'Approved' : 'Returned for changes'),
} as const
