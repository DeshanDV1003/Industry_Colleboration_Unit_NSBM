import type { FastifyInstance } from 'fastify'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { JsonReader } from '../http/binding.js'
import { login } from '../../application/features/auth/login.js'
import { demoLogin } from '../../application/features/auth/demoLogin.js'
import { getPasswordResetAvailability } from '../../application/features/auth/getPasswordResetAvailability.js'
import { forgotPassword } from '../../application/features/auth/forgotPassword.js'
import { resetForgottenPassword } from '../../application/features/auth/resetForgottenPassword.js'
import { getCurrentUser } from '../../application/features/auth/getCurrentUser.js'
import { changePassword } from '../../application/features/auth/changePassword.js'
import { logout } from '../../application/features/auth/logout.js'
import type { SignInResult } from '../../application/features/auth/authDtos.js'
import { toJson } from '../http/json.js'
import { clearSessionCookies, setSessionCookies } from '../http/sessionCookies.js'
import type { FastifyReply } from 'fastify'

/** Sends a sign-in: the session goes into cookies, the account facts into the body. */
const respondWithSession = (reply: FastifyReply, result: SignInResult, services: AppServices) => {
  setSessionCookies(reply, services.settings, result.session)
  return reply.status(200).type('application/json; charset=utf-8').send(toJson(result.response))
}

export function authRoutes(app: FastifyInstance, s: AppServices): void {
  endpoint(app, s, {
    method: 'POST', url: '/auth/login', access: 'anonymous', transaction: false, rateLimit: 'SignIn', respond: respondWithSession,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return login(ctx, b.done({ email: b.str('email'), password: b.str('password') })) },
  })
  endpoint(app, s, {
    method: 'POST', url: '/auth/demo-login', access: 'anonymous', transaction: false, rateLimit: 'SignIn', respond: respondWithSession,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return demoLogin(ctx, b.done({ role: b.str('role') })) },
  })
  endpoint(app, s, { method: 'GET', url: '/auth/password-reset', access: 'anonymous', handler: (ctx) => getPasswordResetAvailability(ctx) })
  // Always 202 for a valid address, whether or not it has an account, so the answer reveals nothing.
  endpoint(app, s, {
    method: 'POST', url: '/auth/forgot-password', access: 'anonymous', status: 202, rateLimit: 'PasswordReset',
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return forgotPassword(ctx, b.done({ email: b.str('email') })) },
  })
  endpoint(app, s, {
    method: 'POST', url: '/auth/reset-password', access: 'anonymous', status: 204, rateLimit: 'PasswordReset',
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return resetForgottenPassword(ctx, b.done({ email: b.str('email'), token: b.str('token'), newPassword: b.str('newPassword') }))
    },
  })
  endpoint(app, s, {
    method: 'POST', url: '/auth/logout', access: 'authenticated',
    handler: (ctx) => logout(ctx),
    respond: (reply, _result, services) => {
      clearSessionCookies(reply, services.settings)
      return reply.status(204).send()
    },
  })
  endpoint(app, s, { method: 'GET', url: '/auth/me', access: 'authenticated', handler: (ctx) => getCurrentUser(ctx) })
  endpoint(app, s, {
    method: 'POST', url: '/auth/change-password', access: 'authenticated', status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return changePassword(ctx, b.done({ currentPassword: b.str('currentPassword'), newPassword: b.str('newPassword') })) },
  })
}
