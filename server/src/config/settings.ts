import { existsSync } from 'node:fs'
import path from 'node:path'

/**
 * Settings come from environment variables, with the same names the former API used ("Jwt__Secret",
 * "Email__Mode", ...), so deployment scripts and documentation carry over. A local .env file is read in
 * development. Development defaults (demo data, file e-mail, a dev signing key) only apply when
 * NODE_ENV=development.
 */
export type EmailMode = 'Off' | 'File' | 'Smtp'

export interface Settings {
  environment: 'Development' | 'Production' | 'Test'
  isDevelopment: boolean
  host: string
  port: number
  contentRoot: string
  databaseUrl: string
  /** The server's signing secret ("Jwt__Secret", name kept from the former API): signs reset links and CSRF tokens. */
  jwt: { secret: string }
  session: {
    /** A session ends after this many minutes without a request. */
    idleMinutes: number
    /** ...and in any case this long after sign-in. */
    absoluteMinutes: number
    /** Secure cookies (HTTPS only). On outside development. */
    secureCookies: boolean
    cookieName: string
    csrfCookieName: string
  }
  security: { maxFailedSignIns: number; lockoutMinutes: number; signInRateLimitPerMinute: number }
  monitoring: { slowRequestMs: number; metricsToken: string | null }
  /** How long routine activity entries stay in the audit log; security and admin entries are kept. */
  auditActivityRetentionDays: number
  demoEnabled: boolean
  bootstrap: { adminEmail: string; adminPassword: string; adminFirstName: string; adminLastName: string; adminDesignation: string }
  allowedOrigins: string[]
  serveWebOnSameOrigin: boolean
  email: {
    mode: EmailMode
    fromAddress: string
    fromName: string
    appBaseUrl: string
    pickupDirectory: string
    smtp: { host: string; port: number; username: string; password: string; security: string }
    dispatchIntervalSeconds: number
    maxAgeHours: number
    digestDay: number
    digestHour: number
    timeZone: string
  }
  passwordReset: { linkValidMinutes: number }
  forwardedHeaders: { enabled: boolean; knownProxies: string[] }
  anthropic: { apiKey: string | null; model: string; questionMaxTokens: number; feedbackMaxTokens: number }
}

export const MinSecretLength = 32
const DevelopmentSecret = 'local-development-only-signing-key-not-for-production-use'
const DevelopmentSecretMarker = 'local-development-only'
const Days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type Env = Record<string, string | undefined>

const read = (env: Env, key: string): string | undefined => {
  const value = env[key] ?? env[key.replace(/__/g, ':')]
  return value === undefined || value === '' ? undefined : value
}

const bool = (value: string | undefined, fallback: boolean) => (value === undefined ? fallback : /^(true|1|yes)$/i.test(value))
const int = (value: string | undefined, fallback: number) => {
  const n = value === undefined ? NaN : Number.parseInt(value, 10)
  return Number.isFinite(n) ? n : fallback
}

/** A list from "A,B" or from indexed keys "Key__0", "Key__1", ... */
const list = (env: Env, key: string, fallback: string[]): string[] => {
  const direct = read(env, key)
  if (direct !== undefined) return direct.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
  const indexed: string[] = []
  for (let i = 0; read(env, `${key}__${i}`) !== undefined; i++) indexed.push(read(env, `${key}__${i}`)!)
  return indexed.length > 0 ? indexed : fallback
}

