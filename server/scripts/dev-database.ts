// Runs a real PostgreSQL 17 for local development and tests, inside server/.pgdata (no system install needed).
// Production uses a normal PostgreSQL server; see docs/DEPLOYMENT.md.
import EmbeddedPostgres from 'embedded-postgres'
import path from 'node:path'
import { existsSync } from 'node:fs'

const dataDir = path.resolve(import.meta.dirname, '../.pgdata')
const port = Number(process.env.DEV_DB_PORT ?? 5433)

const pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'icu', password: 'icu-local-dev', port, persistent: true })

if (!existsSync(path.join(dataDir, 'PG_VERSION'))) await pg.initialise()
await pg.start()
const client = pg.getPgClient()
await client.connect()
const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = 'nsbm_icu'")
if (exists.rowCount === 0) await pg.createDatabase('nsbm_icu')
await client.end()
console.log(`PostgreSQL ready on port ${port}: postgresql://icu:icu-local-dev@localhost:${port}/nsbm_icu`)

const stop = async () => { await pg.stop(); process.exit(0) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
