import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AppIcon, Button, Card, ErrorMessage, Field, inputClass } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Signup() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    // full_name is copied into profiles by the handle_new_user trigger.
    // The role is always 'employee'; it is never sent from here.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    })
    setBusy(false)
    if (error) return setError(error.message)
    if (!data.session) {
      return setError('Account created, but email confirmation is on. Turn it off in Supabase or confirm your email.')
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="animate-rise mx-auto max-w-[400px] space-y-5 pt-4">
      <div className="flex flex-col items-center text-center">
        <AppIcon size="h-16 w-16" />
        <h1 className="mt-5 text-[32px] font-bold tracking-tight">Create account</h1>
        <p className="mt-1 text-[15px] text-ink-2">Share how you use AI and see the time it saves.</p>
      </div>

      <Card className="glass-strong p-7">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Full name">
            <input
              required
              autoComplete="name"
              placeholder="Jane Appleseed"
              className={inputClass}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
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
              minLength={6}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <ErrorMessage>{error}</ErrorMessage>
          <Button type="submit" disabled={busy} className="w-full py-3">
            {busy ? 'Creating account…' : 'Sign up'}
          </Button>
        </form>
      </Card>

      <p className="text-center text-[14px] text-ink-2">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-accent hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
