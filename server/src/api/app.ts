import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import type { AppServices } from './composition.js'
import { registerAuthentication } from './http/authentication.js'
import { sendProblem, toProblem } from './http/problem.js'
import { registerRoutes } from './routes/index.js'

/** Builds the HTTP API: security headers, CORS, rate limits, authentication, problem responses, health and routes. */
export async function buildApp(services: AppServices): Promise<FastifyInstance> {
  const { settings } = services
  const app = Fastify({
    logger: settings.environment === 'Test' ? false : { level: settings.isDevelopment ? 'info' : 'warn' },
    // Behind a reverse proxy the client address arrives in X-Forwarded-For; only the listed proxies are trusted.
    trustProxy: settings.forwardedHeaders.enabled ? (settings.forwardedHeaders.knownProxies.length > 0 ? settings.forwardedHeaders.knownProxies : true) : false,
    bodyLimit: 30 * 1024 * 1024,
    disableRequestLogging: !settings.isDevelopment,
  })

  // Conservative headers for an API that only returns JSON and files: no sniffing, no framing, no referrer leaks.
  await app.register(helmet, {
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'same-site' },
    crossOriginEmbedderPolicy: false,
    hsts: settings.isDevelopment ? false : { maxAge: 30 * 24 * 3600 },
  })
  await app.register(cors, { origin: settings.allowedOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] })
  // Public forms and password resets are limited per client address; the limits are set on each route.
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_request, context) => ({ statusCode: 429, title: 'Too many requests', status: 429, detail: `Try again in ${context.after}.` }),
  })

  app.setErrorHandler((error, request, reply) => {
    const e = error as { statusCode?: number; code?: string; message?: string }
    if (e.statusCode === 429) return reply.status(429).send()
    if (e.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') return reply.status(415).send()
    if (e.code?.startsWith('FST_ERR_CTP') || (e.statusCode === 400 && e.code !== undefined))
      return sendProblem(reply, { type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1', title: 'One or more validation errors occurred.', status: 400, errors: { '$': [e.message ?? 'The request body is not valid JSON.'] } })
    const problem = toProblem(error)
    if (problem.status === 500) request.log.error({ err: error }, `Unhandled exception for ${request.method} ${request.url}`)
    return sendProblem(reply, problem)
  })
  app.setNotFoundHandler((_request, reply) => reply.status(404).send())

  // An empty JSON body is allowed (actions without a body still send the header); invalid JSON is a 400.
  app.removeContentTypeParser('application/json')
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_request, body, done) => {
    const text = typeof body === 'string' ? body : body.toString('utf8')
    if (text.trim().length === 0) return done(null, undefined)
    try {
      done(null, JSON.parse(text))
    } catch {
      done(Object.assign(new Error('The request body is not valid JSON.'), { statusCode: 400, code: 'FST_ERR_CTP_INVALID_JSON' }), undefined)
    }
  })

  registerAuthentication(app, services)

  // Live: the process answers. Ready: it can also reach the database.
  app.get('/health/live', async (_request, reply) => reply.type('text/plain').send('Healthy'))
  app.get('/health/ready', async (_request, reply) => {
    try {
      await services.prisma.$queryRaw`SELECT 1`
      return reply.type('text/plain').send('Healthy')
    } catch {
      return reply.status(503).type('text/plain').send('Unhealthy')
    }
  })

  registerRoutes(app, services)
  return app
}
