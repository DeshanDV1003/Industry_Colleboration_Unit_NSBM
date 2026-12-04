import type { Prisma } from '@prisma/client'
import type { AuditCategory, AiTurnSpeaker, InterviewStage } from '../../domain/enums.js'
import type { ReportFile, ReportTable } from './reports/reportTable.js'
import type { EmailMessage } from './email/emailTemplates.js'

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
  /** Verifies credentials; returns null when they are invalid or the account is inactive. */
  authenticate(email: string, password: string): Promise<AuthenticatedUser | null>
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

export interface AccessToken {
  value: string
  expiresAt: Date
}

export interface TokenService {
  createToken(user: AuthenticatedUser): Promise<AccessToken>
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
  readonly audit: AuditTrail
  readonly identity: IdentityService
  readonly tokens: TokenService
  readonly ai: AiInterviewer
  readonly emailSender: EmailSender
  readonly emailLinks: EmailLinks
  readonly passwordResetMailer: PasswordResetMailer
  readonly reports: ReportFileWriter
  readonly demo: DemoDataService
}
