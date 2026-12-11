import type { FastifyReply } from 'fastify'
import { DomainRuleError } from '../../domain/domainRuleError.js'
import {
  AiServiceUnavailableError, AuthenticationFailedError, BindingError, BusinessRuleError, ForbiddenError, NotFoundError, ValidationError,
} from '../../application/common/errors.js'

export interface Problem {
  type?: string
  title: string
  status: number
  detail?: string
  errors?: Record<string, string[]>
  /** The request id of a server error, to find it in the logs. */
  traceId?: string
}

/** Translates an error into an RFC 7807 problem, with the same statuses and titles as the former API. */
export function toProblem(error: unknown): Problem {
  if (error instanceof ValidationError)
    return { title: 'Validation failed', status: 400, detail: error.message, errors: error.errors }
  if (error instanceof BindingError)
    return { type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1', title: 'One or more validation errors occurred.', status: 400, errors: error.errors }
  if (error instanceof BusinessRuleError || error instanceof DomainRuleError)
    return { title: 'Request could not be completed', status: 400, detail: error.message }
  if (error instanceof AiServiceUnavailableError) return { title: 'AI service unavailable', status: 503, detail: error.message }
  if (error instanceof AuthenticationFailedError) return { title: 'Authentication failed', status: 401, detail: error.message }
  if (error instanceof ForbiddenError) return { title: 'Forbidden', status: 403, detail: error.message }
  if (error instanceof NotFoundError) return { title: 'Not found', status: 404, detail: error.message }
  return { title: 'Server error', status: 500, detail: 'An unexpected error occurred.' }
}

export function sendProblem(reply: FastifyReply, problem: Problem): FastifyReply {
  return reply.status(problem.status).type('application/problem+json; charset=utf-8').send(problem)
}
