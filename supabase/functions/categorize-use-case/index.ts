// Supabase Edge Function: categorize-use-case
//
// Receives { title, problem }, asks Gemini for ONE category from a fixed list
// and returns { category }. The frontend saves it in use_cases.category.
//
// Secrets (set in Supabase, never in the repo or the frontend):
//   GEMINI_API_KEY  - required, from https://aistudio.google.com/apikey
//   GEMINI_MODEL    - optional; if not set, the newest available "flash" model is used
//
// Deploy: npx supabase functions deploy categorize-use-case --no-verify-jwt
// (--no-verify-jwt because we check the user ourselves below, which works with
//  both the legacy and the new Supabase API keys.)

const CATEGORIES = ['Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other']

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// Only logged-in users of this app may call the function (it spends our LLM quota).
async function isLoggedIn(req: Request): Promise<boolean> {
  const authorization = req.headers.get('Authorization') ?? ''
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  if (!authorization.startsWith('Bearer ') || !apikey) return false
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey },
  })
  return res.ok
}

// Google renames and retires Gemini models often, and free quota differs per model.
// Unless GEMINI_MODEL is set, list the models this key can use and try them in a
// sensible order (numbered "gemini-X.Y-flash" first, newest first) until one answers.
let workingModel: string | null = null

async function candidateModels(apiKey: string): Promise<string[]> {
  const fixed = Deno.env.get('GEMINI_MODEL')
  if (fixed) return [fixed]

  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
    headers: { 'x-goog-api-key': apiKey },
  })
  if (!res.ok) throw new Error(`Could not list Gemini models (${res.status})`)
  const { models = [] } = await res.json()

  const names: string[] = models
    .filter((m: { supportedGenerationMethods?: string[] }) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m: { name: string }) => m.name.replace(/^models\//, ''))
    .filter((n: string) => !/(image|tts|audio|live|embed|vision|robotics|computer)/.test(n))

  const version = (n: string) => Number(n.match(/^gemini-(\d+(?:\.\d+)?)/)?.[1] ?? 0)
  const score = (n: string) =>
    (/^gemini-\d+(\.\d+)?-flash$/.test(n) ? 4 : 0) + // plain numbered flash, e.g. gemini-2.5-flash
    (/^gemini-\d/.test(n) ? 2 : 0) +
    (n.includes('flash') ? 1 : 0) -
    (/(exp|preview)/.test(n) ? 1 : 0)
  return names.sort((a, b) => score(b) - score(a) || version(b) - version(a) || a.localeCompare(b))
}

async function generate(apiKey: string, model: string, prompt: string) {
  return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0 },
    }),
  })
}

function pickCategory(text: string): string {
  const answer = text.trim().replace(/^["'*\s]+|["'*.\s]+$/g, '').toLowerCase()
  return (
    CATEGORIES.find((c) => c.toLowerCase() === answer) ??
    CATEGORIES.find((c) => answer.includes(c.toLowerCase())) ??
    'Other'
  )
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)

  if (!(await isLoggedIn(req))) return json({ error: 'Not logged in' }, 401)

  const apiKey = Deno.env.get('GEMINI_API_KEY')
  if (!apiKey) return json({ error: 'GEMINI_API_KEY secret is not set' }, 500)

  let title = ''
  let problem = ''
  try {
    const body = await req.json()
    title = String(body.title ?? '').slice(0, 300)
    problem = String(body.problem ?? '').slice(0, 3000)
  } catch {
    return json({ error: 'Send JSON: { "title": "...", "problem": "..." }' }, 400)
  }
  if (!title.trim() && !problem.trim()) return json({ error: 'Title or problem is required' }, 400)

  const prompt =
    `Classify this workplace AI use case into exactly one category.\n` +
    `Categories: ${CATEGORIES.join(', ')}.\n` +
    `Answer with the category name only, nothing else.\n\n` +
    `Title: ${title}\nProblem it solves: ${problem}`

  let candidates: string[]
  try {
    candidates = workingModel ? [workingModel] : await candidateModels(apiKey)
  } catch (err) {
    console.error(err)
    return json({ error: String((err as Error).message) }, 502)
  }

  let res: Response | null = null
  const tried: string[] = []
  for (const model of candidates.slice(0, 6)) {
    tried.push(model)
    res = await generate(apiKey, model, prompt)
    if (res.ok) {
      if (workingModel !== model) console.log('Using Gemini model', model)
      workingModel = model
      break
    }
    console.error('Gemini error', res.status, model, (await res.text()).slice(0, 300))
    workingModel = null
    // 404 = model gone, 429 = no free quota for this model, 400/403 = not allowed: try the next one.
    if (![400, 403, 404, 429].includes(res.status)) break
  }

  if (!res?.ok) {
    return json({ error: `Gemini API error ${res?.status} (tried ${tried.join(', ')})` }, 502)
  }

  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? ''
  return json({ category: pickCategory(text) })
})
