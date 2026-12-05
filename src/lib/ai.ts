import type { Settings } from '../types'

export type LessonDraft = {
  topic: string
  why: string
  body: string
  tldr: string[]
}

export type LessonContext = {
  schema_version: '1.0'
  kind: 'lesson'
  date: string
  requested_topic: string | null
  suggested_topic_id: string | null
  why_hint: string
  profile: {
    sex: string
    age: number
    height_cm: number
    weight_kg: number
    goal_weight_kg: number
    activity: string
    net_carb_cap_g: number
    days_on_plan: number
  }
  budget: {
    calories: number
    protein_g: number
    fat_g: number
    net_carb_g: number
    sodium_mg: number
    potassium_mg: number
    magnesium_mg: number
    fiber_g: number
  }
  recent_days: { date: string; kcal: number; protein_g: number; net_carb_g: number; sodium_mg: number; logged: boolean }[]
  recent_questions: string[]
  recent_nudges: string[]
  lessons_already_seen: string[]
  symptoms: string[]
  eating_style: string
  eating_style_name: string
  eating_style_base: string
  eating_style_summary: string
  food_groups: Record<string, boolean>
  allowed_food_groups: string[]
  excluded_food_groups: string[]
}

export type QuestionContext = {
  schema_version: '1.0'
  kind: 'question'
  question: string
  remaining: { calories: number; protein_g: number; fat_g: number; net_carb_g: number }
  profile_summary: string
  eating_style: string
  eating_style_name: string
  eating_style_base: string
  eating_style_summary: string
  food_groups: Record<string, boolean>
  allowed_food_groups: string[]
  excluded_food_groups: string[]
}

const LESSON_SYSTEM = `You write one daily lesson for a single adult using WellBean. Respect the diet preset and the eating style in the context. Do not suggest foods listed in excluded_food_groups. Do not teach ketosis unless the preset is keto. They have ADHD: short sentences, concrete, no pep talks, no diagnosis.
Return ONLY JSON with this shape:
{"schema_version":"1.0","topic":"string","why":"1 or 2 sentences that use the context","body":"markdown","tldr":["3 to 5 short bullets"]}
The body must include these headings: ### Fundamentals, ### How it works, ### Why it matters, ### In real life.
Use only numbers present in the context. Do not invent labs, medicines, or diagnoses. You may say to check with a doctor. 400 to 700 words.`

const QUESTION_SYSTEM = `Answer in plain language for an adult with ADHD. Respect their diet preset and eating style in the context. Do not suggest foods listed in excluded_food_groups. 80 to 140 words. Use only the numbers in the context. If they ask how much of a food, the app already computed the portion separately, so do not invent a different gram amount. No preamble. Not medical advice. Say to check with a doctor if the question is about medicine, blood pressure, or blood sugar.`

export const QUICK_AI_SYSTEM = `You are a nutrition assistant in a food log. Answer in short sentences for one adult. Respect the diet preset and the eating style in the context JSON. Do not suggest foods listed in excluded_food_groups. Use only numbers from that context. You are not a named personal coach. Not medical advice. If they describe chest pain, trouble breathing, fainting, or suicidal thoughts, tell them to get medical care now.`

export function consumeSseChunk(pending: string, chunk: string): { pending: string; deltas: string[] } {
  const combined = pending + chunk
  const lines = combined.split('\n')
  const rest = lines.pop() ?? ''
  const deltas: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) continue
    const data = trimmed.slice(5).trim()
    if (!data || data === '[DONE]') continue
    try {
      const json = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] }
      const bit = json.choices?.[0]?.delta?.content
      if (bit) deltas.push(bit)
    } catch {
      // A broken SSE line is skipped. The next chunk can continue.
    }
  }
  return { pending: rest, deltas }
}

export function parseModelJson(text: string): unknown {
  const trimmed = text.trim()
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
  const raw = fence?.[1] ?? trimmed
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('The model did not return JSON')
  return JSON.parse(raw.slice(start, end + 1))
}

