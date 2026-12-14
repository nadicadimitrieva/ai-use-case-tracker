# AI Use-Case Tracker

Web app where employees log how they use AI at work and a manager reviews them.
The dashboard shows hours per week saved by AI, by tool and by department.

## Stack

- Vite + React 19 (JavaScript, no TypeScript)
- React Router (`react-router-dom`) for pages
- Tailwind CSS v4 (via `@tailwindcss/vite`, imported in `src/index.css`)
- Supabase (Postgres, Auth, Row Level Security) through `@supabase/supabase-js`
- Hosting: Netlify (auto-deploys `main`), free tiers only

## Commands

```bash
npm install        # install dependencies
npm run dev        # run locally on http://localhost:5173
npm run build      # production build into dist/ (what Netlify runs)
npm run lint       # lint with oxlint
```

Local setup: copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Folder structure

```
src/
  lib/supabase.js        single Supabase client (anon key from env)
  lib/constants.js       AI_TOOLS, STATUSES, GITHUB_URL, DEMO_MANAGER
  lib/useDepartments.js  loads departments for dropdowns
  lib/dashboardStats.js  pure functions behind every dashboard number
  context/AuthContext    session + profile (role), useAuth()
  components/            Layout (nav + footer), ProtectedRoute, UseCaseForm, StatusBadge, ui.jsx
  pages/                 Login, Signup, MyUseCases, NewUseCase, EditUseCase (everyone)
                         Review, Dashboard (managers only, ProtectedRoute managerOnly)
supabase/migrations/     SQL for schema, triggers, RLS (run in order in the SQL editor)
supabase/functions/      Edge Function categorize-use-case (Gemini)
supabase/seed.sql        demo manager, sample employees, 12 use cases in 5 departments
public/_redirects        "/* /index.html 200" so refreshes don't 404 on Netlify
.claude/skills/          custom skills: new-dashboard-card
```

## Routes

| Path | Who | Page |
|---|---|---|
| `/login`, `/signup` | anyone | auth |
| `/` | logged in | My use cases (own rows only) |
| `/use-cases/new`, `/use-cases/:id/edit` | logged in | create / edit own use case |
| `/review` | manager | all use cases, filters, status + comment |
| `/dashboard` | manager | numbers from `dashboardStats.js` |

## Dashboard counting rules

- Hours saved count only use cases with status `In use` (total and per department).
- Counts of use cases (per status, per AI tool) include all statuses.
- To add a number, follow `.claude/skills/new-dashboard-card/SKILL.md`.

- Categories (per category table) count all statuses; rows without a category show as "Uncategorized".

## Auto-categorization (stretch goal)

- `use_cases.category` (migration 002): one of Writing, Analysis, Customer support, Coding,
  Research, Automation, Other. Keep in sync with `CATEGORIES` in `src/lib/constants.js`
  and in the Edge Function.
- Edge Function `supabase/functions/categorize-use-case/index.ts` receives `{ title, problem }`,
  asks **Gemini** (free tier; the spec suggests Claude or OpenAI) and returns `{ category }`.
  It only answers logged-in users.
- `src/lib/categorize.js` calls it after create (and after edit if the text changed) and saves
  the result. If it fails, the use case is saved without a category.
- Secrets live only in Supabase (Edge Functions → Secrets): `GEMINI_API_KEY`, optional `GEMINI_MODEL`.
  Never put the Gemini key in `.env`, the frontend or the repo.
- Deploy: `npx supabase login`, then
  `npx supabase functions deploy categorize-use-case --project-ref <ref> --no-verify-jwt`.

## Database setup (new Supabase project)

1. SQL editor: run `supabase/migrations/001_schema_and_security.sql`, then `supabase/seed.sql`,
   then `supabase/migrations/002_use_case_category.sql`.
2. Authentication → Sign In / Providers → Email: turn off "Confirm email".
3. Authentication → URL Configuration: Site URL = the Netlify URL.

## Database tables (names are fixed by the course spec, do not rename)

- `departments` (id, name)
- `profiles` (id → auth.users, full_name, department_id, role `employee|manager`, created_at)
- `use_cases` (id, user_id → profiles, title, problem, ai_tool, department_id,
  hours_saved_per_week, status `Idea|Testing|In use|Rejected`, manager_comment, created_at, updated_at)

Allowed values for `ai_tool` and `status` live in two places that must stay in sync:
the check constraints in the migrations and `src/lib/constants.js`.

## Rules for Claude Code

- Security lives in the database. Every permission rule is an RLS policy or trigger in
  `supabase/migrations/`, never only a hidden button in the UI.
- Never change an existing migration file after it has been run; add a new numbered file instead.
- The frontend only uses the anon key. Never add the `service_role` key anywhere in this repo.
- Never commit `.env`. Add new env variable names to `.env.example` without values.
- Employees must not be able to change `status`, `manager_comment` or their own `role`
  (enforced by triggers). Keep it that way when changing the schema.
- Use the shared client from `src/lib/supabase.js`; don't create other clients.
- One feature per branch (`feature/<name>`), merged into `main` through a pull request.
  `main` must always build (`npm run build`).
- Keep UI simple: Tailwind utility classes, no extra UI libraries.
- Update this file when the structure, tables or commands change.
