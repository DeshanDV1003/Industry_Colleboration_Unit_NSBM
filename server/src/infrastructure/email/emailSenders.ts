import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import nodemailer from 'nodemailer'
import type { EmailSender } from '../../application/common/interfaces.js'
import type { EmailMessage } from '../../application/common/email/emailTemplates.js'
import type { Settings } from '../../config/settings.js'

type EmailSettings = Settings['email']

const envelope = (message: EmailMessage, settings: EmailSettings) => ({
  from: { name: settings.fromName, address: settings.fromAddress },
  to: { name: message.toName, address: message.to },
  subject: message.subject,
  text: message.textBody,
  html: message.htmlBody,
})

/** Used when e-mail is off: nothing is sent and notifications stay in the app. */
export class DisabledEmailSender implements EmailSender {
  readonly isEnabled = false
  async send(): Promise<void> {}
}

/** Development: writes each e-mail as an .eml file (open it in any mail app). Nothing leaves the machine. */
export class FileEmailSender implements EmailSender {
  readonly isEnabled = true
  private readonly transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' })

  constructor(private readonly settings: EmailSettings, private readonly contentRoot: string) {}

  async send(message: EmailMessage): Promise<void> {
    const folder = path.isAbsolute(this.settings.pickupDirectory) ? this.settings.pickupDirectory : path.join(this.contentRoot, this.settings.pickupDirectory)
    await mkdir(folder, { recursive: true })
    const info = await this.transport.sendMail(envelope(message, this.settings))
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').replace(/\.(\d{3})Z$/, '-$1')
    await writeFile(path.join(folder, `${stamp}-${randomUUID().replace(/-/g, '')}.eml`), info.message as Buffer)
  }
}

/** Production: sends through the configured SMTP server (the university's mail relay or a mail service). */
export class SmtpEmailSender implements EmailSender {
  readonly isEnabled = true
  private readonly transport

  constructor(private readonly settings: EmailSettings) {
    const smtp = settings.smtp
    const security = smtp.security.toLowerCase()
    this.transport = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: security === 'sslonconnect',
      requireTLS: security === 'starttls',
      ignoreTLS: security === 'none',
      auth: smtp.username ? { user: smtp.username, pass: smtp.password } : undefined,
    })
  }

  async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail(envelope(message, this.settings))
  }
}

export function createEmailSender(settings: Settings): EmailSender {
  switch (settings.email.mode) {
    case 'Smtp': return new SmtpEmailSender(settings.email)
    case 'File': return new FileEmailSender(settings.email, settings.contentRoot)
    default: return new DisabledEmailSender()
  }
}
