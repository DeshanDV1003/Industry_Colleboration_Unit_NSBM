# Deploying the NSBM Industry Collaboration Unit platform

This guide takes the platform from the repository to a running server. Development setup is in
[ARCHITECTURE.md](ARCHITECTURE.md) §8. For a free demonstration deployment (Neon + Render + Vercel, with
GitHub Actions CI/CD), see [HOSTING-FREE.md](HOSTING-FREE.md).

## 1. What runs where

| Piece | Image / runtime | Notes |
|---|---|---|
| Database | PostgreSQL 17 (container, or an existing server) | Migrations are applied by the API on start-up. |
| API | `deploy/api/Dockerfile` (Node.js 22 on Alpine Linux, port 8080, unprivileged `node` user) | Stateless; can run more than one copy behind a load balancer. |
| Web | `deploy/web/Dockerfile` (static build served by nginx, port 80) | nginx also forwards `/api` to the API, so the browser sees one origin. |

Put HTTPS in front of the web container (a load balancer, a reverse proxy such as Caddy or nginx, or the
university's gateway). The containers speak plain HTTP inside the private network.

## 2. Settings

Every secret comes from the environment, never from a committed file. The API refuses to start, with a list of
what to fix, if the JWT secret is short or is the development key, the database URL is missing, or no web
origin is configured.

| Setting (environment variable) | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL URL, e.g. `postgresql://icu:<password>@db:5432/nsbm_icu?schema=public`. |
| `Jwt__Secret` | yes | At least 32 random characters. The server secret the CSRF tokens are derived from; changing it signs everyone out. |
| `AllowedOrigins__0`, `__1`… | one of these two | The web app's address(es), when it is on a different origin from the API. |
| `ServeWebOnSameOrigin=true` | | When the web app proxies `/api` (the Docker setup). |
| `ForwardedHeaders__Enabled`, `__KnownProxies__0` / `__KnownNetworks__0` | behind a proxy | Trust `X-Forwarded-For` only from your proxy, so the public-form rate limit counts real visitors. |
| `Bootstrap__AdminEmail`, `__AdminPassword`, `__AdminFirstName`, `__AdminLastName` | first start only | Creates the first Unit admin when the database has none. Remove them afterwards. |
| `Demo__Enabled` | no (default `false`) | `true` loads fictional demo people and records, demo sign-in and demo reset. Never on a real deployment. |
| `ANTHROPIC_API_KEY` (or `Anthropic__ApiKey`) | no | Turns on the AI interviewer. Without it the feature says it is unavailable. |
| `Email__Mode` | no (default `Off`) | `Smtp` to send e-mail. Notifications always stay in the app. |
| `Email__AppBaseUrl` | with e-mail | The public address of the web app; every link in an e-mail starts with it. |
| `Email__FromAddress`, `Email__FromName` | with e-mail | The sender people see. Use an address your mail server may send as. |
| `PasswordReset__LinkValidMinutes` | no (default 60) | How long an e-mailed reset link works. "Forgot password?" needs e-mail to be on; without it the page tells people to ask the Unit. |
| `Email__Smtp__Host`, `__Port`, `__Username`, `__Password`, `__Security` | with e-mail | The SMTP relay (e.g. the university's). `Security`: `StartTls` (587, default), `SslOnConnect` (465) or `None`. |
| `Session__IdleMinutes` | no (default 30) | A session ends after this long without a request. |
| `Session__AbsoluteMinutes` | no (default 480) | …and at the latest this long after signing in, however active. |
| `Session__SecureCookies` | no (default `true` outside development) | Session cookies are `Secure` and named `__Host-icu_session` / `__Host-icu_csrf`. Needs HTTPS in front; leave it on. |
| `Security__MaxFailedSignIns`, `Security__LockoutMinutes` | no (defaults 5 and 15) | After this many wrong passwords in a row the account is locked for this long (resetting the password unlocks it). |
| `Security__SignInRateLimitPerMinute` | no (default 10) | Sign-in attempts per minute for one address and e-mail. |
| `Monitoring__SlowRequestMs` | no (default 1000) | Requests slower than this are logged as warnings and counted on System health. |
| `Monitoring__MetricsToken` | no | At least 24 random characters. Turns on `GET /metrics` (Prometheus text) for a scraper that sends `Authorization: Bearer <token>`. Without it `/metrics` does not exist. |
| `Audit__ActivityRetentionDays` | no (default 365) | How long the per-request Activity trail is kept. Security and business audit entries are kept for good. |

The web build reads `VITE_DEMO_MODE` (default `false` for production builds) and `VITE_FACE_MODEL_URL`
(optional self-hosted camera-coaching model).

## 3. One server with Docker Compose

```powershell
Copy-Item .env.example .env      # then fill in every value
docker compose up -d --build
docker compose logs api          # look for "Created the first Unit admin"
```

Then:

1. Open `http://<server>:8080` (or your HTTPS address) and sign in as the bootstrap admin.
2. Remove the `BOOTSTRAP_ADMIN_*` values from `.env` and run `docker compose up -d` again.
3. Change the admin's password from the user menu. If e-mail is on, use **Settings → Send test e-mail** to check delivery.
4. From **Users**, create the Assistant Registrar, lecturers and partner contacts, and import each student
   cohort from CSV. The registrar adds the real lecture halls and event halls under **Venues**.

The database lives in the `db-data` volume. Back it up (section 6) before upgrades.

## 4. Without Docker (any Linux host)

Needs Node.js 22+ and a PostgreSQL 17 server.

```bash
cd server && npm ci && npx prisma generate && npm run build && npm prune --omit=dev
cd ../web && npm ci && npm run build      # static files in web/dist
```

- Run the API with `NODE_ENV=production node dist/main.js` from `server/`, under a service manager (systemd,
  for example) as an unprivileged user, with the settings from section 2 as environment variables. It listens on
  `PORT` (default 5300) and applies migrations on start-up.
- Serve `web/dist` from any static host. Either proxy `/api` and `/health` to the API (same origin, set
  `ServeWebOnSameOrigin=true`) or build with `VITE_API_URL=https://api.example` and list the web address in
  `AllowedOrigins`. Every unknown path must return `index.html` (single-page app).

## 5. Health and monitoring

| Endpoint | Healthy when |
|---|---|
| `/health/live` | the API process answers |
| `/health/ready` | it can also reach the database (use this for load-balancer checks) |

Every response carries an `X-Request-Id` (taken from the proxy's header when it sends one). Logs go to standard
output as JSON lines with that id, so a person's "error, reference 4f1c…" leads straight to the log line; server
errors also return it as `traceId`.

- **System health** (Admin → Platform → System health) shows, for the running API: requests per minute, response
  times (average and 95th percentile), the slowest and busiest endpoints, errors, database round-trip and query
  times, memory, event-loop delay, cache hit rate, the e-mail queue, people signed in, failed sign-ins, locked
  accounts and refused requests. It flags **Degraded** with the reason when something is off. With more than one API
  copy, each shows its own figures; use `/metrics` for the whole picture.
- **`/metrics`** (when `Monitoring__MetricsToken` is set) gives the same request, latency, database and process
  figures to Prometheus or any compatible scraper. The nginx config does not forward it: scrape the API container
  directly on the internal network.
- **Audit log**: who approved, allocated, reset or changed what (business entries), every sign-in, failed sign-in,
  lockout, sign-out, session revoked, refused request and rejected CSRF token with the address it came from
  (Security), and every successful change anyone made through the API (Activity). Filter by area and export to Excel.

A housekeeping job runs every hour: it removes sessions that ended more than a week ago and Activity entries older
than `Audit__ActivityRetentionDays`.

## 6. Backups and upgrades

- Back up the database daily, for example
  `docker compose exec -T db pg_dump -U icu -Fc nsbm_icu > icu-$(date +%F).dump`, and copy the file off the server.
  Restore with `pg_restore -U icu -d nsbm_icu --clean icu-<date>.dump`.
- To upgrade: back up, `git pull`, `docker compose up -d --build`. The API applies new migrations on start-up.

## 7. How the platform is secured

- **Sessions** live on the server. Signing in sets an `httpOnly`, `Secure`, `SameSite=Strict` cookie holding a random
  256-bit token; the database stores only its SHA-256 hash, so a database copy cannot be used to sign in. Page
  scripts never see the session, so an injected script cannot steal it. Sessions end after `Session__IdleMinutes`
  idle or `Session__AbsoluteMinutes` in total, and at once on sign-out, password change (other devices), password
  reset, deactivation, or when the person or an admin signs them out (My settings → Signed-in devices; Users → sign
  out everywhere). Bearer tokens are not accepted.
- **CSRF**: every change must carry an `X-CSRF-Token` header matching the session's `icu_csrf` cookie (an HMAC of the
  session token); the strict same-site cookie already stops most cross-site requests, this closes the rest.
- **Passwords**: bcrypt; at least 8 characters with letters and digits; a lockout after repeated failures; an unknown
  e-mail takes as long to refuse as a wrong password, so accounts cannot be discovered by timing.
- **Rate limits** on sign-in, password reset, public forms and AI interviews.
- **Headers**: HSTS, a strict Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, `no-referrer`.
- **Caching**: every API response is `Cache-Control: no-store` (no personal data in browser or proxy caches) except
  the public homepage figures (`public, max-age=60` with an ETag). Inside the API, the public homepage and the career
  catalogue are cached in memory for a short time and dropped whenever anything changes.
- **Transport**: run HTTPS in front (step 3). With `Session__SecureCookies` on, the browser will not send the session
  over plain HTTP.

## 8. Security checklist before go-live

- [ ] `Demo__Enabled` is `false` and the web image was built without `VITE_DEMO_MODE=true`.
- [ ] `Jwt__Secret` and the database password are new random values, kept only in the server's secret store or `.env`.
- [ ] `Session__SecureCookies` is not set to `false`; sign in once over HTTPS and check the cookie is `__Host-icu_session`.
- [ ] If you scrape `/metrics`, `Monitoring__MetricsToken` is a new random value and the port is not public.
- [ ] The database is not reachable from the internet (the compose file publishes only the web port).
- [ ] HTTPS is in front of the web container and HTTP redirects to it.
- [ ] Bootstrap settings removed after the first admin signed in; that admin changed their password.
- [ ] Backups are scheduled and a restore has been tried once.

> **Note on history:** early commits of this repository contained a local development database password and a
> development signing key. Neither may be used anywhere else: use new values for every real environment, and
> never reuse the local development database password beyond a developer laptop.
