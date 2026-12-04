import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { AppContext, CurrentUser } from '../../application/common/interfaces.js'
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
  rateLimit?: 'PublicForms' | 'PasswordReset'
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

const RateLimits = {
  PublicForms: { max: 5, timeWindow: 60_000 },
  PasswordReset: { max: 10, timeWindow: 5 * 60_000 },
} as const

declare module 'fastify' {
  interface FastifyRequest {
    currentUser: CurrentUser
  }
  interface FastifyContextConfig {
    access?: Access
  }
}

/** Maps one HTTP route to one use case. Routes only translate HTTP; the use cases hold the logic. */
export function endpoint(app: FastifyInstance, services: AppServices, options: EndpointOptions): void {
  const writes = options.method !== 'GET'
  const useTransaction = options.transaction ?? writes
  app.route({
    method: options.method,
    url: ApiPrefix + options.url,
    config: { access: options.access, ...(options.rateLimit ? { rateLimit: RateLimits[options.rateLimit] } : {}) },
    handler: async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.currentUser
      const run = (db: AppContext['db']) => options.handler(createContext(services, db, user), request)
      const result = await requestScope.run({ userId: user.userId }, () =>
        useTransaction
          ? services.prisma.$transaction((tx) => run(tx as unknown as AppContext['db']), { timeout: 60_000, maxWait: 10_000 })
          : run(services.prisma as unknown as AppContext['db']))
      return send(reply, options.status ?? 200, result)
    },
  })
}

function send(reply: FastifyReply, status: number, result: unknown): FastifyReply {
  if (result instanceof FileResult) {
    const { fileName, contentType, content } = result.file
    return reply.status(200).type(contentType)
      .header('content-disposition', `attachment; filename=${fileName}; filename*=UTF-8''${encodeURIComponent(fileName)}`)
      .send(content)
  }
  if (status === 204 || status === 202 || (status === 201 && result === undefined)) return reply.status(status).send()
  return reply.status(status).type('application/json; charset=utf-8').send(toJson(result))
}
