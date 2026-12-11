import type { Prisma } from '@prisma/client'
import type { AuditCategory, AiTurnSpeaker, InterviewStage } from '../../domain/enums.js'
import type { ReportFile, ReportTable } from './reports/reportTable.js'
import type { EmailMessage } from './email/emailTemplates.js'
import type { PerformanceMonitor } from './monitoring.js'

/**
 * The ports the use cases depend on. Infrastructure implements them; a use case never imports a concrete
 * database, mail, AI or spreadsheet library.
 */

/** The database, or the open transaction of the current request. Writes commit together with the request. */
export type Db = Prisma.TransactionClient

/** The account making the current request. */
export interface CurrentUser {
  readonly userId: string | null
  readonly role: string | null
  /** The public id of the session the request came in on (null when signed out). */
  readonly sessionId?: string | null
}

/** Where the current request came from, for audit entries and session records. */
export interface RequestInfo {
  readonly ipAddress: string | null
  readonly userAgent: string | null
  readonly requestId: string | null
}

export interface Clock {
  utcNow(): Date
}

/**
 * Records what the signed-in person did. An entry joins the request's transaction, so the log never claims something
 * that did not happen. Never put a password or other secret in a summary.
 */
export interface AuditTrail {
  record(category: AuditCategory, action: string, summary: string, subjectType?: string | null, subjectId?: string | null): Promise<void>
  /** For actions taken while signed out (a forgotten-password reset): the account that acted is named explicitly. */
  recordFor(actorUserId: string, category: AuditCategory, action: string, summary: string, subjectType?: string | null, subjectId?: string | null): Promise<void>
}

/** Identity facts about a signed-in account, independent of how identity is stored. */
export interface AuthenticatedUser {
  userId: string
  email: string
  fullName: string
  role: string
}

/** A sign-in account to create. The role profile is saved with it in one transaction. */
export interface NewAccount {
  role: string
  email: string
  firstName: string
  lastName: string
  password: string
}

/** The identity facts an administrator sees for an account. */
export interface AccountStatus {
  userId: string
  email: string
  role: string
  isActive: boolean
}

/** What is needed to e-mail a password-reset link. The token is URL-safe and must only ever be sent to the e-mail. */
export interface PasswordResetTicket {
  userId: string
  email: string
  fullName: string
  token: string
}

/** The role profile saved with a new account. */
export type NewProfile =
  | { kind: 'Student'; data: { studentNo: string; programme: string; batch: string; academicYear: number } }
  | { kind: 'Lecturer'; data: { staffNo: string; designation: string; department: string } }
  | { kind: 'Industry'; data: { companyId: number; jobTitle: string } }
  | { kind: 'Admin'; data: { designation: string } }
  | { kind: 'Registrar'; data: { designation: string; office: string } }

/**
 * Sign-in accounts. Methods that change an account throw ValidationError on the offending field ("Email",
 * "Password", "CurrentPassword", "NewPassword", "Token") when the identity rules reject it.
 */
export interface IdentityService {
  /**
   * Verifies credentials and applies the lockout policy: failed attempts are counted, reaching the limit locks the
   * account for a while, and a success clears the count. A locked account is refused even with the right password.
   */
  signIn(email: string, password: string): Promise<SignInOutcome>
  /** The configured demo account for a role; null when demo sign-in is unavailable. */
  findDemoAccount(role: string): Promise<AuthenticatedUser | null>
  /** An active account by id, or null. */
  findById(userId: string): Promise<AuthenticatedUser | null>
  /** Cheap check used on every authenticated request, so a deactivated account loses access at once. */
  isActive(userId: string): Promise<boolean>
  /** Creates the account with its role profile, all or nothing. Returns the new user id. */
  createAccount(account: NewAccount, profile: NewProfile): Promise<string>
  getAccountStatuses(): Promise<Map<string, AccountStatus>>
  /** Keeps the account's display name in step with its profile. */
  rename(userId: string, firstName: string, lastName: string): Promise<void>
  setActive(userId: string, isActive: boolean): Promise<void>
  /** An administrator sets a new password without knowing the old one. */
  resetPassword(userId: string, newPassword: string): Promise<void>
  /**
   * A single-use reset token for an active account, or null when there is no such account (the caller must answer
   * the same either way). The token is valid for a limited time and dies with any password change.
   */
  createPasswordReset(email: string): Promise<PasswordResetTicket | null>
  /** Sets a new password with a reset token. Returns the user id; a bad, used or expired token fails on "Token". */
  resetPasswordWithToken(email: string, token: string, newPassword: string): Promise<string>
  /** The account holder changes their own password; the current one must be right. */
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>
}

