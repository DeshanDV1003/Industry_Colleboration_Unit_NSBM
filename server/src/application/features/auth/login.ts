import { AuthenticationFailedError } from '../../common/errors.js'
import type { AppContext } from '../../common/interfaces.js'
import { validator } from '../../common/validation.js'
import { authResponse, type AuthResponseDto } from './authDtos.js'

export interface LoginCommand {
  email: string | null
  password: string | null
}

const validate = validator<LoginCommand>((r) => {
  r.rule('Email', (x) => x.email).notEmpty().emailAddress()
  r.rule('Password', (x) => x.password).notEmpty()
})

export async function login(ctx: AppContext, command: LoginCommand): Promise<AuthResponseDto> {
  await validate(command)
  const user = await ctx.identity.authenticate(command.email!.trim(), command.password!)
  if (!user) throw new AuthenticationFailedError()
  return authResponse(user, await ctx.tokens.createToken(user))
}
