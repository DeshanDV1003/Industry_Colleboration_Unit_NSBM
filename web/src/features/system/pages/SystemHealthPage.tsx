import { Activity, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageSpinner } from '@/components/ui/Spinner'
import { StatTile } from '@/components/ui/StatTile'
import { formatDateTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { useSystemHealth } from '../api/systemApi'
import type { RouteFigures } from '../types'

const ms = (value: number | null) => (value === null ? '—' : `${value} ms`)

function uptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)
  return days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

function RouteTable({ title, description, routes }: { title: string; description: string; routes: RouteFigures[] }) {
  return (
    <Card role="region" aria-label={title}>
      <CardHeader title={title} description={description} />
      <CardBody>
        {routes.length === 0 ? <p className="text-sm text-muted">No requests yet since the server started.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs text-muted">
                <tr>
                  <th className="py-2 pr-3">Endpoint</th>
                  <th className="px-3 py-2 text-right">Requests</th>
                  <th className="px-3 py-2 text-right">Average</th>
                  <th className="px-3 py-2 text-right">95% within</th>
                  <th className="px-3 py-2 text-right">Errors</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((r) => (
                  <tr key={`${r.method} ${r.route}`} className="border-b border-line last:border-0">
                    <td className="py-2 pr-3 font-mono text-xs text-body">{r.method} {r.route.replace('/api/v1', '').replace(/\([^)]*\)/g, '')}</td>
                    <td className="px-3 py-2 text-right">{r.count}</td>
                    <td className="px-3 py-2 text-right">{ms(r.averageMs)}</td>
                    <td className="px-3 py-2 text-right">{ms(r.p95Ms)}</td>
                    <td className="px-3 py-2 text-right">{r.errors5xx > 0 ? <span className="text-danger">{r.errors5xx} server</span> : r.errors4xx > 0 ? `${r.errors4xx} refused` : '0'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  )
}

/**
 * How the platform is running right now: response times, errors, server load, database, cache, sign-in security and
 * the e-mail queue. Figures cover this server process since it last started; the page refreshes every 30 seconds.
 */
export default function SystemHealthPage() {
  const { data, isLoading, isError, error, isFetching, refetch } = useSystemHealth()

  if (isLoading) return <PageSpinner label="Checking the system…" />
  if (isError || !data) return <EmptyState icon={Activity} title="System health could not be loaded" description={getErrorMessage(error)} />

  const { performance: p, security, cache, email } = data
  const healthy = data.status === 'Healthy'

  return (
    <>
      <PageHeader
        title="System health"
        description="Performance, security and background work. Figures cover this server since it last started."
        actions={<Button variant="secondary" loading={isFetching} onClick={() => void refetch()}><RefreshCw className="size-4" /> Refresh</Button>}
      />

      <Card className="mb-6">
        <CardBody className="flex flex-wrap items-start gap-3">
          {healthy ? <CheckCircle2 className="size-6 text-success" aria-hidden /> : <AlertTriangle className="size-6 text-warning" aria-hidden />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-heading">
              {healthy ? 'Everything is running normally' : 'Something needs attention'} <Badge tone={healthy ? 'success' : 'warning'}>{data.status}</Badge>
            </p>
            {data.warnings.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-sm text-body">{data.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            )}
            <p className="mt-1 text-xs text-muted">
              Checked {formatDateTime(data.checkedAt)} · up {uptime(p.uptimeSeconds)} · Node.js {p.process.nodeVersion}
            </p>
          </div>
        </CardBody>
      </Card>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Performance</h2>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Requests per minute" value={p.requests.perMinute} context={`${p.requests.total} since start · ${p.requests.slow} slow`} />
        <StatTile label="Response time" value={ms(p.latency.averageMs)} context={`average · 95% within ${ms(p.latency.p95Ms)}`} />
        <StatTile label="Server errors" value={p.requests.errors5xx} context={`${p.requests.errors4xx} requests refused (sign-in, validation, permission)`} />
        <StatTile label="Database" value={data.database.reachable ? ms(data.database.pingMs) : 'Down'}
          context={`${p.database.queries} queries · average ${ms(p.database.averageMs)} · ${p.database.slowQueries} slow`} />
        <StatTile label="Memory" value={`${p.process.rssMb} MB`} context={`heap ${p.process.heapUsedMb} of ${p.process.heapTotalMb} MB`} />
        <StatTile label="Server load" value={ms(p.eventLoop.p99Ms)} context={`event-loop delay (99%) · average ${ms(p.eventLoop.meanMs)}`} />
        <StatTile label="Cache" value={cache.hitRate === null ? '—' : `${Math.round(cache.hitRate * 100)}%`}
          context={`hit rate · ${cache.entries} entries · ${cache.hits} hits, ${cache.misses} misses`} />
        <StatTile label="E-mail queue" value={email.pendingNotifications}
          context={email.oldestPendingMinutes === null ? 'nothing waiting' : `oldest waiting ${email.oldestPendingMinutes} min`} />
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Security</h2>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile label="Signed in now" value={security.signedInPeople} context={`${security.activeSessions} active sessions`} />
        <StatTile label="Failed sign-ins" value={security.failedSignIns24h} context="in the last 24 hours" />
        <StatTile label="Locked accounts" value={security.lockedAccounts} context="locked for a while after repeated failed sign-ins" />
        <StatTile label="Refused requests" value={security.accessDenied24h} context="wrong role or missing security token, last 24 hours" />
        <StatTile label="Security events" value={security.securityEvents24h} context="sign-ins, sign-outs and refusals, last 24 hours (see Audit log)" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <RouteTable title="Slowest endpoints" description="Average time to answer, slowest first." routes={p.slowestRoutes} />
        <RouteTable title="Busiest endpoints" description="Most requested since the server started." routes={p.busiestRoutes} />
      </div>
    </>
  )
}
