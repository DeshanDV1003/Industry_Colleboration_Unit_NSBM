import { PartnerInterest } from '../../../domain/enums.js'
import type { AppContext } from '../../common/interfaces.js'
import { NotificationLinks } from '../../common/notificationLinks.js'
import { adminUserIds, notify } from '../../common/notifications.js'
import { validator } from '../../common/validation.js'

/**
 * A company asks to partner with the Unit from the public website. website is a hidden "honeypot" field people
 * never see: when a bot fills it in, the request looks successful but nothing is saved.
 */
export interface SubmitPartnerEnquiryCommand {
  organisationName: string | null; contactName: string | null; email: string | null; phone: string | null
  interest: PartnerInterest | null; message: string | null; website: string | null
}

const validate = validator<SubmitPartnerEnquiryCommand>((r) => {
  r.rule('OrganisationName', (x) => x.organisationName).notEmpty().maximumLength(150)
  r.rule('ContactName', (x) => x.contactName).notEmpty().maximumLength(120)
  r.rule('Email', (x) => x.email).notEmpty().emailAddress().maximumLength(200)
  r.rule('Phone', (x) => x.phone).maximumLength(30).matches(/^[0-9+()\-\s]*$/).withMessage('Use digits, spaces and + ( ) - only.')
  r.rule('Interest', (x) => x.interest).isInEnum(PartnerInterest)
  r.rule('Message', (x) => x.message).notEmpty().minimumLength(20).withMessage('Tell us a little more (at least 20 characters).').maximumLength(2000)
})

export async function submitPartnerEnquiry(ctx: AppContext, command: SubmitPartnerEnquiryCommand): Promise<void> {
  await validate(command)
  if (command.website?.trim()) return
  const now = ctx.clock.utcNow()
  const enquiry = await ctx.db.partnerEnquiry.create({
    data: {
      organisationName: command.organisationName!.trim(), contactName: command.contactName!.trim(), email: command.email!.trim(),
      phone: command.phone?.trim() ? command.phone.trim() : null, interest: command.interest!, message: command.message!.trim(), submittedAt: now,
    },
  })
  await notify(ctx.db, await adminUserIds(ctx.db), 'PartnerEnquiry', `Partner enquiry: ${enquiry.organisationName}`,
    `${enquiry.contactName} is interested in ${command.interest}.`, NotificationLinks.PartnerEnquiries, now)
}
