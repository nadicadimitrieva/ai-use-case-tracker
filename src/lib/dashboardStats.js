import { AI_TOOLS, CATEGORIES, STATUSES } from './constants'

// Every dashboard number is a pure function of the loaded use cases.
// See .claude/skills/new-dashboard-card/SKILL.md for how to add one.

const IN_USE = 'In use'

function sumHours(useCases) {
  return useCases.reduce((sum, u) => sum + Number(u.hours_saved_per_week || 0), 0)
}

function groupBy(useCases, keyFn) {
  const groups = new Map()
  for (const u of useCases) {
    const key = keyFn(u)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(u)
  }
  return groups
}

export function formatHours(value) {
  return `${Math.round(value * 10) / 10} h`
}

// Total hours saved per week, counting only use cases with status In use.
export function totalHoursInUse(useCases) {
  return sumHours(useCases.filter((u) => u.status === IN_USE))
}

// Number of use cases in total (all statuses).
export function totalUseCases(useCases) {
  return useCases.length
}

// Number of use cases per status (every status listed, also with 0).
export function countByStatus(useCases) {
  return STATUSES.map((status) => ({
    label: status,
    value: useCases.filter((u) => u.status === status).length,
  }))
}

// Hours saved per week by department, counting only use cases with status In use.
// Departments are listed with all their use cases so departments with only ideas still show 0.
export function hoursByDepartment(useCases) {
  const groups = groupBy(useCases, (u) => u.departments?.name ?? 'No department')
  return [...groups.entries()]
    .map(([label, items]) => ({ label, value: sumHours(items.filter((u) => u.status === IN_USE)) }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

// Number of use cases per category (all statuses), most common first.
// Every category is listed (also with 0); use cases without a category yet are shown as "Uncategorized" if any.
export function countByCategory(useCases) {
  const rows = CATEGORIES.map((category) => ({
    label: category,
    value: useCases.filter((u) => u.category === category).length,
  })).sort((a, b) => b.value - a.value)
  const uncategorized = useCases.filter((u) => !u.category).length
  return uncategorized ? [...rows, { label: 'Uncategorized', value: uncategorized }] : rows
}

// Most used AI tools: number of use cases per tool (all statuses), most used first.
export function mostUsedTools(useCases) {
  return AI_TOOLS.map((tool) => ({
    label: tool,
    value: useCases.filter((u) => u.ai_tool === tool).length,
  })).sort((a, b) => b.value - a.value)
}
