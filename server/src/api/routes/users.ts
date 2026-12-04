import type { FastifyInstance } from 'fastify'
import { Roles } from '../../domain/roles.js'
import type { AppServices } from '../composition.js'
import { endpoint } from '../http/endpoint.js'
import { JsonReader, QueryReader } from '../http/binding.js'
import { getUser, getUserOptions, getUsers } from '../../application/features/users/getUsers.js'
import { createUser } from '../../application/features/users/createUser.js'
import { updateUser } from '../../application/features/users/updateUser.js'
import { setUserActive } from '../../application/features/users/setUserActive.js'
import { resetUserPassword } from '../../application/features/users/resetUserPassword.js'
import { importStudents } from '../../application/features/users/importStudents.js'
import type { UserProfileInput } from '../../application/features/users/userProfiles.js'

const readProfile = (p: JsonReader): UserProfileInput => ({
  firstName: p.str('firstName'), lastName: p.str('lastName'), studentNo: p.str('studentNo'), programme: p.str('programme'),
  academicYear: p.optInt('academicYear'), batch: p.str('batch'), staffNo: p.str('staffNo'), designation: p.str('designation'),
  department: p.str('department'), companyId: p.optInt('companyId'), jobTitle: p.str('jobTitle'), office: p.str('office'),
})

const userIdOf = (params: unknown) => (params as { userId: string }).userId

/** Accounts for every role, managed by the Unit admin. */
export function userRoutes(app: FastifyInstance, s: AppServices): void {
  const access = [Roles.Admin]
  endpoint(app, s, {
    method: 'GET', url: '/users', access,
    handler: (ctx, req) => { const q = new QueryReader(req.query as Record<string, unknown>); return getUsers(ctx, q.str('role'), q.str('search')) },
  })
  endpoint(app, s, { method: 'GET', url: '/users/options', access, handler: (ctx) => getUserOptions(ctx) })
  endpoint(app, s, { method: 'GET', url: '/users/:userId', access, handler: (ctx, req) => getUser(ctx, userIdOf(req.params)) })
  endpoint(app, s, {
    method: 'POST', url: '/users', access,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return createUser(ctx, b.done({ role: b.str('role'), email: b.str('email'), password: b.str('password'), profile: b.object('profile', readProfile) }))
    },
  })
  endpoint(app, s, {
    method: 'PUT', url: '/users/:userId', access, status: 204,
    handler: (ctx, req) => {
      const b = JsonReader.body(req.body)
      return updateUser(ctx, b.done({ userId: userIdOf(req.params), role: b.str('role'), profile: b.object('profile', readProfile) }))
    },
  })
  endpoint(app, s, { method: 'POST', url: '/users/:userId/deactivate', access, status: 204, handler: (ctx, req) => setUserActive(ctx, userIdOf(req.params), false) })
  endpoint(app, s, { method: 'POST', url: '/users/:userId/activate', access, status: 204, handler: (ctx, req) => setUserActive(ctx, userIdOf(req.params), true) })
  endpoint(app, s, {
    method: 'POST', url: '/users/:userId/reset-password', access, status: 204,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return resetUserPassword(ctx, b.done({ userId: userIdOf(req.params), newPassword: b.str('newPassword') })) },
  })
  endpoint(app, s, {
    method: 'POST', url: '/users/import-students', access,
    handler: (ctx, req) => { const b = JsonReader.body(req.body); return importStudents(ctx, b.done({ csv: b.str('csv'), temporaryPassword: b.str('temporaryPassword') })) },
  })
}
