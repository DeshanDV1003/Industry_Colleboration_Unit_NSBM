/**
 * Web routes stored on notifications. Notifications are persisted messages, so they carry the page to open;
 * keeping every route here means a route change is a one-file edit.
 */
export const NotificationLinks = {
  Applications: '/applications',
  MentorCenter: '/mentor-center',
  Portfolio: '/portfolio',
  Calendar: '/calendar',
  PartnerTasks: '/industry',
  PartnerVacancies: '/industry-hub',
  TaskApprovals: '/admin',
  VacancyApprovals: '/admin-vacancies',
  EventApprovals: '/admin-events',
  PartnerEvents: '/industry-events',
  Certificates: '/certificates',
  Achievements: '/achievements',
  BadgeReviews: '/badge-reviews',
  PartnerEnquiries: '/partner-enquiries',
  HallBookings: '/hall-bookings',
  Notifications: '/notifications',
  Dashboard: '/dashboard',
  MySettings: '/my-settings',
  task: (taskId: number) => `/tasks/${taskId}`,
  event: (eventId: number) => `/events/${eventId}`,
} as const