/** The result of a sign-in attempt. userId is set whenever the e-mail belongs to an account. */
export type SignInOutcome =
  | { kind: 'success'; user: AuthenticatedUser }
  | { kind: 'invalid'; userId: string | null; lockedNow: boolean; lockedUntil: Date | null }
  | { kind: 'locked'; userId: string; lockedUntil: Date }
  | { kind: 'inactive'; userId: string }

/** A new session. The token goes only into the session cookie; it is never stored or logged. */
export interface IssuedSession {
  token: string
  publicId: string
  expiresAt: Date
  idleMinutes: number
}

/** A session as its owner (or an admin) sees it. */
export interface SessionInfo {
  id: string
  createdAt: Date
  lastSeenAt: Date
  expiresAt: Date
  ipAddress: string | null
  userAgent: string | null
  current: boolean
}

/** Signed-in sessions. Revoking takes effect on the very next request from that session. */
export interface SessionStore {
  create(user: AuthenticatedUser, request: RequestInfo): Promise<IssuedSession>
  /** Active sessions of an account, most recent first. */
  listActive(userId: string, currentSessionId?: string | null): Promise<SessionInfo[]>
  /** Ends one session of the account; false when there is no such active session. */
  revoke(userId: string, sessionId: string, reason: string): Promise<boolean>
  /** Ends every session of the account (except one, when given). Returns how many ended. */
  revokeAll(userId: string, reason: string, exceptSessionId?: string | null): Promise<number>
}

/**
 * A short-lived in-process cache for reference data that many requests read and few change. Values may be up to the
 * TTL old; a change that must show at once removes the affected keys.
 */
export interface Cache {
  getOrSet<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>
  /** Removes every key that starts with the prefix ("" clears all). */
  invalidate(prefix: string): void
}

/** What the AI interviewer needs to know about the practice session. questionNumber is 1-based. */
export interface AiInterviewBrief {
  stage: InterviewStage
  targetRole: string
  focusSkills: string[]
  criteria: readonly string[]
  questionNumber: number
  totalQuestions: number
}

export interface AiTranscriptLine {
  speaker: AiTurnSpeaker
  text: string
}

export interface AiInterviewEvaluation {
  summary: string
  strengths: string[]
  improvements: string[]
  scores: { criterion: string; score: number; comment: string }[]
}

/** The AI practice interviewer. Methods throw AiServiceUnavailableError when the service is not configured or fails. */
export interface AiInterviewer {
  /** False when no API key is configured; the feature then explains this instead of failing. */
  readonly isAvailable: boolean
  nextQuestion(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<string>
  evaluate(brief: AiInterviewBrief, transcript: readonly AiTranscriptLine[]): Promise<AiInterviewEvaluation>
}

/** Delivers an e-mail: by SMTP in production, to a local folder in development, or nowhere when e-mail is off. */
export interface EmailSender {
  readonly isEnabled: boolean
  send(message: EmailMessage): Promise<void>
}

/** Where links in e-mails point: the public address of the web app. */
export interface EmailLinks {
  readonly appBaseUrl: string
}

/**
 * Sends reset links in the background. Queuing keeps the forgot-password response equally fast whether or not
 * the account exists, so the timing does not reveal who has an account.
 */
export interface PasswordResetMailer {
  readonly isAvailable: boolean
  readonly linkValidMinutes: number
  enqueue(ticket: PasswordResetTicket): void
}

/** Turns a report table into a downloadable spreadsheet. */
export interface ReportFileWriter {
  writeExcel(table: ReportTable, generatedAt: Date): Promise<ReportFile>
}

/** Demo-only maintenance of the fictional sample data. */
export interface DemoDataService {
  readonly isEnabled: boolean
  /** Removes all activity and partner content, then reloads the original demo data. Seeded accounts are kept. */
  reset(): Promise<void>
}

/** Everything a use case may use for one request. */
export interface AppContext {
  readonly db: Db
  readonly user: CurrentUser
  readonly clock: Clock
  readonly request: RequestInfo
  readonly audit: AuditTrail
  readonly identity: IdentityService
  readonly sessions: SessionStore
  readonly cache: Cache
  readonly monitor: PerformanceMonitor
  readonly ai: AiInterviewer
  readonly emailSender: EmailSender
  readonly emailLinks: EmailLinks
  readonly passwordResetMailer: PasswordResetMailer
  readonly reports: ReportFileWriter
  readonly demo: DemoDataService
}
