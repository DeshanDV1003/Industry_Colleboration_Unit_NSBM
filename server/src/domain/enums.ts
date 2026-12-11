/**
 * Domain enumerations. Each is stored and sent over the API by name ("Approved", "InterviewInvited"). Clients may
 * also send the number (1 for the first name, 2 for the second, ...), as the former API accepted.
 */
export interface EnumDefinition<T extends string> {
  readonly name: string
  readonly values: readonly T[]
  /** Accepts a name (any case) or the 1-based number; returns undefined for anything else. */
  parse(value: unknown): T | undefined
  /** The 1-based number of a name, as the former API stored it. */
  numberOf(value: T): number
}

export function defineEnum<const T extends string>(name: string, values: readonly T[]): EnumDefinition<T> {
  return {
    name,
    values,
    parse(value: unknown): T | undefined {
      if (typeof value === 'number' && Number.isInteger(value)) return values[value - 1]
      if (typeof value !== 'string') return undefined
      const trimmed = value.trim()
      if (/^\d+$/.test(trimmed)) return values[Number(trimmed) - 1]
      return values.find((v) => v.toLowerCase() === trimmed.toLowerCase())
    },
    numberOf: (value: T) => values.indexOf(value) + 1,
  }
}

export const AiInterviewStatus = defineEnum('AiInterviewStatus', ['InProgress', 'Completed'])
export type AiInterviewStatus = (typeof AiInterviewStatus.values)[number]

export const AiTurnSpeaker = defineEnum('AiTurnSpeaker', ['Interviewer', 'Student'])
export type AiTurnSpeaker = (typeof AiTurnSpeaker.values)[number]

/** Who an admin announcement is sent to. Staff means lecturers, the registrar and Unit admins. */
export const AnnouncementAudience = defineEnum('AnnouncementAudience', ['Everyone', 'Students', 'Lecturers', 'Partners', 'Staff'])
export type AnnouncementAudience = (typeof AnnouncementAudience.values)[number]

/** How an answer was entered. Voice answers are transcribed by the browser; no audio is stored. */
export const AnswerInputMode = defineEnum('AnswerInputMode', ['Typed', 'Voice'])
export type AnswerInputMode = (typeof AnswerInputMode.values)[number]

/** Where a practice internship application stands. Every change is made by a person at the company. */
export const ApplicationStatus = defineEnum('ApplicationStatus', ['Submitted', 'UnderReview', 'Shortlisted', 'InterviewInvited', 'NotSelected'])
export type ApplicationStatus = (typeof ApplicationStatus.values)[number]

/** The area of the platform an audited action belongs to. */
export const AuditCategory = defineEnum('AuditCategory', ['Accounts', 'Moderation', 'Halls', 'Communication', 'Applications', 'Platform', 'Security', 'Activity'])
export type AuditCategory = (typeof AuditCategory.values)[number]

/** Who a Unit calendar event is meant for. The Unit admin always sees every event. */
export const CalendarAudience = defineEnum('CalendarAudience', ['Everyone', 'Students', 'Lecturers', 'Partners'])
export type CalendarAudience = (typeof CalendarAudience.values)[number]

/** What kind of Industry Collaboration Unit activity a calendar event is. */
export const CalendarEventType = defineEnum('CalendarEventType', [
  'Programme', 'Workshop', 'IndustryTalk', 'Hackathon', 'TaskRelease', 'CareerPlanMilestone', 'InterviewDrive', 'ApplicationWindow', 'CareerFair',
])
export type CalendarEventType = (typeof CalendarEventType.values)[number]

/** The kind of partner-hosted event. */
export const EventFormat = defineEnum('EventFormat', ['TechTalk', 'Workshop', 'Challenge', 'Hackathon'])
export type EventFormat = (typeof EventFormat.values)[number]

/** Interview practice runs in two stages: soft skills first, then technical questions. */
export const InterviewStage = defineEnum('InterviewStage', ['SoftSkills', 'Technical'])
export type InterviewStage = (typeof InterviewStage.values)[number]

export const LearningStage = defineEnum('LearningStage', ['Beginner', 'Intermediate', 'Advanced'])
export type LearningStage = (typeof LearningStage.values)[number]

