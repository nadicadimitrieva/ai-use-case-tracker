import { useState } from 'react'
import { AI_TOOLS } from '../lib/constants'
import { useDepartments } from '../lib/useDepartments'
import Select from './Select'
import { Button, Card, ErrorMessage, Field, inputClass } from './ui'

const empty = { title: '', problem: '', ai_tool: AI_TOOLS[0], department_id: '', hours_saved_per_week: 0 }

// Used for both "new" and "edit". Only the employee's own fields are here:
// status and manager_comment are not part of the form (and the database blocks them anyway).
export default function UseCaseForm({ initial, onSubmit, onCancel, submitLabel }) {
  const departments = useDepartments()
  const [values, setValues] = useState({ ...empty, ...initial })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const hours = Number(values.hours_saved_per_week)
    if (!values.title.trim() || !values.problem.trim()) return setError('Title and problem are required.')
    if (!values.department_id) return setError('Choose a department.')
    if (Number.isNaN(hours) || hours < 0) return setError('Hours saved must be 0 or more.')

    setBusy(true)
    setError('')
    const message = await onSubmit({
      title: values.title.trim(),
      problem: values.problem.trim(),
      ai_tool: values.ai_tool,
      department_id: values.department_id,
      hours_saved_per_week: hours,
    })
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <Card className="glass-strong p-7">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Title *">
          <input
            required
            placeholder="e.g. Drafting follow-up emails"
            className={inputClass}
            value={values.title}
            onChange={set('title')}
          />
        </Field>
        <Field label="Problem it solves *">
          <textarea
            required
            rows={4}
            placeholder="What took time before, and how does AI help?"
            className={`${inputClass} resize-y`}
            value={values.problem}
            onChange={set('problem')}
          />
        </Field>

        <div>
          <span className="text-[13px] font-medium text-ink-2">AI tool used</span>
          <div className="mt-1.5 flex flex-wrap gap-1 rounded-2xl bg-black/5 p-1">
            {AI_TOOLS.map((tool) => (
              <button
                key={tool}
                type="button"
                onClick={() => setValues((v) => ({ ...v, ai_tool: tool }))}
                className={`flex-1 rounded-xl px-3 py-2 text-[14px] font-medium transition ${
                  values.ai_tool === tool ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgb(0_0_0/0.15)]' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {tool}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink-2">Department</span>
            <Select
              ariaLabel="Department"
              placeholder="Choose…"
              value={values.department_id}
              onChange={(department_id) => setValues((v) => ({ ...v, department_id }))}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
          </div>
          <Field label="Hours saved per week">
            <div className="relative">
              <input
                type="number"
                min="0"
                step="0.5"
                required
                className={`${inputClass} pr-14`}
                value={values.hours_saved_per_week}
                onChange={set('hours_saved_per_week')}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">
                h/week
              </span>
            </div>
          </Field>
        </div>

        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  )
}
