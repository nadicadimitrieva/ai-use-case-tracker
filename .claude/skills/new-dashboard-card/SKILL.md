---
name: new-dashboard-card
description: Add a new number, card or table to the manager dashboard of the AI Use-Case Tracker following the project's conventions (pure stat function in src/lib/dashboardStats.js, rendered with StatCard or StatTable in src/pages/Dashboard.jsx). Use when asked to add a dashboard metric, card, KPI, count or breakdown.
---

# Add a dashboard card

The manager dashboard (`src/pages/Dashboard.jsx`) loads all use cases once and computes
every number in the browser from that list. Every number is a **pure function** in
`src/lib/dashboardStats.js`, so the numbers are easy to check against the data.

## Steps

1. **Decide the rule in one sentence** and write it as the function's comment, e.g.
   "Hours saved per week by AI tool, counting only use cases with status In use".
   - Hours saved always count **only `status === 'In use'`** (same rule as the total),
     unless the user explicitly asks otherwise. Counts of use cases count all statuses.
   - Use `Number(u.hours_saved_per_week)`: Postgres `numeric` can arrive as a string.

2. **Add the function** to `src/lib/dashboardStats.js`:
   - Input: the array of use cases as loaded by the dashboard
     (fields: `status`, `ai_tool`, `hours_saved_per_week`, `departments.name`, `profiles.full_name`).
     If you need a field that is not loaded, add it to the `select(...)` in `Dashboard.jsx`.
   - Output: a single number for a card, or `[{ label, value }]` sorted by value
     (descending) for a table. Reuse `groupBy` from the same file.
   - For fixed lists (statuses, AI tools) include every value from `src/lib/constants.js`,
     also the ones with 0, so the table always has the same rows.

3. **Render it** in `src/pages/Dashboard.jsx`:
   - One number → `<StatCard label="..." value={...} hint="..." />` in the cards grid.
   - A breakdown → `<StatTable title="..." valueLabel="..." rows={...} />` in the tables grid.
   - Format hours with `formatHours()` (one decimal, `h`).
   - Do not add chart libraries; cards and tables are enough for this project.

4. **Check**:
   - `npm run lint` and `npm run build` pass.
   - With the sample data from `supabase/seed.sql`, compute the expected value by hand
     (or with a SQL query in the Supabase SQL editor) and compare it with the card.

5. **Update `CLAUDE.md`** if you added a new rule about how numbers are counted.

## Example

"Add hours saved by AI tool":

```js
// Hours saved per week by AI tool, counting only use cases with status In use.
export function hoursByTool(useCases) {
  const inUse = useCases.filter((u) => u.status === 'In use')
  return AI_TOOLS.map((tool) => ({
    label: tool,
    value: sumHours(inUse.filter((u) => u.ai_tool === tool)),
  })).sort((a, b) => b.value - a.value)
}
```

```jsx
<StatTable title="Hours saved by AI tool" valueLabel="h/week" rows={hoursByTool(useCases)} format={formatHours} />
```