/** Review state of partner-submitted content. Only approved content reaches students. */
export const ModerationStatus = defineEnum('ModerationStatus', ['Pending', 'Approved', 'Rejected'])
export type ModerationStatus = (typeof ModerationStatus.values)[number]

/** What happened, so the web app can choose an icon and the user can filter. */
export const NotificationKind = defineEnum('NotificationKind', [
  'ApplicationUpdate', 'MentorReply', 'TaskReview', 'LecturerNote', 'TaskAssigned', 'ContentReviewed', 'ContentSubmitted',
  'CalendarEvent', 'IndustryEvent', 'CertificateIssued', 'BadgeRequested', 'BadgeReviewed', 'PartnerEnquiry', 'HallAssigned',
  'HallBookingCancelled', 'Announcement', 'HallNeeded', 'Welcome', 'AccountSecurity',
])
export type NotificationKind = (typeof NotificationKind.values)[number]

/** What a prospective partner company would like to do with the Unit. */
export const PartnerInterest = defineEnum('PartnerInterest', ['IndustryTasks', 'Internships', 'Events', 'Mentoring', 'Other'])
export type PartnerInterest = (typeof PartnerInterest.values)[number]

export const PlannerItemKind = defineEnum('PlannerItemKind', ['Goal', 'Task', 'Deadline'])
export type PlannerItemKind = (typeof PlannerItemKind.values)[number]

/** How far a student is through their career-path roadmap. A progress marker, not a measure of ability. */
export const ProgressLevel = defineEnum('ProgressLevel', ['Explorer', 'Builder', 'Practitioner', 'Advanced', 'RoadmapComplete'])
export type ProgressLevel = (typeof ProgressLevel.values)[number]

export const SkillCategory = defineEnum('SkillCategory', ['Programming', 'Testing', 'Infrastructure', 'Professional'])
export type SkillCategory = (typeof SkillCategory.values)[number]

/** What the platform can show about a student and one skill. Practice is a signal, never proof. */
export const SkillEvidence = defineEnum('SkillEvidence', ['Missing', 'ListedOnly', 'PracticeSignal'])
export type SkillEvidence = (typeof SkillEvidence.values)[number]

/** How central a skill is to a career path. */
export const SkillImportance = defineEnum('SkillImportance', ['Core', 'Supporting'])
export type SkillImportance = (typeof SkillImportance.values)[number]

/** A practice signal for one skill. An indication only, never a certified measure of ability. */
export const SkillSignal = defineEnum('SkillSignal', ['NeedsPractice', 'Developing', 'Strong'])
export type SkillSignal = (typeof SkillSignal.values)[number]

export const SprintItemStatus = defineEnum('SprintItemStatus', ['ToDo', 'InProgress', 'InReview', 'Done'])
export type SprintItemStatus = (typeof SprintItemStatus.values)[number]

/** An example early-support flag: a prompt for a lecturer to reach out, never a judgement of the student. */
export const SupportSignal = defineEnum('SupportSignal', ['NoCareerPath', 'NoPracticeYet', 'Inactive', 'LowBaseline', 'StrugglingWithTask'])
export type SupportSignal = (typeof SupportSignal.values)[number]

/** A lecture for a student cohort, a partner event or a Unit calendar event. */
export const VenueBookingPurpose = defineEnum('VenueBookingPurpose', ['Lecture', 'IndustryEvent', 'UnitEvent'])
export type VenueBookingPurpose = (typeof VenueBookingPurpose.values)[number]

export const VenueType = defineEnum('VenueType', ['LectureHall', 'ComputerLab', 'Auditorium', 'EventHall'])
export type VenueType = (typeof VenueType.values)[number]

export const WorkMode = defineEnum('WorkMode', ['OnSite', 'Hybrid', 'Remote'])
export type WorkMode = (typeof WorkMode.values)[number]

/** The kind of real workplace situation an industry task simulates. */
export const WorkSituation = defineEnum('WorkSituation', ['BugFix', 'Feature', 'Testing', 'CodeReview', 'Deployment', 'Troubleshooting'])
export type WorkSituation = (typeof WorkSituation.values)[number]

/** An administrator's decision on partner-submitted content. */
export const ReviewDecision = defineEnum('ReviewDecision', ['Approve', 'Reject'])
export type ReviewDecision = (typeof ReviewDecision.values)[number]
