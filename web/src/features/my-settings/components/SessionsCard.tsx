import { LogOut, Monitor } from 'lucide-react'
import { toast } from '@/components/feedback/toast'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Spinner'
import { formatDateTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { useMySessions, useRevokeOtherSessions, useRevokeSession } from '../api/mySettingsApi'

/** Where the person is signed in, with a way to sign out a forgotten device or every other one at once. */
export function SessionsCard() {
  const { data, isLoading, isError, error } = useMySessions()
  const revoke = useRevokeSession()
  const revokeOthers = useRevokeOtherSessions()
  const others = (data ?? []).filter((s) => !s.current).length

  const signOutOthers = () => revokeOthers.mutate(undefined, {
    onSuccess: (r) => toast.success(r.signedOut === 0 ? 'You were not signed in anywhere else.' : `Signed out of ${r.signedOut} other session${r.signedOut === 1 ? '' : 's'}.`),
    onError: (e) => toast.error(getErrorMessage(e)),
  })

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Signed-in devices"
        description="Sessions end after a period without activity and at the latest a few hours after signing in. Sign out any you do not recognise, then change your password."
        action={others > 0 ? (
          <Button size="sm" variant="secondary" loading={revokeOthers.isPending} onClick={signOutOthers}>
            <LogOut className="size-4" /> Sign out other devices
          </Button>
        ) : undefined}
      />
      <CardBody>
        {isLoading ? <Spinner /> : isError || !data ? <p className="text-sm text-danger">{getErrorMessage(error)}</p> : (
          <ul className="divide-y divide-line">
            {data.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-start gap-3">
                  <Monitor className="mt-0.5 size-5 text-muted" aria-hidden />
                  <div>
                    <p className="text-sm font-medium text-heading">
                      {s.device} {s.current && <Badge tone="success">This device</Badge>}
                    </p>
                    <p className="text-xs text-muted">
                      Signed in {formatDateTime(s.createdAt)} · last active {formatDateTime(s.lastSeenAt)}{s.ipAddress ? ` · ${s.ipAddress}` : ''}
                    </p>
                  </div>
                </div>
                {!s.current && (
                  <Button size="sm" variant="ghost" className="text-danger" aria-label={`Sign out ${s.device}`}
                    loading={revoke.isPending && revoke.variables === s.id}
                    onClick={() => revoke.mutate(s.id, { onSuccess: () => toast.success(`${s.device} was signed out.`), onError: (e) => toast.error(getErrorMessage(e)) })}>
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  )
}
