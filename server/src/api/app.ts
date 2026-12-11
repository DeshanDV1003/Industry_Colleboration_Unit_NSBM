import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import cookie from '@fastify/cookie'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { AuditActions } from '../application/common/auditActions.js'
import { ActivityCachePrefix } from '../application/common/cacheKeys.js'
import { createAuditTrail } from '../infrastructure/services/auditTrail.js'
import type { AppServices } from './composition.js'
import { registerAuthentication } from './http/authentication.js'
import { sendProblem, toProblem } from './http/problem.js'
import { registerRoutes } from './routes/index.js'

/** Routes whose changes have their own Security audit entries, so the activity trail skips them. */
const NotActivity = new Set(['/api/v1/auth/login', '/api/v1/auth/demo-login', '/api/v1/auth/logout'])
const RequestIdPattern = /^[A-Za-z0-9._-]{8,64}$/

/**
 * Builds the HTTP API: security headers, CORS, cookies, rate limits, session authentication, cache headers,
 * performance monitoring, the activity audit trail, problem responses, health and routes.
 */
export async function buildApp(services: AppServices): Promise<FastifyInstance> {
  const { settings } = services
  const app = Fastify({
    // Production logs warnings and errors only, so per-request lines are not written there.
    logger: settings.environment === 'Test' ? false : { level: settings.isDevelopment ? 'info' : 'warn' },
    // Behind a reverse proxy the client address arrives in X-Forwarded-For; only the listed proxies are trusted.
    trustProxy: settings.forwardedHeaders.enabled ? (settings.forwardedHeaders.knownProxies.length > 0 ? settings.forwardedHeaders.knownProxies : true) : false,
    bodyLimit: 30 * 1024 * 1024,
    // Each request gets an id (or keeps a well-formed one from the proxy), returned in X-Request-Id and written in logs.
    genReqId: (req) => {
      const incoming = req.headers['x-request-id']
      return typeof incoming === 'string' && RequestIdPattern.test(incoming) ? incoming : randomUUID()
    },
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
  await app.register(cors, {
    origin: settings.allowedOrigins, credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], exposedHeaders: ['x-request-id'],
  })
  await app.register(cookie)
  // Public forms and password resets are limited per client address; the limits are set on each route.
  await app.register(rateLimit, {
    global: false,
    // After the body is read, so a limit can depend on it (sign-in is limited per address and e-mail).
    hook: 'preHandler',
    errorResponseBuilder: (_request, context) => ({ statusCode: 429, title: 'Too many requests', status: 429, detail: `Try again in ${context.after}.` }),
  })

  app.setErrorHandler((error, request, reply) => {
    const e = error as { statusCode?: number; code?: string; message?: string }
    if (e.statusCode === 429) return reply.status(429).send()
    if (e.code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE') return reply.status(415).send()
    if (e.code?.startsWith('FST_ERR_CTP') || (e.statusCode === 400 && e.code !== undefined))
      return sendProblem(reply, { type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1', title: 'One or more validation errors occurred.', status: 400, errors: { '$': [e.message ?? 'The request body is not valid JSON.'] } })
    const problem = toProblem(error)
    if (problem.status === 500) {
      request.log.error({ err: error, reqId: request.id }, `Unhandled exception for ${request.method} ${request.url}`)
      // The id lets support find the logged error; nothing about the error itself is revealed.
      return sendProblem(reply, { ...problem, traceId: request.id })
    }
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

  app.addHook('onSend', async (request, reply, payload) => {
    reply.header('x-request-id', request.id)
    // Personal data must never sit in a browser or proxy cache: only endpoints marked public may be cached.
    if (!reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store').header('pragma', 'no-cache')
    return payload
  })

  app.addHook('onResponse', async (request, reply) => {
    const route = request.routeOptions.url ?? 'unmatched'
    const ms = reply.elapsedTime
    services.metrics.recordRequest(request.method, route, reply.statusCode, ms)
    if (services.metrics.isSlow(ms))
      request.log.warn({ reqId: request.id, route, ms: Math.round(ms), status: reply.statusCode }, `Slow request ${request.method} ${route}`)

    // A successful change may alter public figures, so they are rebuilt on the next read.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && reply.statusCode < 400) services.cache.invalidate(ActivityCachePrefix)

    // The activity trail: every successful change made by a signed-in person, with where it came from.
    const user = request.currentUser
    if (user?.userId && !['GET', 'HEAD', 'OPTIONS'].includes(request.method) && reply.statusCode < 400 && route.startsWith('/api/') && !NotActivity.has(route)) {
      try {
        const path = request.url.split('?')[0]
        await createAuditTrail(services.prisma as never, user, services.clock, request.ip)
          .record('Activity', AuditActions.Request, `${request.method} ${route.replace('/api/v1', '').replace(/\([^)]*\)/g, '')}`, 'Request', path.slice(0, 256))
      } catch (error) {
        request.log.error({ err: error }, 'Could not write an activity audit entry')
      }
    }
  })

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

  // Prometheus scraping, for a monitoring system on the internal network only (the web proxy does not forward
  // /metrics). Off unless Monitoring__MetricsToken is set; the scraper sends it as a bearer token.
  app.get('/metrics', async (request, reply) => {
    const expected = settings.monitoring.metricsToken
    const presented = request.headers.authorization?.replace(/^Bearer /, '') ?? ''
    if (!expected) return reply.status(404).send()
    const ok = presented.length === expected.length && timingSafeEqual(Buffer.from(presented), Buffer.from(expected))
    if (!ok) return reply.status(401).send()
    return reply.type('text/plain; version=0.0.4').send(services.metrics.prometheus())
  })

  registerRoutes(app, services)
  return app
}
