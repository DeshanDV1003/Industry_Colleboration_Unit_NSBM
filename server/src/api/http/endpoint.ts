import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { createHash } from 'node:crypto'
import type { AppContext, CurrentUser, RequestInfo } from '../../application/common/interfaces.js'
import type { ReportFile } from '../../application/common/reports/reportTable.js'
import { createContext, type AppServices } from '../composition.js'
import { requestScope } from '../../infrastructure/requestScope.js'
import { toJson } from './json.js'

export const ApiPrefix = '/api/v1'

/** Who may call an endpoint: anyone, any signed-in account, or the listed roles. */
export type Access = 'anonymous' | 'authenticated' | readonly string[]

export interface EndpointOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Relative to /api/v1, e.g. "/tasks/:id". */
  url: string
  access: Access
  /** 200 with the result as JSON (default), 201, 202 or 204 with no body. */
  status?: 200 | 201 | 202 | 204
  /** Named rate-limit policy for anonymous forms. */
  rateLimit?: 'PublicForms' | 'PasswordReset' | 'SignIn'
  /**
   * For anonymous GETs of public data only: browsers and proxies may keep the answer this many seconds, and an ETag
   * lets them revalidate cheaply. Everything else is sent with Cache-Control: no-store.
   */
  publicCacheSeconds?: number
  /** Writes the response itself (e.g. sign-in, which also sets cookies). Defaults to JSON with the status. */
  respond?: (reply: FastifyReply, result: never, services: AppServices) => FastifyReply
  /**
   * Writes run in one database transaction, so a change, its notifications and its audit entry commit together.
   * Set false for endpoints that wait on slow outside services (the AI interviewer) and manage their own saves.
   */
  transaction?: boolean
  handler: (ctx: AppContext, request: FastifyRequest) => Promise<unknown>
}

/** A file download result from a handler. */
export class FileResult {
  constructor(readonly file: ReportFile) {}
}

const rateLimits = (services: AppServices) => ({
  PublicForms: { max: 5, timeWindow: 60_000 },
  PasswordReset: { max: 10, timeWindow: 5 * 60_000 },
  // Per address *and* e-mail: on a campus network hundreds of people share one public address, so a per-address
  // limit would block a whole lecture hall. Each account is further protected by the lockout after failed sign-ins.
  SignIn: {
    max: services.settings.security.signInRateLimitPerMinute, timeWindow: 60_000,
    keyGenerator: (request: FastifyRequest) => `${request.ip}|${String((request.body as { email?: unknown } | undefined)?.email ?? '').trim().toLowerCase()}`,
  },
})

/** Where a request came from, for audit entries and session records. */
export const requestInfoOf = (request: FastifyRequest): RequestInfo => ({
  ipAddress: request.ip ?? null,
  userAgent: (request.headers['user-agent'] as string | undefined) ?? null,
  requestId: request.id ?? null,
})

declare module 'fastify' {
  interface FastifyRequest {
    currentUser: CurrentUser
  }
  interface FastifyContextConfig {
    access?: Access
    publicCacheSeconds?: number
  }
}

/** Maps one HTTP route to one use case. Routes only translate HTTP; the use cases hold the logic. */
export function endpoint(app: FastifyInstance, services: AppServices, options: EndpointOptions): void {
  const writes = options.method !== 'GET'
  const useTransaction = options.transaction ?? writes
  app.route({
    method: options.method,
    url: ApiPrefix + options.url,
    config: {
      access: options.access,
      publicCacheSeconds: options.method === 'GET' && options.access === 'anonymous' ? options.publicCacheSeconds : undefined,
      ...(options.rateLimit ? { rateLimit: rateLimits(services)[options.rateLimit] } : {}),
    },
    handler: async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.currentUser
      const info = requestInfoOf(request)
      const run = (db: AppContext['db']) => options.handler(createContext(services, db, user, info), request)
      const result = await requestScope.run({ userId: user.userId }, () =>
        useTransaction
          ? services.prisma.$transaction((tx) => run(tx as unknown as AppContext['db']), { timeout: 60_000, maxWait: 10_000 })
          : run(services.prisma as unknown as AppContext['db']))
      if (options.respond) return options.respond(reply, result as never, services)
      return send(request, reply, options.status ?? 200, result)
    },
  })
}

function send(request: FastifyRequest, reply: FastifyReply, status: number, result: unknown): FastifyReply {
  if (result instanceof FileResult) {
    const { fileName, contentType, content } = result.file
    return reply.status(200).type(contentType)
      .header('content-disposition', `attachment; filename=${fileName}; filename*=UTF-8''${encodeURIComponent(fileName)}`)
      .send(content)
  }
  if (status === 204 || status === 202 || (status === 201 && result === undefined)) return reply.status(status).send()
  const body = toJson(result)
  const cacheSeconds = (request.routeOptions.config as { publicCacheSeconds?: number }).publicCacheSeconds
  if (cacheSeconds && status === 200) {
    const etag = `W/"${createHash('sha1').update(body).digest('base64url')}"`
    reply.header('cache-control', `public, max-age=${cacheSeconds}`).header('etag', etag)
    if (request.headers['if-none-match'] === etag) return reply.status(304).send()
  }
  return reply.status(status).type('application/json; charset=utf-8').send(body)
}