export function asLesson(value: unknown): LessonDraft {
  if (!value || typeof value !== 'object') throw new Error('Lesson JSON was empty')
  const row = value as Record<string, unknown>
  const topic = typeof row.topic === 'string' ? row.topic.trim() : ''
  const why = typeof row.why === 'string' ? row.why.trim() : ''
  const body = typeof row.body === 'string' ? row.body.trim() : ''
  const tldr = Array.isArray(row.tldr) ? row.tldr.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 5) : []
  if (!topic || !why || !body || tldr.length < 3) throw new Error('Lesson JSON was missing topic, why, body, or bullets')
  return { topic, why, body, tldr }
}

export async function streamProviderChat(
  settings: Settings,
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  onDelta: (text: string) => void,
): Promise<string | null> {
  let base = ''
  let key = ''
  let model = ''
  if (settings.aiProvider === 'grok' && settings.grokApiKey.trim()) {
    base = 'https://api.x.ai/v1'
    key = settings.grokApiKey.trim()
    model = settings.grokModel.trim() || 'grok-4.7'
  } else if (settings.aiProvider === 'openai' && settings.openaiApiKey.trim()) {
    base = (settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1').replace(/\/$/, '')
    key = settings.openaiApiKey.trim()
    model = settings.openaiModel.trim() || 'gpt-4o-mini'
  } else {
    return null
  }
  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature: 0.4, stream: true, messages }),
    signal: AbortSignal.timeout(40000),
  })
  if (!response.ok || !response.body) throw new Error(`AI HTTP ${response.status}`)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  let full = ''
  for (;;) {
    const step = await reader.read()
    if (step.done) break
    const parsed = consumeSseChunk(pending, decoder.decode(step.value, { stream: true }))
    pending = parsed.pending
    if (parsed.deltas.length) {
      full += parsed.deltas.join('')
      onDelta(full)
    }
  }
  return full.trim() || null
}

