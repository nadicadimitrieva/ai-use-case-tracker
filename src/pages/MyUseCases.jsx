import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { Button, Card, EmptyState, ErrorMessage, Loading, PageHeader } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // Filter by user_id so a manager also sees only their own entries here.
    // For employees RLS already limits the rows to their own.
    supabase
      .from('use_cases')
      .select('id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, category, created_at, departments(name)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setUseCases(data ?? [])
      })
  }, [user.id])

  async function handleDelete(id) {
    if (!window.confirm('Delete this use case?')) return
    const { error } = await supabase.from('use_cases').delete().eq('id', id)
    if (error) return setError(error.message)
    setUseCases((list) => list.filter((u) => u.id !== id))
  }

  const totalHours = (useCases ?? []).reduce((s, u) => s + Number(u.hours_saved_per_week || 0), 0)

  return (
    <div className="animate-rise space-y-6">
      <PageHeader
        title="My use cases"
        subtitle={
          useCases?.length
            ? `${useCases.length} use case${useCases.length === 1 ? '' : 's'} · ${Math.round(totalHours * 10) / 10} h/week reported`
            : 'How do you use AI at work?'
        }
      >
        <Link to="/use-cases/new">
          <Button>
            <span className="text-lg leading-none">+</span> New use case
          </Button>
        </Link>
      </PageHeader>

      <ErrorMessage>{error}</ErrorMessage>

      {useCases === null && <Loading />}
      {useCases?.length === 0 && (
        <EmptyState>
          <p className="text-[17px] font-semibold text-ink">No use cases yet</p>
          <p className="mt-1">Add the first way you use AI at work.</p>
        </EmptyState>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {useCases?.map((u, i) => (
          <li key={u.id} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
            <Card className="flex h-full flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-24px_rgb(15_23_42/0.35)]">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[17px] font-semibold leading-snug">{u.title}</h2>
                <StatusBadge status={u.status} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[12px] font-medium">
                <span className="rounded-full bg-accent/10 px-2.5 py-1 text-accent">{u.ai_tool}</span>
                <span className="rounded-full bg-black/5 px-2.5 py-1 text-ink-2">{u.departments?.name}</span>
                {u.category && (
                  <span className="rounded-full bg-[#af52de]/10 px-2.5 py-1 text-[#8944ab]">{u.category}</span>
                )}
                <span className="rounded-full bg-black/5 px-2.5 py-1 text-ink">
                  {Number(u.hours_saved_per_week)} h/week
                </span>
              </div>

              <p className="mt-3 line-clamp-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{u.problem}</p>

              {u.manager_comment && (
                <div className="mt-4 rounded-2xl bg-white/70 px-4 py-3 text-[14px]">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">Manager comment</p>
                  <p className="mt-0.5 text-ink">{u.manager_comment}</p>
                </div>
              )}

              <div className="mt-auto flex gap-2 pt-5">
                <Link to={`/use-cases/${u.id}/edit`}>
                  <Button variant="secondary" className="px-4 py-2 text-[14px]">
                    Edit
                  </Button>
                </Link>
                <Button variant="danger" className="px-4 py-2 text-[14px]" onClick={() => handleDelete(u.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
