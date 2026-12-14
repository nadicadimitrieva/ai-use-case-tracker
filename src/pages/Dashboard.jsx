import { useEffect, useState } from 'react'
import { Card, ErrorMessage, Loading, PageHeader } from '../components/ui'
import {
  countByCategory,
  countByStatus,
  formatHours,
  hoursByDepartment,
  mostUsedTools,
  totalHoursInUse,
  totalUseCases,
} from '../lib/dashboardStats'
import { supabase } from '../lib/supabase'

const barColors = {
  Idea: 'from-[#c7c7cc] to-[#8e8e93]',
  Testing: 'from-[#ffcc00] to-[#ff9500]',
  'In use': 'from-[#30d158] to-[#34c759]',
  Rejected: 'from-[#ff6961] to-[#ff3b30]',
}

function StatCard({ label, value, hint, highlight = false }) {
  return (
    <Card className={`p-6 ${highlight ? 'glass-strong' : ''}`}>
      <p className="text-[13px] font-medium text-ink-2">{label}</p>
      <p
        className={`mt-2 text-[44px] font-bold leading-none tracking-tight tabular-nums ${
          highlight ? 'bg-gradient-to-br from-[#007aff] to-[#af52de] bg-clip-text text-transparent' : ''
        }`}
      >
        {value}
      </p>
      {hint && <p className="mt-2 text-[12px] text-ink-3">{hint}</p>}
    </Card>
  )
}

function StatTable({ title, valueLabel, rows, format = (v) => v, colorFor }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <Card className="p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        <span className="text-[12px] text-ink-3">{valueLabel}</span>
      </div>
      <ul className="mt-4 space-y-3.5">
        {rows.map((row) => (
          <li key={row.label}>
            <div className="flex items-center justify-between text-[14px]">
              <span>{row.label}</span>
              <span className="font-semibold tabular-nums">{format(row.value)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/6">
              <div
                className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ${
                  colorFor?.(row.label) ?? 'from-[#5ac8fa] to-[#007aff]'
                }`}
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function Dashboard() {
  const [useCases, setUseCases] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('id, status, ai_tool, category, hours_saved_per_week, departments(name)')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setUseCases(data ?? [])
      })
  }, [])

  if (useCases === null) return <Loading />

  const statusRows = countByStatus(useCases)
  const inUseCount = statusRows.find((r) => r.label === 'In use')?.value ?? 0

  return (
    <div className="animate-rise space-y-6">
      <PageHeader title="Dashboard" subtitle="How much time AI saves the company every week." />
      <ErrorMessage>{error}</ErrorMessage>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          highlight
          label="Hours saved per week"
          value={formatHours(totalHoursInUse(useCases))}
          hint="Only use cases with status In use"
        />
        <StatCard label="Use cases in use" value={inUseCount} hint="Status In use" />
        <StatCard label="All use cases" value={totalUseCases(useCases)} hint="All statuses" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StatTable
          title="By status"
          valueLabel="Use cases"
          rows={statusRows}
          colorFor={(label) => barColors[label]}
        />
        <StatTable
          title="By department"
          valueLabel="h/week (In use)"
          rows={hoursByDepartment(useCases)}
          format={formatHours}
        />
        <StatTable
          title="Most used AI tools"
          valueLabel="Use cases"
          rows={mostUsedTools(useCases)}
          colorFor={() => 'from-[#bf5af2] to-[#5e5ce6]'}
        />
        <StatTable
          title="By category"
          valueLabel="Use cases (AI-assigned)"
          rows={countByCategory(useCases)}
          colorFor={(label) => (label === 'Uncategorized' ? 'from-[#c7c7cc] to-[#8e8e93]' : 'from-[#ff9f0a] to-[#ff375f]')}
        />
      </div>
    </div>
  )
}