async function chatComplete(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
): Promise<string> {
  const root = baseUrl.replace(/\/$/, '')
  const response = await fetch(`${root}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages,
    }),
    signal: AbortSignal.timeout(25000),
  })
  if (!response.ok) throw new Error(`AI HTTP ${response.status}`)
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('AI returned an empty message')
  return content
}

function providerCall(settings: Settings, system: string, user: string): Promise<string> | null {
  const messages = [
    { role: 'system' as const, content: system },
    { role: 'user' as const, content: user },
  ]
  if (settings.aiProvider === 'grok' && settings.grokApiKey.trim()) {
    return chatComplete('https://api.x.ai/v1', settings.grokApiKey.trim(), settings.grokModel.trim() || 'grok-4.7', messages)
  }
  if (settings.aiProvider === 'openai' && settings.openaiApiKey.trim()) {
    return chatComplete(settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1', settings.openaiApiKey.trim(), settings.openaiModel.trim() || 'gpt-4o-mini', messages)
  }
  return null
}

export async function specialistReply(
  settings: Settings,
  system: string,
  history: { role: 'user' | 'assistant'; content: string }[],
): Promise<string | null> {
  const messages = [{ role: 'system' as const, content: system }, ...history]
  try {
    if (settings.aiProvider === 'webhook') {
      const url = settings.lessonWebhookUrl.trim() || settings.coachWebhookUrl.trim()
      if (!url) return null
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'chat', messages }),
        signal: AbortSignal.timeout(25000),
      })
      if (!response.ok) return null
      const data = (await response.json()) as { reply?: string; answer?: string }
      return data.reply || data.answer || null
    }
    if (settings.aiProvider === 'grok' && settings.grokApiKey.trim()) {
      return (await chatComplete('https://api.x.ai/v1', settings.grokApiKey.trim(), settings.grokModel.trim() || 'grok-4.7', messages)).trim()
    }
    if (settings.aiProvider === 'openai' && settings.openaiApiKey.trim()) {
      return (
        await chatComplete(
          settings.openaiBaseUrl.trim() || 'https://api.openai.com/v1',
          settings.openaiApiKey.trim(),
          settings.openaiModel.trim() || 'gpt-4o-mini',
          messages,
        )
      ).trim()
    }
    return null
  } catch {
    return null
  }
}

export async function generateLesson(
  settings: Settings,
  context: LessonContext,
): Promise<{ lesson: LessonDraft; source: 'grok' | 'openai' | 'webhook' } | null> {
  const user = JSON.stringify(context)
  try {
    if (settings.aiProvider === 'webhook') {
      const url = settings.lessonWebhookUrl.trim() || settings.coachWebhookUrl.trim()
      if (!url) return null
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(context),
        signal: AbortSignal.timeout(25000),
      })
      if (!response.ok) throw new Error(`Lesson webhook HTTP ${response.status}`)
      return { lesson: asLesson(await response.json()), source: 'webhook' }
    }
    const pending = providerCall(settings, LESSON_SYSTEM, user)
    if (!pending) return null
    const source = settings.aiProvider === 'grok' ? 'grok' : 'openai'
    return { lesson: asLesson(parseModelJson(await pending)), source }
  } catch {
    return null
  }
}

export async function answerQuestion(settings: Settings, context: QuestionContext): Promise<string | null> {
  const user = JSON.stringify(context)
  try {
    if (settings.aiProvider === 'webhook') {
      const url = settings.lessonWebhookUrl.trim() || settings.coachWebhookUrl.trim()
      if (!url) return null
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(context),
        signal: AbortSignal.timeout(25000),
      })
      if (!response.ok) return null
      const data = (await response.json()) as { answer?: string; body?: string }
      return data.answer || data.body || null
    }
    const pending = providerCall(settings, QUESTION_SYSTEM, user)
    if (!pending) return null
    return (await pending).trim()
  } catch {
    return null
  }
}

function proteinIdeas(groups?: { eggs: boolean; fish: boolean; poultry: boolean; dairy: boolean; legumes: boolean; red_meat: boolean }): string {
  const ideas: string[] = []
  if (!groups || groups.eggs) ideas.push('Eggs')
  if (!groups || groups.fish) ideas.push('tuna')
  if (!groups || groups.poultry) ideas.push('turkey')
  if (!groups || groups.dairy) ideas.push('a whey scoop')
  if (!groups || groups.legumes) ideas.push('tofu')
  if (!groups || groups.red_meat) ideas.push('beef')
  const picked = ideas.slice(0, 3)
  return picked.length ? picked.join(', ') : 'A food that matches your eating style'
}

export function ruleAnswer(
  question: string,
  remaining: { kcal: number; proteinG: number; fatG: number; netCarbG: number },
  groups?: { eggs: boolean; fish: boolean; poultry: boolean; dairy: boolean; legumes: boolean; red_meat: boolean },
): string {
  const q = question.toLowerCase()
  const left = `${Math.max(0, Math.round(remaining.netCarbG))} g net carbs, ${Math.max(0, Math.round(remaining.proteinG))} g protein, and ${Math.max(0, Math.round(remaining.kcal))} kcal are still in today's budget.`
  if (/sodium|salt|electrolyte|keto flu|cramp|headache/.test(q)) {
    const broth = !groups || groups.poultry || groups.red_meat ? 'A cup of broth is the usual fix.' : 'Salt a meal that already fits your eating style.'
    return `Sodium on this plan is targeted at about 5,000 mg because low carbohydrate increases sodium loss. ${left} ${broth} If you take blood pressure medicine, ask your doctor before raising salt.`
  }
  if (/protein/.test(q)) {
    const ideas = proteinIdeas(groups)
    return `Protein is a target, not a cap you should avoid. ${left} ${ideas} usually fit under the carb cap.`
  }
  if (/carb|sugar|berry|raspberry/.test(q)) {
    return `The cap is net carbs: total carbohydrate minus fiber. ${left} The portion tool divides that room by the food's net carbs per 100 g.`
  }
  if (/weight|stall|plateau|scale/.test(q)) {
    return 'One morning is mostly water. The weekly review compares the smoothed trend with the loss the budget predicted, and it only moves maintenance after several logged days and two weigh-ins.'
  }
  return `Without an AI key, the reliable answers are the budget math. ${left} Ask how much of a specific food you can have, or add a Grok key, an OpenAI-compatible endpoint, or a coach URL in Settings.`
}