export function loadSettings(env: Env = process.env, contentRoot = process.cwd()): Settings {
  const envFile = path.join(contentRoot, '.env')
  if (env === process.env && existsSync(envFile)) process.loadEnvFile(envFile)

  const nodeEnv = (env.NODE_ENV ?? 'production').toLowerCase()
  const environment = nodeEnv === 'development' ? 'Development' : nodeEnv === 'test' ? 'Test' : 'Production'
  const dev = environment !== 'Production'
  const digestDay = Days.findIndex((d) => d.toLowerCase() === (read(env, 'Email__DigestDay') ?? 'Monday').toLowerCase())

  return {
    environment,
    isDevelopment: dev,
    host: read(env, 'HOST') ?? (dev ? 'localhost' : '0.0.0.0'),
    port: int(read(env, 'PORT'), 5300),
    contentRoot,
    databaseUrl: read(env, 'DATABASE_URL') ?? read(env, 'ConnectionStrings__DefaultConnection') ?? '',
    jwt: { secret: read(env, 'Jwt__Secret') ?? (dev ? DevelopmentSecret : '') },
    session: {
      idleMinutes: int(read(env, 'Session__IdleMinutes'), 30),
      absoluteMinutes: int(read(env, 'Session__AbsoluteMinutes'), 480),
      secureCookies: bool(read(env, 'Session__SecureCookies'), !dev),
      // The __Host- prefix makes browsers refuse the cookie unless it is Secure, host-only and on path "/".
      cookieName: bool(read(env, 'Session__SecureCookies'), !dev) ? '__Host-icu_session' : 'icu_session',
      csrfCookieName: bool(read(env, 'Session__SecureCookies'), !dev) ? '__Host-icu_csrf' : 'icu_csrf',
    },
    security: {
      maxFailedSignIns: int(read(env, 'Security__MaxFailedSignIns'), 5),
      lockoutMinutes: int(read(env, 'Security__LockoutMinutes'), 15),
      signInRateLimitPerMinute: int(read(env, 'Security__SignInRateLimitPerMinute'), 10),
    },
    monitoring: {
      slowRequestMs: int(read(env, 'Monitoring__SlowRequestMs'), 1000),
      metricsToken: read(env, 'Monitoring__MetricsToken') ?? null,
    },
    auditActivityRetentionDays: int(read(env, 'Audit__ActivityRetentionDays'), 365),
    demoEnabled: bool(read(env, 'Demo__Enabled'), dev),
    bootstrap: {
      adminEmail: read(env, 'Bootstrap__AdminEmail') ?? '',
      adminPassword: read(env, 'Bootstrap__AdminPassword') ?? '',
      adminFirstName: read(env, 'Bootstrap__AdminFirstName') ?? '',
      adminLastName: read(env, 'Bootstrap__AdminLastName') ?? '',
      adminDesignation: read(env, 'Bootstrap__AdminDesignation') ?? 'Head, Industry Collaboration Unit',
    },
    allowedOrigins: list(env, 'AllowedOrigins', dev ? ['http://localhost:5301'] : []),
    serveWebOnSameOrigin: bool(read(env, 'ServeWebOnSameOrigin'), false),
    email: {
      mode: (['Off', 'File', 'Smtp'].find((m) => m.toLowerCase() === (read(env, 'Email__Mode') ?? (dev ? 'File' : 'Off')).toLowerCase()) ?? 'Off') as EmailMode,
      fromAddress: read(env, 'Email__FromAddress') ?? 'no-reply@nsbm.ac.lk',
      fromName: read(env, 'Email__FromName') ?? 'NSBM Industry Collaboration Unit',
      appBaseUrl: read(env, 'Email__AppBaseUrl') ?? (dev ? 'http://localhost:5301' : ''),
      pickupDirectory: read(env, 'Email__PickupDirectory') ?? 'App_Data/mail',
      smtp: {
        host: read(env, 'Email__Smtp__Host') ?? '',
        port: int(read(env, 'Email__Smtp__Port'), 587),
        username: read(env, 'Email__Smtp__Username') ?? '',
        password: read(env, 'Email__Smtp__Password') ?? '',
        security: read(env, 'Email__Smtp__Security') ?? 'StartTls',
      },
      dispatchIntervalSeconds: int(read(env, 'Email__DispatchIntervalSeconds'), dev ? 5 : 30),
      maxAgeHours: int(read(env, 'Email__MaxAgeHours'), 48),
      digestDay: digestDay < 0 ? 1 : digestDay,
      digestHour: int(read(env, 'Email__DigestHour'), 7),
      timeZone: read(env, 'Email__TimeZone') ?? 'Asia/Colombo',
    },
    passwordReset: { linkValidMinutes: int(read(env, 'PasswordReset__LinkValidMinutes'), 60) },
    forwardedHeaders: {
      enabled: bool(read(env, 'ForwardedHeaders__Enabled'), false),
      knownProxies: [...list(env, 'ForwardedHeaders__KnownProxies', []), ...list(env, 'ForwardedHeaders__KnownNetworks', [])],
    },
    anthropic: {
      // Never commit the key: set ANTHROPIC_API_KEY (or Anthropic__ApiKey) in the environment.
      apiKey: read(env, 'Anthropic__ApiKey') ?? read(env, 'ANTHROPIC_API_KEY') ?? null,
      model: read(env, 'Anthropic__Model') ?? 'claude-opus-5-5',
      questionMaxTokens: int(read(env, 'Anthropic__QuestionMaxTokens'), 4000),
      feedbackMaxTokens: int(read(env, 'Anthropic__FeedbackMaxTokens'), 16000),
    },
  }
}

/**
 * Refuses to start with settings that would be unsafe outside a developer's machine, and says exactly what to fix.
 * Runs before anything touches the database.
 */
export function ensureSafeSettings(settings: Settings): void {
  const problems: string[] = []
  const secret = settings.jwt.secret
  if (secret.length < MinSecretLength) problems.push(`Jwt__Secret must be at least ${MinSecretLength} random characters.`)
  else if (!settings.isDevelopment && secret.toLowerCase().includes(DevelopmentSecretMarker))
    problems.push('Jwt__Secret is the development key. Generate a new random secret for this environment.')
  if (settings.session.idleMinutes < 1 || settings.session.absoluteMinutes < settings.session.idleMinutes)
    problems.push('Session__IdleMinutes must be at least 1 and no more than Session__AbsoluteMinutes.')
  if (settings.monitoring.metricsToken !== null && settings.monitoring.metricsToken.length < 24)
    problems.push('Monitoring__MetricsToken must be at least 24 random characters (or left unset to turn /metrics off).')
  if (settings.databaseUrl.trim().length === 0) problems.push('DATABASE_URL is not set.')
  if (!settings.isDevelopment && settings.allowedOrigins.length === 0 && !settings.serveWebOnSameOrigin)
    problems.push('AllowedOrigins is empty. List the web app\'s address (AllowedOrigins=https://...), or serve the web app from the same origin and set ServeWebOnSameOrigin=true.')
  if (problems.length > 0) throw new Error('The API cannot start with these settings:\n - ' + problems.join('\n - '))
}
