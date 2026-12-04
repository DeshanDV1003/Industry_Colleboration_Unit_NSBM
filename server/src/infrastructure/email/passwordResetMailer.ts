import type { EmailSender, PasswordResetMailer, PasswordResetTicket } from '../../application/common/interfaces.js'
import { EmailTemplates } from '../../application/common/email/emailTemplates.js'
import type { Logger } from '../logger.js'

const QueueLimit = 1000

/**
 * Queues reset links and sends them in the background. The token travels only in memory and in the e-mail; it is
 * never written to the database or logged.
 */
export class BackgroundPasswordResetMailer implements PasswordResetMailer {
  private readonly queue: PasswordResetTicket[] = []
  private draining = false

  constructor(private readonly sender: EmailSender, private readonly appBaseUrl: string, readonly linkValidMinutes: number, private readonly logger: Logger) {}

  get isAvailable(): boolean {
    return this.sender.isEnabled && this.appBaseUrl.trim().length > 0
  }

  enqueue(ticket: PasswordResetTicket): void {
    if (this.queue.length >= QueueLimit) this.queue.shift()
    this.queue.push(ticket)
    if (!this.draining) setImmediate(() => void this.drain())
  }

  private async drain(): Promise<void> {
    this.draining = true
    try {
      for (let ticket = this.queue.shift(); ticket; ticket = this.queue.shift()) {
        const url = `${this.appBaseUrl.replace(/\/+$/, '')}/reset-password?email=${encodeURIComponent(ticket.email)}&token=${ticket.token}`
        try {
          await this.sender.send(EmailTemplates.passwordReset(ticket.email, ticket.fullName, url, this.linkValidMinutes))
        } catch (error) {
          // The person can simply ask again; the token is not kept for a retry.
          this.logger.warn({ err: error, userId: ticket.userId }, 'The password-reset e-mail could not be sent.')
        }
      }
    } finally {
      this.draining = false
    }
  }
}
