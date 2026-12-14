import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AppIcon, Button, Card, ErrorMessage, Field, inputClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { DEMO_MANAGER } from '../lib/constants'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) return setError(error.message)
    navigate(location.state?.from || '/', { replace: true })
  }

  return (
    <div className="animate-rise mx-auto max-w-[400px] space-y-5 pt-4">
      <div className="flex flex-col items-center text-center">
        <AppIcon size="h-16 w-16" />
        <h1 className="mt-5 text-[32px] font-bold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-[15px] text-ink-2">Log in to track how AI saves time at work.</p>
      </div>

      <Card className="glass-strong p-7">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Email">
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="name@company.com"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <ErrorMessage>{error}</ErrorMessage>
          <Button type="submit" disabled={busy} className="w-full py-3">
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </Card>

      <p className="text-center text-[14px] text-ink-2">
        No account yet?{' '}
        <Link to="/signup" className="font-medium text-accent hover:underline">
          Create one
        </Link>
      </p>

      <Card className="flex items-center justify-between gap-4 p-4">
        <div className="text-[13px] leading-relaxed">
          <p className="font-semibold">Demo manager account</p>
          <p className="text-ink-2">
            {DEMO_MANAGER.email}
            <br />
            <span className="font-mono">{DEMO_MANAGER.password}</span>
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          className="shrink-0 px-4 py-2 text-[13px]"
          onClick={() => {
            setEmail(DEMO_MANAGER.email)
            setPassword(DEMO_MANAGER.password)
          }}
        >
          Fill in
        </Button>
      </Card>
    </div>
  )
}
