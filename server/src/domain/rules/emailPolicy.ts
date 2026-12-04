import type { NotificationKind } from '../enums.js'

/**
 * Broadcasts sent to a whole audience (a new calendar event, a newly approved partner event) stay in the app;
 * they would flood inboxes. They are listed in the weekly digest instead.
 */
const InAppOnly: ReadonlySet<NotificationKind> = new Set<NotificationKind>(['CalendarEvent', 'IndustryEvent'])

/** Which notifications also go out by e-mail. */
export const EmailPolicy = {
  /** Account security alerts reach the person even if they turned e-mails off. */
  isSecurityAlert: (kind: NotificationKind) => kind === 'AccountSecurity',
  shouldEmail: (kind: NotificationKind, personWantsEmails: boolean) =>
    kind === 'AccountSecurity' || (personWantsEmails && !InAppOnly.has(kind)),
}
