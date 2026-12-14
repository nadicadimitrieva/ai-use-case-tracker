import { useEffect, useState } from 'react'
import Select from '../components/Select'
import StatusBadge from '../components/StatusBadge'
import { Button, Card, EmptyState, ErrorMessage, inputClass, Loading, PageHeader } from '../components/ui'
import { STATUSES } from '../lib/constants'
import { supabase } from '../lib/supabase'
import { useDepartments } from '../lib/useDepartments'

function Segmented({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-0.5 rounded-full bg-black/5 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
            value === o.value ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgb(0_0_0/0.15)]' : 'text-ink-2 hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function Review() {
  const departments = useDepartments()
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')

  useEffect(() => {
    // RLS returns every row only because the logged-in user is a manager.
    supabase
      .from('use_cases')
      .select(
        'id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, category, created_at, profiles(full_name), departments(name)',
      )
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setUseCases(data ?? [])
      })
  }, [])

  const visible = (useCases ?? []).filter(
    (u) => (!statusFilter || u.status === statusFilter) && (!departmentFilter || u.department_id === departmentFilter),
  )

  function handleSaved(updated) {
    setUseCases((list) => list.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)))
  }

  return (
    <div className="animate-rise space-y-6">
      <PageHeader title="Review" subtitle="Every use case from every employee." />

      <Card className="flex flex-wrap items-center gap-3 p-3">
        <Segmented
          value={statusFilter}
          onChange={setStatusFilter}
          options={[{ value: '', label: 'All' }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
        />
        <div className="w-52">
          <Select
            pill
            ariaLabel="Department"
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={[{ value: '', label: 'All departments' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
          />
        </div>
        <p className="ml-auto pr-2 text-[13px] text-ink-2">
          {visible.length} of {useCases?.length ?? 0}
        </p>
      </Card>

      <ErrorMessage>{error}</ErrorMessage>
      {useCases === null && <Loading />}
      {useCases && visible.length === 0 && <EmptyState>No use cases match these filters.</EmptyState>}

      <ul className="space-y-4">
        {visible.map((u, i) => (
          <li key={u.id} className="animate-rise" style={{ animationDelay: `${i * 30}ms` }}>
            <ReviewItem useCase={u} onSaved={handleSaved} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function ReviewItem({ useCase, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const changed = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')
  const author = useCase.profiles?.full_name || 'Unknown'

  async function handleSave() {
    setBusy(true)
    setError('')
    setSaved(false)
    // Only status and manager_comment are sent; the database rejects anything else from a manager.
    const { data, error } = await supabase
      .from('use_cases')
      .update({ status, manager_comment: comment.trim() || null })
      .eq('id', useCase.id)
      .select('id, status, manager_comment')
      .single()
    setBusy(false)
    if (error) return setError(error.message)
    onSaved(data)
    setComment(data.manager_comment ?? '')
    setSaved(true)
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#5ac8fa] to-[#007aff] text-sm font-semibold text-white">
            {author
              .split(' ')
              .slice(0, 2)
              .map((p) => p[0])
              .join('')
              .toUpperCase()}
          </span>
          <div>
            <h2 className="text-[17px] font-semibold leading-snug">{useCase.title}</h2>
            <p className="mt-0.5 text-[13px] text-ink-2">
              {author} · {useCase.departments?.name} · {useCase.ai_tool} ·{' '}
              {useCase.category && <>{useCase.category} ·{' '}</>}
              <span className="font-medium text-ink">{Number(useCase.hours_saved_per_week)} h/week</span>
            </p>
          </div>
        </div>
        <StatusBadge status={useCase.status} />
      </div>

      <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{useCase.problem}</p>

      <div className="mt-5 grid gap-3 rounded-2xl bg-white/50 p-3 sm:grid-cols-[170px_1fr_auto] sm:items-center">
        <Select
          ariaLabel="Status"
          value={status}
          onChange={(s) => {
            setStatus(s)
            setSaved(false)
          }}
          options={STATUSES.map((s) => ({ value: s, label: s }))}
        />
        <input
          aria-label="Manager comment"
          className={inputClass}
          maxLength={500}
          placeholder="Add a short comment for the employee"
          value={comment}
          onChange={(e) => {
            setComment(e.target.value)
            setSaved(false)
          }}
        />
        <Button onClick={handleSave} disabled={busy || !changed}>
          {busy ? 'Saving…' : saved && !changed ? '✓ Saved' : 'Save'}
        </Button>
      </div>
      {error && (
        <div className="mt-3">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
    </Card>
  )
}
