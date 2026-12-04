# Deploying the NSBM Industry Collaboration Unit platform

This guide takes the platform from the repository to a running server. Development setup is in
[ARCHITECTURE.md](ARCHITECTURE.md) §8.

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
| `Jwt__Secret` | yes | At least 32 random characters. Changing it signs everyone out. |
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

Logs go to standard output. The **Audit log** page records who approved, allocated, reset or changed what.

## 6. Backups and upgrades

- Back up the database daily, for example
  `docker compose exec -T db pg_dump -U icu -Fc nsbm_icu > icu-$(date +%F).dump`, and copy the file off the server.
  Restore with `pg_restore -U icu -d nsbm_icu --clean icu-<date>.dump`.
- To upgrade: back up, `git pull`, `docker compose up -d --build`. The API applies new migrations on start-up.

## 7. Security checklist before go-live

- [ ] `Demo__Enabled` is `false` and the web image was built without `VITE_DEMO_MODE=true`.
- [ ] `Jwt__Secret` and the database password are new random values, kept only in the server's secret store or `.env`.
- [ ] The database is not reachable from the internet (the compose file publishes only the web port).
- [ ] HTTPS is in front of the web container and HTTP redirects to it.
- [ ] Bootstrap settings removed after the first admin signed in; that admin changed their password.
- [ ] Backups are scheduled and a restore has been tried once.

> **Note on history:** early commits of this repository contained a local development database password and a
> development signing key. Neither may be used anywhere else: use new values for every real environment, and
> never reuse the local development database password beyond a developer laptop.
