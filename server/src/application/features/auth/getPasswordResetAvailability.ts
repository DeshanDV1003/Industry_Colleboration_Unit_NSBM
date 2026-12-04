import type { AppContext } from '../../common/interfaces.js'
import type { PasswordResetAvailabilityDto } from './authDtos.js'

/** Whether this server can e-mail reset links, so the sign-in page can offer it or point to the Unit instead. */
export async function getPasswordResetAvailability(ctx: AppContext): Promise<PasswordResetAvailabilityDto> {
  return { available: ctx.passwordResetMailer.isAvailable, linkValidMinutes: ctx.passwordResetMailer.linkValidMinutes }
}
