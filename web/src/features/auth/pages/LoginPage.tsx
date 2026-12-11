import { Navigate } from 'react-router-dom'
import { BRAND } from '@/config/brand'
import { useAuthStore, useSession } from '@/stores/authStore'
import { AuthLayout } from '../components/AuthLayout'
import { DemoAccessPanel } from '../components/DemoAccessPanel'
import { LoginForm } from '../components/LoginForm'

const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true'

export default function LoginPage() {
  const session = useSession()
  const endReason = useAuthStore((s) => s.endReason)
  if (session) return <Navigate to="/dashboard" replace />

  return (
    <AuthLayout title="Welcome back" description={`Sign in to the ${BRAND.unit} platform.`}>
      {endReason === 'expired' && (
        <p role="status" className="mb-4 rounded-xl border border-line bg-surface-subtle px-3 py-2 text-sm text-body">
          Your session has ended, because it was inactive for a while or was signed out from another device. Please sign in again.
        </p>
      )}
      <LoginForm />
      {DEMO_MODE && (
        <div className="mt-6">
          <DemoAccessPanel />
        </div>
      )}
    </AuthLayout>
  )
}
